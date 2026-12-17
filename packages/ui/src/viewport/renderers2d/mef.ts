/**
 * Renderer 2D de modelos MEF e aço estrutural: nós com símbolos técnicos de
 * apoio (triângulo, rolete, hachura de engaste), barras com taxa de utilização
 * e esforços, elementos de placa/casca coloridos por mapa de calor contínuo
 * (azul→verde→amarelo→vermelho) e cargas nodais/distribuídas com setas e
 * rótulos. Otimizado para 10k+ elementos: paletas estáticas por tema e nenhuma
 * alocação de arrays/objetos no caminho de desenho.
 */
import type { BBox2D, EstadoRender2D, Ponto2D, Renderer2D, Vista2D } from "./tipos";

export type TipoApoioMef2D = "livre" | "fixo" | "movel" | "engaste";

export interface DeslocamentoMef2D {
  x?: number;
  y?: number;
  dx?: number;
  dy?: number;
}

export interface NoMef2D {
  id: string;
  tipo: "no";
  nome?: string;
  x: number;
  y: number;
  apoio?: TipoApoioMef2D;
  deslocamento?: DeslocamentoMef2D;
}

export interface EsforcoMef2D {
  n?: number;
  v?: number;
  m?: number;
}

export type ValorEsforcoMef2D = string | number | EsforcoMef2D;

export interface BarraMef2D {
  id: string;
  tipo: "barra";
  nome?: string;
  de: Ponto2D;
  para: Ponto2D;
  perfil: string;
  esforco?: ValorEsforcoMef2D;
  /** Razão de utilização (0..1; valores acima de 1 estouram a seção). */
  taxaUtilizacao?: number;
}

export interface ShellMef2D {
  id: string;
  tipo: "shell";
  nome?: string;
  /** Nós do elemento de placa/casca (3 ou 4). */
  nos: Ponto2D[];
  /** Valor normalizado (0..1) para mapa de calor/isolinhas. */
  valorMapa?: number;
}

export type TipoCargaMef2D = "nodal" | "distribuida";

export interface CargaMef2D {
  id: string;
  tipo: TipoCargaMef2D;
  nome?: string;
  /** Posição da carga nodal (m). */
  x?: number;
  y?: number;
  /** Extremos da carga distribuída ao longo da barra (m). */
  de?: Ponto2D;
  para?: Ponto2D;
  /** Componentes do vetor de carga. */
  fx: number;
  fy: number;
  /** Magnitude em kN (nodal) ou kN/m (distribuída); padrão hypot(fx, fy). */
  valor?: number;
}

export type EntidadeMef2D = NoMef2D | BarraMef2D | ShellMef2D | CargaMef2D;
export type TipoEntidadeMef2D = EntidadeMef2D["tipo"];

const MARGEM_NO = 0.2;
const MARGEM_BARRA = 0.05;
const MARGEM_CARGA = 0.15;

const FONTE_ROTULO = "600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

function numero(valor: number | undefined, padrao: number): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : padrao;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function fmt(v: number, casas = 1): string {
  if (!Number.isFinite(v)) return "—";
  return v.toFixed(casas).replace(".", ",");
}

// ---------------------------------------------------------------------------
// Escala de cor térmica contínua (azul → verde → amarelo → vermelho)
// ---------------------------------------------------------------------------

type ParadaCalor = [posicao: number, r: number, g: number, b: number];

const PARADAS_CALOR: readonly ParadaCalor[] = [
  [0, 37, 99, 235],
  [0.5, 22, 163, 74],
  [0.75, 234, 179, 8],
  [1, 220, 38, 38],
];

/** Converte um valor normalizado (0..1) em RGB [0..255]; fora da faixa satura, NaN → cinza. */
export function rgbMapaCalor(valor: number): [number, number, number] {
  if (typeof valor !== "number" || Number.isNaN(valor)) return [100, 116, 139];
  if (valor === Number.POSITIVE_INFINITY) return [220, 38, 38];
  if (valor === Number.NEGATIVE_INFINITY) return [37, 99, 235];
  const t = valor <= 0 ? 0 : valor >= 1 ? 1 : valor;
  for (let i = 1; i < PARADAS_CALOR.length; i++) {
    const anterior = PARADAS_CALOR[i - 1];
    const atual = PARADAS_CALOR[i];
    if (t <= atual[0] || i === PARADAS_CALOR.length - 1) {
      const intervalo = atual[0] - anterior[0];
      const u = intervalo > 0 ? (t - anterior[0]) / intervalo : 0;
      return [
        Math.round(anterior[1] + (atual[1] - anterior[1]) * u),
        Math.round(anterior[2] + (atual[2] - anterior[2]) * u),
        Math.round(anterior[3] + (atual[3] - anterior[3]) * u),
      ];
    }
  }
  return [220, 38, 38];
}

function hexByte(v: number): string {
  const n = v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
  return n.toString(16).padStart(2, "0");
}

/** Cor CSS hexadecimal da escala térmica; nunca produz NaN. */
export function corMapaCalor(valor: number): string {
  const [r, g, b] = rgbMapaCalor(valor);
  return `#${hexByte(r)}${hexByte(g)}${hexByte(b)}`;
}

// ---------------------------------------------------------------------------
// Paletas estáticas (sem alocação por frame)
// ---------------------------------------------------------------------------

interface PaletaMef {
  steel: string;
  steelBorda: string;
  steelBrilho: string;
  destaqueSel: string;
  destaqueHover: string;
  contorno: string;
  halo: string;
  texto: string;
  fundoTexto: string;
  bordaTexto: string;
  noFundo: string;
  noBorda: string;
  apoio: string;
  apoioFundo: string;
  carga: string;
  cargaFundo: string;
  shell: string;
  shellBorda: string;
  deslocamento: string;
}

const PALETA_CLARA: PaletaMef = {
  steel: "#475569",
  steelBorda: "#1e293b",
  steelBrilho: "rgba(226,232,240,0.45)",
  destaqueSel: "#2563eb",
  destaqueHover: "#1d4ed8",
  contorno: "#1e293b",
  halo: "rgba(37,99,235,0.22)",
  texto: "#0f172a",
  fundoTexto: "rgba(255,255,255,0.88)",
  bordaTexto: "rgba(100,116,139,0.35)",
  noFundo: "#ffffff",
  noBorda: "#334155",
  apoio: "#334155",
  apoioFundo: "rgba(51,65,85,0.14)",
  carga: "#dc2626",
  cargaFundo: "rgba(220,38,38,0.12)",
  shell: "#cbd5e1",
  shellBorda: "#475569",
  deslocamento: "#0284c7",
};

const PALETA_ESCURA: PaletaMef = {
  steel: "#94a3b8",
  steelBorda: "#020617",
  steelBrilho: "rgba(226,232,240,0.42)",
  destaqueSel: "#c4b5fd",
  destaqueHover: "#93c5fd",
  contorno: "#e2e8f0",
  halo: "rgba(196,181,253,0.28)",
  texto: "#e2e8f0",
  fundoTexto: "rgba(13,19,29,0.86)",
  bordaTexto: "rgba(148,163,184,0.45)",
  noFundo: "#0f172a",
  noBorda: "#cbd5e1",
  apoio: "#cbd5e1",
  apoioFundo: "rgba(203,213,225,0.18)",
  carga: "#f87171",
  cargaFundo: "rgba(248,113,113,0.16)",
  shell: "#334155",
  shellBorda: "#94a3b8",
  deslocamento: "#38bdf8",
};

function paleta(estado: EstadoRender2D): PaletaMef {
  return estado.tema === "escuro" ? PALETA_ESCURA : PALETA_CLARA;
}

// ---------------------------------------------------------------------------
// Geometria pura de entidades (bbox, snap, segmentos, centro)
// ---------------------------------------------------------------------------

function coordenada(p: Ponto2D | undefined, eixo: "x" | "y"): number {
  if (!p) return 0;
  return numero(eixo === "x" ? p.x : p.y, 0);
}

function pontoValido(p: Ponto2D | undefined): boolean {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
}

function bboxDoSegmento(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  margem: number,
): BBox2D {
  return {
    minX: Math.min(ax, bx) - margem,
    minY: Math.min(ay, by) - margem,
    maxX: Math.max(ax, bx) + margem,
    maxY: Math.max(ay, by) + margem,
  };
}

function bboxCarga(e: CargaMef2D): BBox2D {
  if (e.tipo === "distribuida" && (pontoValido(e.de) || pontoValido(e.para))) {
    return bboxDoSegmento(
      coordenada(e.de, "x"),
      coordenada(e.de, "y"),
      coordenada(e.para, "x"),
      coordenada(e.para, "y"),
      MARGEM_CARGA,
    );
  }
  const x = numero(e.x, 0);
  const y = numero(e.y, 0);
  return { minX: x - MARGEM_CARGA, minY: y - MARGEM_CARGA, maxX: x + MARGEM_CARGA, maxY: y + MARGEM_CARGA };
}

function bboxDaEntidade(e: EntidadeMef2D): BBox2D {
  switch (e.tipo) {
    case "no": {
      const x = numero(e.x, 0);
      const y = numero(e.y, 0);
      return { minX: x - MARGEM_NO, minY: y - MARGEM_NO, maxX: x + MARGEM_NO, maxY: y + MARGEM_NO };
    }
    case "barra":
      return bboxDoSegmento(
        coordenada(e.de, "x"),
        coordenada(e.de, "y"),
        coordenada(e.para, "x"),
        coordenada(e.para, "y"),
        MARGEM_BARRA,
      );
    case "shell": {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      const nos = Array.isArray(e.nos) ? e.nos : [];
      for (const p of nos) {
        if (!pontoValido(p)) continue;
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
      return { minX, minY, maxX, maxY };
    }
    case "nodal":
    case "distribuida":
      return bboxCarga(e);
  }
}

function pontosSnapDaEntidade(e: EntidadeMef2D): Array<{ ponto: Ponto2D; tipo: "no" | "meio" }> {
  switch (e.tipo) {
    case "no":
      return [{ ponto: { x: numero(e.x, 0), y: numero(e.y, 0) }, tipo: "no" }];
    case "barra": {
      const de = { x: coordenada(e.de, "x"), y: coordenada(e.de, "y") };
      const para = { x: coordenada(e.para, "x"), y: coordenada(e.para, "y") };
      return [
        { ponto: de, tipo: "no" },
        { ponto: para, tipo: "no" },
        { ponto: { x: (de.x + para.x) / 2, y: (de.y + para.y) / 2 }, tipo: "meio" },
      ];
    }
    case "shell": {
      const saida: Array<{ ponto: Ponto2D; tipo: "no" | "meio" }> = [];
      let somaX = 0;
      let somaY = 0;
      let total = 0;
      const nos = Array.isArray(e.nos) ? e.nos : [];
      for (const p of nos) {
        if (!pontoValido(p)) continue;
        saida.push({ ponto: { x: p.x, y: p.y }, tipo: "no" });
        somaX += p.x;
        somaY += p.y;
        total++;
      }
      if (total >= 3) {
        saida.push({ ponto: { x: somaX / total, y: somaY / total }, tipo: "meio" });
      }
      return saida;
    }
    case "nodal":
      return [{ ponto: { x: numero(e.x, 0), y: numero(e.y, 0) }, tipo: "no" }];
    case "distribuida": {
      const de = { x: coordenada(e.de, "x"), y: coordenada(e.de, "y") };
      const para = { x: coordenada(e.para, "x"), y: coordenada(e.para, "y") };
      if (!pontoValido(e.de) && !pontoValido(e.para)) {
        return [{ ponto: { x: numero(e.x, 0), y: numero(e.y, 0) }, tipo: "no" }];
      }
      return [
        { ponto: de, tipo: "no" },
        { ponto: para, tipo: "no" },
        { ponto: { x: (de.x + para.x) / 2, y: (de.y + para.y) / 2 }, tipo: "meio" },
      ];
    }
  }
}

function segmentosDaEntidade(e: EntidadeMef2D): Array<[Ponto2D, Ponto2D]> {
  switch (e.tipo) {
    case "barra": {
      const de = { x: coordenada(e.de, "x"), y: coordenada(e.de, "y") };
      const para = { x: coordenada(e.para, "x"), y: coordenada(e.para, "y") };
      return [[de, para]];
    }
    case "shell": {
      const validos: Ponto2D[] = [];
      const nos = Array.isArray(e.nos) ? e.nos : [];
      for (const p of nos) {
        if (pontoValido(p)) validos.push({ x: p.x, y: p.y });
      }
      if (validos.length < 2) return [];
      const segs: Array<[Ponto2D, Ponto2D]> = [];
      for (let i = 0; i < validos.length - 1; i++) segs.push([validos[i], validos[i + 1]]);
      if (validos.length >= 3) segs.push([validos[validos.length - 1], validos[0]]);
      return segs;
    }
    case "distribuida": {
      if (!pontoValido(e.de) && !pontoValido(e.para)) return [];
      const de = { x: coordenada(e.de, "x"), y: coordenada(e.de, "y") };
      const para = { x: coordenada(e.para, "x"), y: coordenada(e.para, "y") };
      return [[de, para]];
    }
    default:
      return [];
  }
}

export function centroEntidadeMef2D(e: EntidadeMef2D): Ponto2D {
  switch (e.tipo) {
    case "no":
      return { x: numero(e.x, 0), y: numero(e.y, 0) };
    case "barra":
      return {
        x: (coordenada(e.de, "x") + coordenada(e.para, "x")) / 2,
        y: (coordenada(e.de, "y") + coordenada(e.para, "y")) / 2,
      };
    case "shell": {
      let somaX = 0;
      let somaY = 0;
      let total = 0;
      const nos = Array.isArray(e.nos) ? e.nos : [];
      for (const p of nos) {
        if (!pontoValido(p)) continue;
        somaX += p.x;
        somaY += p.y;
        total++;
      }
      return total > 0 ? { x: somaX / total, y: somaY / total } : { x: 0, y: 0 };
    }
    case "nodal":
      return { x: numero(e.x, 0), y: numero(e.y, 0) };
    case "distribuida":
      return {
        x: (coordenada(e.de, "x") + coordenada(e.para, "x")) / 2,
        y: (coordenada(e.de, "y") + coordenada(e.para, "y")) / 2,
      };
  }
}

// ---------------------------------------------------------------------------
// Transformação mundo → tela sem alocar objetos (precisão em UTM preservada)
// ---------------------------------------------------------------------------

function telaX(vista: Vista2D, x: number): number {
  return vista.largura / 2 + (x - vista.cx) * vista.escala;
}

function telaY(vista: Vista2D, y: number): number {
  return vista.altura / 2 - (y - vista.cy) * vista.escala;
}

// ---------------------------------------------------------------------------
// Desenho auxiliar
// ---------------------------------------------------------------------------

function caminhoRetangulo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  largura: number,
  altura: number,
  raio: number,
): void {
  const r = Math.max(0, Math.min(raio, largura / 2, altura / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + largura - r, y);
  ctx.quadraticCurveTo(x + largura, y, x + largura, y + r);
  ctx.lineTo(x + largura, y + altura - r);
  ctx.quadraticCurveTo(x + largura, y + altura, x + largura - r, y + altura);
  ctx.lineTo(x + r, y + altura);
  ctx.quadraticCurveTo(x, y + altura, x, y + altura - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function desenharRotulo(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  estado: EstadoRender2D,
  alinhamento: "centro" | "esquerda" = "centro",
  corBorda?: string,
): void {
  if (!texto) return;
  const p = paleta(estado);
  ctx.save();
  ctx.font = FONTE_ROTULO;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const larguraTexto = typeof ctx.measureText === "function" ? ctx.measureText(texto).width : texto.length * 6.5;
  const padX = 5;
  const altura = 16;
  const largura = larguraTexto + padX * 2;
  const x0 = alinhamento === "centro" ? x - largura / 2 : x;
  const y0 = y - altura / 2;
  caminhoRetangulo(ctx, x0, y0, largura, altura, 4);
  ctx.fillStyle = p.fundoTexto;
  ctx.fill();
  ctx.strokeStyle = corBorda ?? p.bordaTexto;
  ctx.lineWidth = corBorda ? 1.4 : 1;
  ctx.stroke();
  ctx.fillStyle = p.texto;
  ctx.fillText(texto, x0 + padX, y + 0.5);
  ctx.restore();
}

function corAtiva(estado: EstadoRender2D, p: PaletaMef, padrao: string): string {
  if (estado.selecionado) return p.destaqueSel;
  if (estado.hover || estado.arrastando) return p.destaqueHover;
  return padrao;
}

function desenharSeta(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  ux: number,
  uy: number,
  comprimento: number,
  ponta = 8,
): void {
  const baseX = tipX - ux * comprimento;
  const baseY = tipY - uy * comprimento;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.lineTo(tipX - ux * ponta * 0.55, tipY - uy * ponta * 0.55);
  ctx.stroke();
  const nx = -uy;
  const ny = ux;
  const hbX = tipX - ux * ponta;
  const hbY = tipY - uy * ponta;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(hbX + nx * ponta * 0.5, hbY + ny * ponta * 0.5);
  ctx.lineTo(hbX - nx * ponta * 0.5, hbY - ny * ponta * 0.5);
  ctx.closePath();
  ctx.fill();
}

function desenharApoio(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  apoio: TipoApoioMef2D | undefined,
  estado: EstadoRender2D,
  p: PaletaMef,
): void {
  if (!apoio || apoio === "livre") return;
  const ativo = estado.selecionado || estado.hover || estado.arrastando;
  const cor = corAtiva(estado, p, p.apoio);
  ctx.save();

  if (apoio === "engaste") {
    const xLinha = cx + 9;
    const meiaH = 13;
    ctx.strokeStyle = cor;
    ctx.lineWidth = estado.selecionado ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(xLinha, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(xLinha, cy - meiaH);
    ctx.lineTo(xLinha, cy + meiaH);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const y = cy - meiaH + 3 + (i * (2 * meiaH - 6)) / 4;
      ctx.beginPath();
      ctx.moveTo(xLinha, y);
      ctx.lineTo(xLinha + 7, y + 5);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const h = apoio === "fixo" ? 12 : 10;
  const meia = h * 0.72;
  const baseY = cy + h;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - meia, baseY);
  ctx.lineTo(cx + meia, baseY);
  ctx.closePath();
  ctx.fillStyle = ativo ? p.halo : p.apoioFundo;
  ctx.fill();
  ctx.strokeStyle = cor;
  ctx.lineWidth = estado.selecionado ? 2.2 : 1.6;
  ctx.stroke();

  if (apoio === "fixo") {
    ctx.beginPath();
    ctx.moveTo(cx - meia - 4, baseY);
    ctx.lineTo(cx + meia + 4, baseY);
    ctx.stroke();
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 4; i++) {
      const hx = cx - meia + (2 * meia * i) / 3;
      ctx.beginPath();
      ctx.moveTo(hx, baseY);
      ctx.lineTo(hx + 4, baseY + 5);
      ctx.stroke();
    }
  } else {
    const raio = 3.1;
    const ry = baseY + raio + 0.5;
    ctx.fillStyle = p.apoioFundo;
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 2; i++) {
      const rx = cx + (i === 0 ? -meia * 0.5 : meia * 0.5);
      ctx.beginPath();
      ctx.arc(rx, ry, raio, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const groundY = ry + raio + 2;
    ctx.beginPath();
    ctx.moveTo(cx - meia - 4, groundY);
    ctx.lineTo(cx + meia + 4, groundY);
    ctx.stroke();
  }
  ctx.restore();
}

function partesEsforco(esforco: ValorEsforcoMef2D | undefined): string {
  if (esforco == null) return "";
  if (typeof esforco === "string") return esforco;
  if (typeof esforco === "number") {
    return Number.isFinite(esforco) ? `${fmt(esforco, 1)} kN` : "";
  }
  let texto = "";
  if (typeof esforco.n === "number" && Number.isFinite(esforco.n)) {
    texto += `${texto ? " · " : ""}N ${fmt(esforco.n, 1)} kN`;
  }
  if (typeof esforco.v === "number" && Number.isFinite(esforco.v)) {
    texto += `${texto ? " · " : ""}V ${fmt(esforco.v, 1)} kN`;
  }
  if (typeof esforco.m === "number" && Number.isFinite(esforco.m)) {
    texto += `${texto ? " · " : ""}M ${fmt(esforco.m, 1)} kNm`;
  }
  return texto;
}

function rotuloBarra(e: BarraMef2D): string {
  let texto = typeof e.perfil === "string" ? e.perfil : "";
  if (typeof e.taxaUtilizacao === "number" && Number.isFinite(e.taxaUtilizacao)) {
    const pct = e.taxaUtilizacao * 100;
    texto += `${texto ? " · " : ""}${fmt(pct, 0)}%`;
  }
  const esf = partesEsforco(e.esforco);
  if (esf) texto += `${texto ? " · " : ""}${esf}`;
  return texto;
}

function rotuloCarga(e: CargaMef2D): string {
  const fx = numero(e.fx, 0);
  const fy = numero(e.fy, 0);
  const hypot = Math.hypot(fx, fy);
  const valor = e.valor != null && Number.isFinite(e.valor) ? e.valor : hypot;
  const unidade = e.tipo === "distribuida" ? "kN/m" : "kN";
  const base = `${fmt(valor, 1)} ${unidade}`;
  return e.nome ? `${e.nome} · ${base}` : base;
}

// ---------------------------------------------------------------------------
// Desenho por tipo de entidade
// ---------------------------------------------------------------------------

function desenharNo(ctx: CanvasRenderingContext2D, e: NoMef2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const x = numero(e.x, 0);
  const y = numero(e.y, 0);
  const sx = telaX(estado.vista, x);
  const sy = telaY(estado.vista, y);
  if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  ctx.save();
  if (ativo) {
    ctx.fillStyle = p.halo;
    ctx.beginPath();
    ctx.arc(sx, sy, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  desenharApoio(ctx, sx, sy, e.apoio, estado, p);

  // Vetor de deslocamento nodal (se houver), amplificado apenas em direção.
  if (e.deslocamento) {
    const dx = numero(e.deslocamento.dx, numero(e.deslocamento.x, 0));
    const dy = numero(e.deslocamento.dy, numero(e.deslocamento.y, 0));
    const mag = Math.hypot(dx, dy);
    if (Number.isFinite(mag) && mag > 1e-12) {
      const ux = dx / mag;
      const uy = -dy / mag;
      ctx.strokeStyle = p.deslocamento;
      ctx.fillStyle = p.deslocamento;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      desenharSeta(ctx, sx + ux * 20, sy + uy * 20, ux, uy, 20, 6);
    }
  }

  ctx.beginPath();
  ctx.arc(sx, sy, estado.selecionado ? 4.2 : 3.2, 0, Math.PI * 2);
  ctx.fillStyle = p.noFundo;
  ctx.fill();
  ctx.strokeStyle = corAtiva(estado, p, p.noBorda);
  ctx.lineWidth = estado.selecionado ? 2.4 : 1.6;
  ctx.stroke();

  if (ativo && e.nome) {
    ctx.save();
    ctx.translate(sx, sy + 26);
    desenharRotulo(ctx, e.nome, 0, 0, estado, "centro");
    ctx.restore();
  }
  ctx.restore();
}

function desenharBarra(ctx: CanvasRenderingContext2D, e: BarraMef2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const ax = telaX(estado.vista, coordenada(e.de, "x"));
  const ay = telaY(estado.vista, coordenada(e.de, "y"));
  const bx = telaX(estado.vista, coordenada(e.para, "x"));
  const by = telaY(estado.vista, coordenada(e.para, "y"));
  if (!Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(bx) || !Number.isFinite(by)) return;

  const dx = bx - ax;
  const dy = by - ay;
  const comp = Math.hypot(dx, dy);
  const taxaValida = typeof e.taxaUtilizacao === "number" && Number.isFinite(e.taxaUtilizacao);
  const cor = taxaValida
    ? corMapaCalor(e.taxaUtilizacao as number)
    : corAtiva(estado, p, p.steel);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;
  const espessura = estado.selecionado ? 3.4 : 2.6;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (ativo) {
    ctx.strokeStyle = p.halo;
    ctx.lineWidth = espessura + 8;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  ctx.strokeStyle = p.steelBorda;
  ctx.lineWidth = espessura + 2.2;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();

  ctx.strokeStyle = cor;
  ctx.lineWidth = espessura;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();

  ctx.strokeStyle = p.steelBrilho;
  ctx.lineWidth = Math.max(0.7, espessura * 0.22);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();

  if (comp > 1e-6) {
    const ux = dx / comp;
    const uy = dy / comp;
    const critica = taxaValida && (e.taxaUtilizacao as number) > 1;
    const rotulo = rotuloBarra(e);
    const mostrarRotulo =
      ativo || taxaValida || e.esforco != null || (!!rotulo && estado.zoom >= 1.2);
    if (mostrarRotulo && rotulo && comp >= 18) {
      let anguloTexto = Math.atan2(dy, dx);
      if (anguloTexto > Math.PI / 2 || anguloTexto < -Math.PI / 2) anguloTexto += Math.PI;
      const offset = espessura / 2 + 14;
      const midX = (ax + bx) / 2 + uy * offset;
      const midY = (ay + by) / 2 - ux * offset;
      ctx.save();
      ctx.translate(midX, midY);
      ctx.rotate(anguloTexto);
      desenharRotulo(
        ctx,
        rotulo,
        0,
        0,
        estado,
        "centro",
        critica ? corMapaCalor(1) : undefined,
      );
      ctx.restore();
    }
    // Marcadores discretos nas extremidades da barra.
    ctx.fillStyle = cor;
    for (let i = 0; i < 2; i++) {
      const px = i === 0 ? ax : bx;
      const py = i === 0 ? ay : by;
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function desenharShell(ctx: CanvasRenderingContext2D, e: ShellMef2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const nos = Array.isArray(e.nos) ? e.nos : [];
  let validos = 0;
  let somaX = 0;
  let somaY = 0;
  for (let i = 0; i < nos.length; i++) {
    const pt = nos[i];
    if (!pontoValido(pt)) continue;
    validos++;
    somaX += pt.x;
    somaY += pt.y;
  }
  if (validos === 0) return;

  const cx = telaX(estado.vista, somaX / validos);
  const cy = telaY(estado.vista, somaY / validos);
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return;

  const ativo = estado.selecionado || estado.hover || estado.arrastando;
  const temMapa = typeof e.valorMapa === "number" && Number.isFinite(e.valorMapa);
  const corPreench = temMapa ? corMapaCalor(e.valorMapa as number) : p.shell;
  const borda = corAtiva(estado, p, p.shellBorda);

  ctx.save();
  ctx.beginPath();
  let primeiro = true;
  let desenhados = 0;
  for (let i = 0; i < nos.length; i++) {
    const pt = nos[i];
    if (!pontoValido(pt)) continue;
    const sx = telaX(estado.vista, pt.x);
    const sy = telaY(estado.vista, pt.y);
    if (!Number.isFinite(sx) || !Number.isFinite(sy)) continue;
    if (primeiro) {
      ctx.moveTo(sx, sy);
      primeiro = false;
    } else {
      ctx.lineTo(sx, sy);
    }
    desenhados++;
  }
  if (desenhados >= 3) ctx.closePath();

  if (ativo && desenhados >= 2) {
    ctx.strokeStyle = p.halo;
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  if (desenhados >= 3) {
    const alfaAnterior = typeof ctx.globalAlpha === "number" ? ctx.globalAlpha : 1;
    if (temMapa) ctx.globalAlpha = alfaAnterior * 0.82;
    ctx.fillStyle = corPreench;
    ctx.fill();
    ctx.globalAlpha = alfaAnterior;
    ctx.strokeStyle = borda;
    ctx.lineWidth = estado.selecionado ? 2.4 : 1.5;
    ctx.stroke();
  } else if (desenhados === 2) {
    ctx.strokeStyle = borda;
    ctx.lineWidth = estado.selecionado ? 2.4 : 1.6;
    ctx.stroke();
  } else {
    ctx.fillStyle = borda;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (ativo && desenhados >= 3) {
    ctx.fillStyle = p.destaqueSel;
    for (let i = 0; i < nos.length; i++) {
      const pt = nos[i];
      if (!pontoValido(pt)) continue;
      const sx = telaX(estado.vista, pt.x);
      const sy = telaY(estado.vista, pt.y);
      if (!Number.isFinite(sx) || !Number.isFinite(sy)) continue;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  if (ativo && (e.nome || temMapa)) {
    let rotulo = e.nome ?? "";
    if (temMapa) rotulo += `${rotulo ? " · " : ""}${fmt(e.valorMapa as number, 2)}`;
    ctx.save();
    ctx.translate(cx, cy);
    desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
    ctx.restore();
  }
}

function desenharCarga(ctx: CanvasRenderingContext2D, e: CargaMef2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const vista = estado.vista;
  const fx = numero(e.fx, 0);
  const fy = numero(e.fy, 0);
  const hypot = Math.hypot(fx, fy);
  const mag = e.valor != null && Number.isFinite(e.valor) ? e.valor : hypot;
  const valor = Math.abs(mag);
  let ux = 0;
  let uy = 0;
  if (hypot > 1e-12) {
    ux = fx / hypot;
    uy = -fy / hypot;
  } else if (valor > 0) {
    // Sem vetor explícito, adota gravidade para baixo.
    ux = 0;
    uy = 1;
  }
  const rotulo = rotuloCarga(e);
  ctx.save();
  ctx.strokeStyle = p.carga;
  ctx.fillStyle = p.carga;
  ctx.lineCap = "round";

  if (e.tipo === "nodal") {
    const sx = telaX(vista, numero(e.x, 0));
    const sy = telaY(vista, numero(e.y, 0));
    if (!Number.isFinite(sx) || !Number.isFinite(sy)) {
      ctx.restore();
      return;
    }
    ctx.fillStyle = p.cargaFundo;
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.carga;
    if (hypot > 1e-12 || valor > 0) {
      const comprimento = clamp(24 + Math.sqrt(valor) * 3, 24, 54);
      ctx.lineWidth = 1.8;
      desenharSeta(ctx, sx, sy, ux, uy, comprimento, 8);
      if (rotulo) {
        const nx = -uy;
        const ny = ux;
        const mx = sx - ux * comprimento * 0.55 + nx * 14;
        const my = sy - uy * comprimento * 0.55 + ny * 14;
        ctx.save();
        ctx.translate(mx, my);
        desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
        ctx.restore();
      }
    } else if (rotulo) {
      ctx.save();
      ctx.translate(sx + 10, sy - 10);
      desenharRotulo(ctx, rotulo, 0, 0, estado, "esquerda");
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Carga distribuída: fileira de setas entre de e para + linha de cauda.
  let ax: number;
  let ay: number;
  let bx: number;
  let by: number;
  if (pontoValido(e.de) && pontoValido(e.para)) {
    ax = telaX(vista, coordenada(e.de, "x"));
    ay = telaY(vista, coordenada(e.de, "y"));
    bx = telaX(vista, coordenada(e.para, "x"));
    by = telaY(vista, coordenada(e.para, "y"));
  } else {
    ax = telaX(vista, numero(e.x, 0));
    ay = telaY(vista, numero(e.y, 0));
    bx = ax;
    by = ay;
  }
  if (
    !Number.isFinite(ax) ||
    !Number.isFinite(ay) ||
    !Number.isFinite(bx) ||
    !Number.isFinite(by)
  ) {
    ctx.restore();
    return;
  }

  const dx = bx - ax;
  const dy = by - ay;
  const comp = Math.hypot(dx, dy);
  const seta = 18;
  if (hypot > 1e-12 || valor > 0) {
    const n = comp < 8 ? 1 : clamp(Math.floor(comp / 24) + 1, 2, 10);
    if (comp > 1e-6) {
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = p.carga;
      ctx.beginPath();
      ctx.moveTo(ax - ux * seta, ay - uy * seta);
      ctx.lineTo(bx - ux * seta, by - uy * seta);
      ctx.stroke();
    }
    ctx.lineWidth = 1.6;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const tx = ax + dx * t;
      const ty = ay + dy * t;
      ctx.fillStyle = p.carga;
      desenharSeta(ctx, tx, ty, ux, uy, seta, 6);
    }
  }
  if (rotulo) {
    const mx = (ax + bx) / 2 - ux * (seta + 11);
    const my = (ay + by) / 2 - uy * (seta + 11);
    ctx.save();
    ctx.translate(mx, my);
    desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
    ctx.restore();
  }
  ctx.restore();
}

function desenharMef(ctx: CanvasRenderingContext2D, entidade: EntidadeMef2D, estado: EstadoRender2D): void {
  switch (entidade.tipo) {
    case "no":
      desenharNo(ctx, entidade, estado);
      break;
    case "barra":
      desenharBarra(ctx, entidade, estado);
      break;
    case "shell":
      desenharShell(ctx, entidade, estado);
      break;
    case "nodal":
    case "distribuida":
      desenharCarga(ctx, entidade, estado);
      break;
  }
}

function desenharPreviewMef(
  ctx: CanvasRenderingContext2D,
  origem: Ponto2D,
  destino: Ponto2D,
  estado: EstadoRender2D,
): void {
  const ax = telaX(estado.vista, origem.x);
  const ay = telaY(estado.vista, origem.y);
  const bx = telaX(estado.vista, destino.x);
  const by = telaY(estado.vista, destino.y);
  if (!Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(bx) || !Number.isFinite(by)) return;
  const destaque = estado.tema === "escuro" ? "#c4b5fd" : "#2563eb";
  const dx = bx - ax;
  const dy = by - ay;
  const comp = Math.hypot(dx, dy);

  ctx.save();
  ctx.strokeStyle = destaque;
  ctx.fillStyle = destaque;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 4]);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, 5, 0, Math.PI * 2);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (comp > 12) {
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-12, -5);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export const rendererMef2D: Renderer2D<EntidadeMef2D> = {
  id: (entidade) => entidade.id,
  bbox: bboxDaEntidade,
  pontosSnap: pontosSnapDaEntidade,
  segmentos: segmentosDaEntidade,
  desenhar: desenharMef,
  desenharPreview: desenharPreviewMef,
};

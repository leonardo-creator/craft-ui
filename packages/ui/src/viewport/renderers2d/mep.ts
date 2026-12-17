/**
 * Renderer 2D de instalações MEP (Hefesto): prumadas verticais, condutos
 * (tubulação/eletroduto/duto), quadros (elétrico, barrilete, central GLP) e
 * pontos (tomada, luminária, ponto hidráulico, hidrante e sprinkler), com
 * paleta normativa por sistema e rótulos técnicos legíveis em qualquer zoom.
 */
import type { BBox2D, EstadoRender2D, Ponto2D, Renderer2D, Tema2D } from "./tipos";
import { paraTela } from "./tipos";

export type SistemaMep = "agua_fria" | "agua_quente" | "esgoto" | "gas" | "incendio" | "eletrica";

export type DirecaoPrumada = "subindo" | "descendo";

export type TipoPontoMep = "tomada" | "luminaria" | "ponto_hidraulico" | "hidrante" | "sprinkler";

export type TipoQuadroMep = "eletrico" | "barrilete" | "central_glp";

export interface BaseEntidadeMep2D {
  id: string;
  sistema: SistemaMep;
  nome?: string;
  /** Etiqueta técnica (ex.: "AF-1", "TQ-1", "PC-1"). */
  etiqueta?: string;
  /** Raio do símbolo em unidades de mundo (m); se omitido, derivado por tipo. */
  raio?: number;
  /** Cota em metros (opcional, só para rótulo). */
  cota?: number;
}

export interface PrumadaMep2D extends BaseEntidadeMep2D {
  tipo: "prumada";
  x: number;
  y: number;
  sentido?: DirecaoPrumada;
  dnMm?: number;
}

export interface CondutoMep2D extends BaseEntidadeMep2D {
  tipo: "conduto";
  de: Ponto2D;
  para: Ponto2D;
  dnMm: number;
  circuito?: string;
}

export interface QuadroMep2D extends BaseEntidadeMep2D {
  tipo: "quadro";
  x: number;
  y: number;
  largura?: number;
  altura?: number;
  identificacao?: string;
  tipoQuadro?: TipoQuadroMep;
  circuitos?: number;
}

export interface PontoMep2D extends BaseEntidadeMep2D {
  tipo: "ponto";
  x: number;
  y: number;
  tipoPonto?: TipoPontoMep;
  /** Rotação do símbolo em graus. */
  rotacao?: number;
}

export type EntidadeMep2D = PrumadaMep2D | CondutoMep2D | QuadroMep2D | PontoMep2D;

export type TipoEntidadeMep2D = EntidadeMep2D["tipo"];

export interface CoresSistemaMep {
  /** Cor normativa principal do sistema. */
  principal: string;
  /** Borda de contraste para traços e preenchimentos. */
  borda: string;
  /** Fundo suave para preenchimento dos símbolos. */
  fundo: string;
  /** Halo translúcido de foco/seleção. */
  halo: string;
  /** Cor de brilho/detalhe interno. */
  brilho: string;
}

const PALETA_CLARA: Record<SistemaMep, CoresSistemaMep> = {
  agua_fria: {
    principal: "#0369a1",
    borda: "#075985",
    fundo: "#e0f2fe",
    halo: "rgba(3,105,161,0.24)",
    brilho: "rgba(224,242,254,0.85)",
  },
  agua_quente: {
    principal: "#dc2626",
    borda: "#991b1b",
    fundo: "#fee2e2",
    halo: "rgba(220,38,38,0.22)",
    brilho: "rgba(254,226,226,0.85)",
  },
  esgoto: {
    principal: "#a16207",
    borda: "#713f12",
    fundo: "#fef3c7",
    halo: "rgba(161,98,7,0.24)",
    brilho: "rgba(254,243,199,0.85)",
  },
  gas: {
    principal: "#eab308",
    borda: "#854d0e",
    fundo: "#fef9c3",
    halo: "rgba(234,179,8,0.28)",
    brilho: "rgba(254,249,195,0.85)",
  },
  incendio: {
    principal: "#b91c1c",
    borda: "#7f1d1d",
    fundo: "#fee2e2",
    halo: "rgba(185,28,28,0.24)",
    brilho: "rgba(254,226,226,0.85)",
  },
  eletrica: {
    principal: "#d97706",
    borda: "#92400e",
    fundo: "#ffedd5",
    halo: "rgba(217,119,6,0.24)",
    brilho: "rgba(255,237,213,0.85)",
  },
};

const PALETA_ESCURA: Record<SistemaMep, CoresSistemaMep> = {
  agua_fria: {
    principal: "#38bdf8",
    borda: "#082f49",
    fundo: "rgba(56,189,248,0.16)",
    halo: "rgba(56,189,248,0.28)",
    brilho: "rgba(224,242,254,0.45)",
  },
  agua_quente: {
    principal: "#f87171",
    borda: "#450a0a",
    fundo: "rgba(248,113,113,0.16)",
    halo: "rgba(248,113,113,0.28)",
    brilho: "rgba(254,226,226,0.45)",
  },
  esgoto: {
    principal: "#ca8a04",
    borda: "#422006",
    fundo: "rgba(202,138,4,0.16)",
    halo: "rgba(202,138,4,0.26)",
    brilho: "rgba(254,243,199,0.42)",
  },
  gas: {
    principal: "#fde047",
    borda: "#422006",
    fundo: "rgba(253,224,71,0.16)",
    halo: "rgba(253,224,71,0.26)",
    brilho: "rgba(254,249,195,0.5)",
  },
  incendio: {
    principal: "#ef4444",
    borda: "#450a0a",
    fundo: "rgba(239,68,68,0.16)",
    halo: "rgba(239,68,68,0.28)",
    brilho: "rgba(254,226,226,0.45)",
  },
  eletrica: {
    principal: "#fbbf24",
    borda: "#451a03",
    fundo: "rgba(251,191,36,0.16)",
    halo: "rgba(251,191,36,0.28)",
    brilho: "rgba(255,237,213,0.45)",
  },
};

export const CORES_SISTEMA_MEP: Record<Tema2D, Record<SistemaMep, CoresSistemaMep>> = {
  claro: PALETA_CLARA,
  escuro: PALETA_ESCURA,
};

export function coresSistemaMep(sistema: SistemaMep, tema: Tema2D = "claro"): CoresSistemaMep {
  const paleta = CORES_SISTEMA_MEP[tema] ?? CORES_SISTEMA_MEP.claro;
  return paleta[sistema] ?? CORES_SISTEMA_MEP.claro.agua_fria;
}

export const PREFIXO_SISTEMA_MEP: Record<SistemaMep, string> = {
  agua_fria: "AF",
  agua_quente: "TQ",
  esgoto: "ES",
  gas: "GLP",
  incendio: "HI",
  eletrica: "PC",
};

export function prefixoSistemaMep(sistema: SistemaMep): string {
  return PREFIXO_SISTEMA_MEP[sistema] ?? "MEP";
}

export const DESCRICAO_PONTO_MEP: Record<TipoPontoMep, string> = {
  tomada: "Tomada",
  luminaria: "Luminária",
  ponto_hidraulico: "Ponto hidráulico",
  hidrante: "Hidrante",
  sprinkler: "Sprinkler",
};

export function tipoPontoEfetivo(e: Pick<PontoMep2D, "sistema" | "tipoPonto">): TipoPontoMep {
  if (e.tipoPonto) return e.tipoPonto;
  if (e.sistema === "eletrica") return "tomada";
  if (e.sistema === "incendio") return "hidrante";
  return "ponto_hidraulico";
}

export function tipoQuadroEfetivo(e: Pick<QuadroMep2D, "sistema" | "tipoQuadro">): TipoQuadroMep {
  if (e.tipoQuadro) return e.tipoQuadro;
  if (e.sistema === "eletrica") return "eletrico";
  if (e.sistema === "gas") return "central_glp";
  return "barrilete";
}

const RAIO_PRUMADA = 0.5;
const RAIO_PONTO = 0.4;
const LARGURA_QUADRO = 1.6;
const ALTURA_QUADRO = 1.0;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function numero(valor: number | undefined, padrao: number): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : padrao;
}

function primeiroTexto(...valores: Array<string | undefined>): string | undefined {
  for (const valor of valores) {
    if (typeof valor === "string" && valor.length > 0) return valor;
  }
  return undefined;
}

function sufixoDeId(id: string): string {
  const casamento = /(\d+)\s*$/.exec(id);
  return casamento ? casamento[1] : "1";
}

function partesRotulo(partes: Array<string | null | undefined>): string {
  const vistas = new Set<string>();
  for (const parte of partes) {
    if (typeof parte === "string" && parte.length > 0) vistas.add(parte);
  }
  return Array.from(vistas).join(" · ");
}

export function dimensoesQuadroMep(e: Pick<QuadroMep2D, "largura" | "altura">): { largura: number; altura: number } {
  const larguraBruta =
    typeof e.largura === "number" && Number.isFinite(e.largura) && e.largura > 0 ? e.largura : LARGURA_QUADRO;
  const alturaBruta =
    typeof e.altura === "number" && Number.isFinite(e.altura) && e.altura > 0 ? e.altura : ALTURA_QUADRO;
  return { largura: clamp(larguraBruta, 0.05, 1e6), altura: clamp(alturaBruta, 0.05, 1e6) };
}

export function etiquetaPrumadaMep(e: Pick<PrumadaMep2D, "sistema" | "etiqueta" | "nome" | "id">): string {
  const explicita = primeiroTexto(e.etiqueta, e.nome);
  if (explicita) return explicita;
  return `${prefixoSistemaMep(e.sistema)}-${sufixoDeId(e.id)}`;
}

export function etiquetaCondutoMep(e: CondutoMep2D): string {
  const dn = Math.max(0, Math.round(numero(e.dnMm, 50)));
  return partesRotulo([primeiroTexto(e.etiqueta, e.nome), e.circuito, `DN ${dn}`]);
}

export function etiquetaQuadroMep(e: QuadroMep2D): string {
  const tipo = tipoQuadroEfetivo(e);
  const sufixo = sufixoDeId(e.id);
  const padrao =
    tipo === "eletrico" ? `QG-${sufixo}` : tipo === "barrilete" ? `Barrilete-${sufixo}` : `GLP-${sufixo}`;
  const identificacao = primeiroTexto(e.identificacao, e.etiqueta, e.nome) ?? padrao;
  const circuitos =
    typeof e.circuitos === "number" && Number.isFinite(e.circuitos) && e.circuitos > 0
      ? `${Math.round(e.circuitos)} circ.`
      : null;
  return partesRotulo([identificacao, circuitos]);
}

export function etiquetaPontoMep(e: PontoMep2D): string {
  const identificacao = primeiroTexto(e.etiqueta, e.nome);
  if (!identificacao) return "";
  return partesRotulo([identificacao, DESCRICAO_PONTO_MEP[tipoPontoEfetivo(e)]]);
}

function rotuloPrumada(e: PrumadaMep2D): string {
  const etiqueta = etiquetaPrumadaMep(e);
  const dn = typeof e.dnMm === "number" && Number.isFinite(e.dnMm) ? `DN ${Math.round(e.dnMm)}` : null;
  return partesRotulo([etiqueta, dn]);
}

function raioMundo(e: EntidadeMep2D): number {
  if (e.tipo === "conduto" || e.tipo === "quadro") return 0;
  const padrao = e.tipo === "prumada" ? RAIO_PRUMADA : RAIO_PONTO;
  return clamp(numero(e.raio, padrao), 0.01, 1e6);
}

function centroDe(e: EntidadeMep2D): Ponto2D {
  if (e.tipo === "conduto") {
    return {
      x: e.de.x + (e.para.x - e.de.x) / 2,
      y: e.de.y + (e.para.y - e.de.y) / 2,
    };
  }
  return { x: e.x, y: e.y };
}

function cardinais(x: number, y: number, r: number): Array<{ ponto: Ponto2D; tipo: "no" }> {
  return [
    { ponto: { x: x + r, y }, tipo: "no" },
    { ponto: { x: x - r, y }, tipo: "no" },
    { ponto: { x, y: y + r }, tipo: "no" },
    { ponto: { x, y: y - r }, tipo: "no" },
  ];
}

function bboxDaEntidade(e: EntidadeMep2D): BBox2D {
  switch (e.tipo) {
    case "conduto": {
      const margem = Math.max(0.25, numero(e.dnMm, 50) / 2000);
      return {
        minX: Math.min(e.de.x, e.para.x) - margem,
        minY: Math.min(e.de.y, e.para.y) - margem,
        maxX: Math.max(e.de.x, e.para.x) + margem,
        maxY: Math.max(e.de.y, e.para.y) + margem,
      };
    }
    case "quadro": {
      const { largura, altura } = dimensoesQuadroMep(e);
      return {
        minX: e.x - largura / 2,
        minY: e.y - altura / 2,
        maxX: e.x + largura / 2,
        maxY: e.y + altura / 2,
      };
    }
    default: {
      const r = raioMundo(e);
      return { minX: e.x - r, minY: e.y - r, maxX: e.x + r, maxY: e.y + r };
    }
  }
}

function pontosSnapDaEntidade(e: EntidadeMep2D): Array<{ ponto: Ponto2D; tipo: "no" | "meio" }> {
  switch (e.tipo) {
    case "conduto": {
      const meio: Ponto2D = {
        x: e.de.x + (e.para.x - e.de.x) / 2,
        y: e.de.y + (e.para.y - e.de.y) / 2,
      };
      return [
        { ponto: e.de, tipo: "no" },
        { ponto: e.para, tipo: "no" },
        { ponto: meio, tipo: "meio" },
      ];
    }
    case "quadro": {
      const { largura, altura } = dimensoesQuadroMep(e);
      const hw = largura / 2;
      const ha = altura / 2;
      return [
        { ponto: { x: e.x, y: e.y }, tipo: "no" },
        { ponto: { x: e.x - hw, y: e.y - ha }, tipo: "no" },
        { ponto: { x: e.x + hw, y: e.y - ha }, tipo: "no" },
        { ponto: { x: e.x + hw, y: e.y + ha }, tipo: "no" },
        { ponto: { x: e.x - hw, y: e.y + ha }, tipo: "no" },
      ];
    }
    default: {
      const r = raioMundo(e);
      return [{ ponto: { x: e.x, y: e.y }, tipo: "no" }, ...cardinais(e.x, e.y, r)];
    }
  }
}

function segmentosDaEntidade(e: EntidadeMep2D): Array<[Ponto2D, Ponto2D]> {
  switch (e.tipo) {
    case "conduto":
      return [[e.de, e.para]];
    case "quadro": {
      const { largura, altura } = dimensoesQuadroMep(e);
      const hw = largura / 2;
      const ha = altura / 2;
      const a: Ponto2D = { x: e.x - hw, y: e.y - ha };
      const b: Ponto2D = { x: e.x + hw, y: e.y - ha };
      const c: Ponto2D = { x: e.x + hw, y: e.y + ha };
      const d: Ponto2D = { x: e.x - hw, y: e.y + ha };
      return [
        [a, b],
        [b, c],
        [c, d],
        [d, a],
      ];
    }
    default:
      return [];
  }
}

interface PaletaEstado {
  halo: string;
  texto: string;
  fundoTexto: string;
  bordaTexto: string;
}

function paletaEstado(estado: EstadoRender2D): PaletaEstado {
  const escuro = estado.tema === "escuro";
  return {
    halo: estado.selecionado
      ? escuro
        ? "rgba(196,181,253,0.28)"
        : "rgba(37,99,235,0.22)"
      : escuro
        ? "rgba(147,197,253,0.22)"
        : "rgba(29,78,216,0.16)",
    texto: escuro ? "#e2e8f0" : "#0f172a",
    fundoTexto: escuro ? "rgba(13,19,29,0.86)" : "rgba(255,255,255,0.88)",
    bordaTexto: escuro ? "rgba(148,163,184,0.45)" : "rgba(100,116,139,0.35)",
  };
}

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

function desenharHaloCirculo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, cor: string): void {
  ctx.save();
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function desenharHaloRetangulo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  largura: number,
  altura: number,
  cor: string,
  raio = 6,
): void {
  ctx.save();
  ctx.fillStyle = cor;
  caminhoRetangulo(ctx, x - largura / 2, y - altura / 2, largura, altura, raio);
  ctx.fill();
  ctx.restore();
}

const FONTE_ROTULO = "600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/** Rótulo com fundo (pílula) — sempre em px constantes, legível em qualquer zoom. */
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
  const p = paletaEstado(estado);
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

function desenharPrumada(ctx: CanvasRenderingContext2D, e: PrumadaMep2D, estado: EstadoRender2D): void {
  const p = paletaEstado(estado);
  const cores = coresSistemaMep(e.sistema, estado.tema);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const r = clamp(raioMundo(e) * estado.zoom, 8, 26);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  if (ativo) desenharHaloCirculo(ctx, c.x, c.y, r + 8, p.halo);

  const subindo = (e.sentido ?? "subindo") !== "descendo";
  const dir = subindo ? -1 : 1;
  const haste = r + 22;

  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = cores.principal;
  ctx.lineWidth = estado.selecionado ? 2.8 : 2.2;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(c.x, c.y + dir * haste);
  ctx.stroke();

  const baseY = c.y + dir * haste;
  const pontaY = c.y + dir * (haste + 6);
  ctx.fillStyle = cores.principal;
  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(c.x, pontaY);
  ctx.lineTo(c.x - 5, baseY);
  ctx.lineTo(c.x + 5, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fillStyle = cores.fundo;
  ctx.fill();
  ctx.strokeStyle = cores.principal;
  ctx.lineWidth = estado.selecionado ? 2.8 : 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(c.x, c.y, Math.max(2.5, r * 0.55), 0, Math.PI * 2);
  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(c.x, c.y, Math.max(1.6, r * 0.2), 0, Math.PI * 2);
  ctx.fillStyle = cores.principal;
  ctx.fill();
  ctx.restore();

  const yRotulo = subindo ? c.y + r + 18 : c.y - r - 18;
  ctx.save();
  ctx.translate(c.x, yRotulo);
  desenharRotulo(ctx, rotuloPrumada(e), 0, 0, estado, "centro", cores.borda);
  ctx.restore();
}

function desenharConduto(ctx: CanvasRenderingContext2D, e: CondutoMep2D, estado: EstadoRender2D): void {
  const p = paletaEstado(estado);
  const cores = coresSistemaMep(e.sistema, estado.tema);
  const a = paraTela(estado.vista, e.de);
  const b = paraTela(estado.vista, e.para);
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const comp = Math.hypot(dx, dy);
  const dn = Math.max(0, numero(e.dnMm, 50));
  const espessura = clamp(1.5 + dn / 60, 1.5, 16);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (ativo) {
    ctx.strokeStyle = p.halo;
    ctx.lineWidth = espessura + 10;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = espessura + 2.4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();

  ctx.strokeStyle = cores.principal;
  ctx.lineWidth = espessura;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();

  ctx.strokeStyle = cores.brilho;
  ctx.lineWidth = Math.max(0.7, espessura * 0.22);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();

  // Conexões (luvas) nas extremidades do conduto.
  const rLuva = Math.max(2.2, espessura * 0.75);
  for (const ponto of [a, b]) {
    ctx.beginPath();
    ctx.arc(ponto.x, ponto.y, rLuva, 0, Math.PI * 2);
    ctx.fillStyle = cores.fundo;
    ctx.fill();
    ctx.strokeStyle = cores.principal;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  if (comp > 1e-6) {
    const ux = dx / comp;
    const uy = dy / comp;

    if (comp >= 16) {
      const mx = a.x + dx * 0.58;
      const my = a.y + dy * 0.58;
      const tam = clamp(4.5 + espessura * 0.28, 5, 9);
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.fillStyle = cores.brilho;
      ctx.strokeStyle = cores.borda;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(tam, 0);
      ctx.lineTo(-tam * 0.72, -tam * 0.62);
      ctx.lineTo(-tam * 0.72, tam * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const rotulo = etiquetaCondutoMep(e);
    if (rotulo) {
      let anguloTexto = Math.atan2(dy, dx);
      if (anguloTexto > Math.PI / 2 || anguloTexto < -Math.PI / 2) anguloTexto += Math.PI;
      const offset = espessura / 2 + 14;
      const midX = (a.x + b.x) / 2 + uy * offset;
      const midY = (a.y + b.y) / 2 - ux * offset;
      if (comp >= 20) {
        ctx.save();
        ctx.translate(midX, midY);
        ctx.rotate(anguloTexto);
        desenharRotulo(ctx, rotulo, 0, 0, estado, "centro", cores.borda);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2 - offset - 4);
        desenharRotulo(ctx, rotulo, 0, 0, estado, "centro", cores.borda);
        ctx.restore();
      }
    }
  }

  ctx.restore();
}

function desenharQuadro(ctx: CanvasRenderingContext2D, e: QuadroMep2D, estado: EstadoRender2D): void {
  const p = paletaEstado(estado);
  const cores = coresSistemaMep(e.sistema, estado.tema);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const { largura, altura } = dimensoesQuadroMep(e);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  const escalaMin = Math.max(40 / largura, 26 / altura);
  const escalaMax = Math.min(220 / largura, 140 / altura);
  let escala = Math.max(numero(estado.zoom, 1), escalaMin);
  if (escala > escalaMax) escala = escalaMax;

  const w = largura * escala;
  const h = altura * escala;
  const x0 = c.x - w / 2;
  const y0 = c.y - h / 2;
  const x1 = c.x + w / 2;
  const y1 = c.y + h / 2;

  if (ativo) desenharHaloRetangulo(ctx, c.x, c.y, w + 14, h + 14, p.halo, 6);

  const tipo = tipoQuadroEfetivo(e);
  ctx.save();

  caminhoRetangulo(ctx, x0, y0, w, h, 4);
  ctx.fillStyle = cores.fundo;
  ctx.fill();
  ctx.strokeStyle = cores.principal;
  ctx.lineWidth = estado.selecionado ? 2.6 : 2;
  ctx.stroke();

  const alturaFaixa = h * 0.28;
  if (alturaFaixa > 1) {
    ctx.save();
    caminhoRetangulo(ctx, x0, y0, w, h, 4);
    ctx.clip();
    ctx.fillStyle = cores.halo;
    ctx.fillRect(x0, y0, w, alturaFaixa);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(x0, y0 + alturaFaixa);
  ctx.lineTo(x1, y0 + alturaFaixa);
  ctx.strokeStyle = cores.principal;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const margem = Math.max(3, Math.min(6, w * 0.08));
  const xd = x0 + margem;
  const yd = y0 + alturaFaixa + margem * 0.5;
  const wd = w - margem * 2;
  const hd = h - alturaFaixa - margem * 1.5;

  if (wd > 2 && hd > 2) {
    caminhoRetangulo(ctx, xd, yd, wd, hd, 3);
    ctx.strokeStyle = cores.borda;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  if (wd > 6 && hd > 6) {
    if (tipo === "eletrico") {
      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const tx = xd + wd * (0.22 + i * 0.28);
        ctx.moveTo(tx, yd + hd * 0.25);
        ctx.lineTo(tx, yd + hd * 0.7);
      }
      ctx.stroke();
    } else if (tipo === "barrilete") {
      const yMan = yd + hd * 0.5;
      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(xd + wd * 0.12, yMan);
      ctx.lineTo(xd + wd * 0.88, yMan);
      ctx.stroke();
      const rNos = Math.max(2, Math.min(wd, hd) * 0.09);
      for (let i = 0; i < 3; i++) {
        const px = xd + wd * (0.25 + i * 0.25);
        ctx.beginPath();
        ctx.arc(px, yMan, rNos, 0, Math.PI * 2);
        ctx.fillStyle = cores.principal;
        ctx.fill();
        ctx.strokeStyle = cores.borda;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    } else {
      const rGlp = Math.max(2.5, Math.min(wd, hd) * 0.22);
      const fracoes = [0.32, 0.68];
      for (const frac of fracoes) {
        const cx = xd + wd * frac;
        const cy = yd + hd * 0.55;
        ctx.beginPath();
        ctx.arc(cx, cy, rGlp, 0, Math.PI * 2);
        ctx.fillStyle = cores.fundo;
        ctx.fill();
        ctx.strokeStyle = cores.principal;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy - rGlp * 1.15);
        ctx.lineTo(cx, cy - rGlp * 0.2);
        ctx.strokeStyle = cores.principal;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    const hx = xd + wd - Math.max(3, wd * 0.1);
    const hy = yd + hd * 0.5;
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(1.5, Math.min(wd, hd) * 0.045), 0, Math.PI * 2);
    ctx.fillStyle = cores.principal;
    ctx.fill();
  }

  ctx.restore();

  ctx.save();
  ctx.translate(c.x, y1 + 17);
  desenharRotulo(ctx, etiquetaQuadroMep(e), 0, 0, estado, "centro", cores.borda);
  ctx.restore();
}

function desenharSimboloPonto(
  ctx: CanvasRenderingContext2D,
  tipo: TipoPontoMep,
  r: number,
  cores: CoresSistemaMep,
): void {
  switch (tipo) {
    case "tomada": {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = cores.fundo;
      ctx.fill();
      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.15, -r * 0.38);
      ctx.lineTo(-r * 0.78, -r * 0.38);
      ctx.moveTo(-r * 0.15, r * 0.38);
      ctx.lineTo(-r * 0.78, r * 0.38);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(-r * 0.35, 0, Math.max(1.4, r * 0.16), 0, Math.PI * 2);
      ctx.fillStyle = cores.principal;
      ctx.fill();
      break;
    }
    case "luminaria": {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = cores.fundo;
      ctx.fill();
      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 2;
      ctx.stroke();

      const d = r * 0.68;
      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-d, -d);
      ctx.lineTo(d, d);
      ctx.moveTo(d, -d);
      ctx.lineTo(-d, d);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.5, r * 0.2), 0, Math.PI * 2);
      ctx.fillStyle = cores.principal;
      ctx.fill();
      break;
    }
    case "ponto_hidraulico": {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = cores.fundo;
      ctx.fill();
      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.8, r * 0.34), 0, Math.PI * 2);
      ctx.fillStyle = cores.principal;
      ctx.fill();
      break;
    }
    case "hidrante": {
      const lado = r * 1.55;
      caminhoRetangulo(ctx, -lado / 2, -lado / 2, lado, lado, 3);
      ctx.fillStyle = cores.fundo;
      ctx.fill();
      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = cores.principal;
      ctx.font = `700 ${Math.max(7, Math.round(r * 0.95))}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("H", 0, 0.5);
      break;
    }
    case "sprinkler": {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = cores.fundo;
      ctx.fill();
      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.strokeStyle = cores.principal;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
        ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.6, r * 0.24), 0, Math.PI * 2);
      ctx.fillStyle = cores.principal;
      ctx.fill();
      break;
    }
  }
}

function desenharPonto(ctx: CanvasRenderingContext2D, e: PontoMep2D, estado: EstadoRender2D): void {
  const p = paletaEstado(estado);
  const cores = coresSistemaMep(e.sistema, estado.tema);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const r = clamp(raioMundo(e) * estado.zoom, 8, 18);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;
  const rot = (numero(e.rotacao, 0) * Math.PI) / 180;

  if (ativo) desenharHaloCirculo(ctx, c.x, c.y, r * 1.45 + 4, p.halo);

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  desenharSimboloPonto(ctx, tipoPontoEfetivo(e), r, cores);
  ctx.restore();

  const rotulo = etiquetaPontoMep(e);
  if (rotulo) {
    ctx.save();
    ctx.translate(c.x, c.y + r * 1.25 + 14);
    desenharRotulo(ctx, rotulo, 0, 0, estado, "centro", cores.borda);
    ctx.restore();
  }
}

function desenharMep(ctx: CanvasRenderingContext2D, entidade: EntidadeMep2D, estado: EstadoRender2D): void {
  switch (entidade.tipo) {
    case "prumada":
      desenharPrumada(ctx, entidade, estado);
      break;
    case "conduto":
      desenharConduto(ctx, entidade, estado);
      break;
    case "quadro":
      desenharQuadro(ctx, entidade, estado);
      break;
    case "ponto":
      desenharPonto(ctx, entidade, estado);
      break;
  }
}

function desenharPreviewMep(
  ctx: CanvasRenderingContext2D,
  origem: Ponto2D,
  destino: Ponto2D,
  estado: EstadoRender2D,
): void {
  const a = paraTela(estado.vista, origem);
  const b = paraTela(estado.vista, destino);
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return;
  const destaque = estado.tema === "escuro" ? "#c4b5fd" : "#2563eb";
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const comp = Math.hypot(dx, dy);

  ctx.save();
  ctx.strokeStyle = destaque;
  ctx.fillStyle = destaque;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 4]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(a.x, a.y, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
  ctx.strokeStyle = destaque;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (comp > 12) {
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(b.x, b.y);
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

export const rendererMep2D: Renderer2D<EntidadeMep2D> = {
  id: (entidade) => entidade.id,
  bbox: bboxDaEntidade,
  pontosSnap: pontosSnapDaEntidade,
  segmentos: segmentosDaEntidade,
  desenhar: desenharMep,
  desenharPreview: desenharPreviewMep,
};

export const centroEntidadeMep2D = centroDe;

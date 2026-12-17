/**
 * Renderer 2D estrutural de concreto armado: pilares com seção real
 * (retangular ou circular), rotação e hachura de concreto; vigas com as duas
 * faces reais proporcionais à largura, eixo tracejado e rótulo de seção;
 * lajes com preenchimento translúcido, direção de armadura e espessura;
 * sapatas escalonadas/chanfradas; e eixos de referência com bolha numerada
 * nas extremidades. Rótulos sempre legíveis em qualquer zoom.
 */
import type { BBox2D, EstadoRender2D, Ponto2D, Renderer2D } from "./tipos";
import { bboxDePontos, paraTela } from "./tipos";

function numero(valor: number | undefined, padrao: number): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : padrao;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function fmtCm(v: number | undefined, padrao: number): string {
  const n = numero(v, padrao);
  const arredondado = Math.round(n * 10) / 10;
  return Number.isInteger(arredondado) ? String(arredondado) : arredondado.toFixed(1).replace(".", ",");
}

function rotacaoRad(graus: number | undefined): number {
  return (numero(graus, 0) * Math.PI) / 180;
}

const CM = 0.01;

const LARGURA_PILAR_CM = 20;
const PROFUNDIDADE_PILAR_CM = 40;
const DIAMETRO_PILAR_CM = 60;
const LARGURA_VIGA_CM = 15;
const ALTURA_VIGA_CM = 45;
const ESPESSURA_LAJE_CM = 12;
const LADO_SAPATA_CM = 120;
const RAIO_BOLHA_PX = 10;

export interface BaseEntidadeEstrutural2D {
  id: string;
  nome?: string;
  /** Rotação em graus no plano (anti-horária) para elementos pontuais. */
  rotacao?: number;
}

export interface PilarEstrutural2D extends BaseEntidadeEstrutural2D {
  tipo: "pilar";
  x: number;
  y: number;
  /** Seção na direção local x (cm). Padrão 20. */
  larguraCm?: number;
  /** Seção na direção local y (cm). Padrão 40. */
  profundidadeCm?: number;
  forma?: "retangular" | "circular";
  /** Diâmetro da seção circular (cm). Padrão 60. */
  diametroCm?: number;
}

export interface VigaEstrutural2D extends BaseEntidadeEstrutural2D {
  tipo: "viga";
  de: Ponto2D;
  para: Ponto2D;
  /** Largura da alma (cm). Padrão 15. */
  larguraCm?: number;
  /** Altura da seção (cm). Padrão 45. */
  alturaCm?: number;
}

export interface LajeEstrutural2D extends BaseEntidadeEstrutural2D {
  tipo: "laje";
  /** Centro opcional, usado quando o polígono está vazio. */
  x?: number;
  y?: number;
  poligono?: Ponto2D[];
  /** Espessura da laje (cm). Padrão 12. */
  espessuraCm?: number;
  /** Direção da armadura principal no plano. Padrão "x". */
  direcaoArmadura?: "x" | "y" | "duas";
}

export interface SapataEstrutural2D extends BaseEntidadeEstrutural2D {
  tipo: "sapata";
  x: number;
  y: number;
  /** Dimensão na direção local x (cm). Padrão 120. */
  larguraCm?: number;
  /** Dimensão na direção local y (cm). Padrão 120. */
  comprimentoCm?: number;
}

export interface EixoEstrutural2D extends BaseEntidadeEstrutural2D {
  tipo: "eixo";
  de: Ponto2D;
  para: Ponto2D;
  /** Rótulo da bolha de eixo: "A", "1", "E-2"… */
  rotulo?: string;
}

export type EntidadeEstrutural2D =
  | PilarEstrutural2D
  | VigaEstrutural2D
  | LajeEstrutural2D
  | SapataEstrutural2D
  | EixoEstrutural2D;

export type TipoEntidadeEstrutural2D = EntidadeEstrutural2D["tipo"];

interface Paleta {
  contorno: string;
  contornoSuave: string;
  preenchimento: string;
  hachura: string;
  destaque: string;
  halo: string;
  texto: string;
  fundoTexto: string;
  bordaTexto: string;
  vigaFace: string;
  vigaBorda: string;
  lajeFundo: string;
  lajeBorda: string;
  sapataFundo: string;
  sapataBorda: string;
  eixo: string;
  eixoFundo: string;
}

function paleta(estado: EstadoRender2D): Paleta {
  const escuro = estado.tema === "escuro";
  const ativo = estado.selecionado || estado.hover || estado.arrastando;
  const destaque = estado.selecionado
    ? escuro
      ? "#c4b5fd"
      : "#2563eb"
    : estado.hover || estado.arrastando
      ? escuro
        ? "#93c5fd"
        : "#1d4ed8"
      : escuro
        ? "#e2e8f0"
        : "#1e293b";
  return {
    contorno: destaque,
    contornoSuave: ativo ? destaque : escuro ? "#94a3b8" : "#475569",
    preenchimento: escuro ? "#1e293b" : "#e2e8f0",
    hachura: escuro ? "rgba(148,163,184,0.5)" : "rgba(71,85,105,0.45)",
    destaque,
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
    vigaFace: escuro ? "rgba(100,116,139,0.35)" : "rgba(148,163,184,0.32)",
    vigaBorda: escuro ? "#cbd5e1" : "#334155",
    lajeFundo: escuro ? "rgba(148,163,184,0.16)" : "rgba(148,163,184,0.2)",
    lajeBorda: escuro ? "#94a3b8" : "#475569",
    sapataFundo: escuro ? "#111827" : "#f1f5f9",
    sapataBorda: escuro ? "#94a3b8" : "#475569",
    eixo: escuro ? "#cbd5e1" : "#334155",
    eixoFundo: escuro ? "#0f172a" : "#ffffff",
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

const FONTE_ROTULO = "600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/** Rótulo com fundo (pílula) — sempre em px constantes, legível em qualquer zoom. */
function desenharRotulo(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  estado: EstadoRender2D,
  alinhamento: "centro" | "esquerda" = "centro",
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
  ctx.strokeStyle = p.bordaTexto;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = p.texto;
  ctx.fillText(texto, x0 + padX, y + 0.5);
  ctx.restore();
}

function cantosRetangulo(
  cx: number,
  cy: number,
  largura: number,
  profundidade: number,
  rotacao: number,
): Ponto2D[] {
  const hx = largura / 2;
  const hy = profundidade / 2;
  const cos = Math.cos(rotacao);
  const sen = Math.sin(rotacao);
  const locais: Array<[number, number]> = [
    [-hx, -hy],
    [hx, -hy],
    [hx, hy],
    [-hx, hy],
  ];
  return locais.map(([lx, ly]) => ({
    x: cx + lx * cos - ly * sen,
    y: cy + lx * sen + ly * cos,
  }));
}

function pontosCardinais(x: number, y: number, r: number): Ponto2D[] {
  return [
    { x: x + r, y },
    { x: x - r, y },
    { x, y: y + r },
    { x, y: y - r },
  ];
}

interface DimensoesPilar {
  forma: "retangular" | "circular";
  largura: number;
  profundidade: number;
  raio: number;
}

function dimensoesPilar(e: PilarEstrutural2D): DimensoesPilar {
  const forma = e.forma === "circular" ? "circular" : "retangular";
  const largura = clamp(numero(e.larguraCm, LARGURA_PILAR_CM), 1, 1e5) * CM;
  const profundidade = clamp(numero(e.profundidadeCm, PROFUNDIDADE_PILAR_CM), 1, 1e5) * CM;
  const raio = (clamp(numero(e.diametroCm, DIAMETRO_PILAR_CM), 1, 1e5) * CM) / 2;
  return { forma, largura, profundidade, raio };
}

function pontosPoligonoLaje(e: LajeEstrutural2D): Ponto2D[] {
  if (!Array.isArray(e.poligono)) return [];
  return e.poligono.filter((p) => p != null && Number.isFinite(p.x) && Number.isFinite(p.y));
}

function centroDe(e: EntidadeEstrutural2D): Ponto2D {
  switch (e.tipo) {
    case "viga":
    case "eixo":
      return {
        x: e.de.x + (e.para.x - e.de.x) / 2,
        y: e.de.y + (e.para.y - e.de.y) / 2,
      };
    case "laje": {
      const pol = pontosPoligonoLaje(e);
      if (pol.length > 0) {
        let sx = 0;
        let sy = 0;
        for (const p of pol) {
          sx += p.x;
          sy += p.y;
        }
        return { x: sx / pol.length, y: sy / pol.length };
      }
      return { x: numero(e.x, 0), y: numero(e.y, 0) };
    }
    default:
      return { x: numero(e.x, 0), y: numero(e.y, 0) };
  }
}

function bboxDaEntidade(e: EntidadeEstrutural2D): BBox2D {
  switch (e.tipo) {
    case "viga": {
      const margem = Math.max(0.05, (numero(e.larguraCm, LARGURA_VIGA_CM) * CM) / 2);
      return {
        minX: Math.min(e.de.x, e.para.x) - margem,
        minY: Math.min(e.de.y, e.para.y) - margem,
        maxX: Math.max(e.de.x, e.para.x) + margem,
        maxY: Math.max(e.de.y, e.para.y) + margem,
      };
    }
    case "eixo": {
      const margem = 0.15;
      return {
        minX: Math.min(e.de.x, e.para.x) - margem,
        minY: Math.min(e.de.y, e.para.y) - margem,
        maxX: Math.max(e.de.x, e.para.x) + margem,
        maxY: Math.max(e.de.y, e.para.y) + margem,
      };
    }
    case "laje": {
      const pol = pontosPoligonoLaje(e);
      if (pol.length > 0) return bboxDePontos(pol);
      const x = numero(e.x, 0);
      const y = numero(e.y, 0);
      const r = 2;
      return { minX: x - r, minY: y - r, maxX: x + r, maxY: y + r };
    }
    case "pilar": {
      const d = dimensoesPilar(e);
      const x = numero(e.x, 0);
      const y = numero(e.y, 0);
      if (d.forma === "circular") {
        return { minX: x - d.raio, minY: y - d.raio, maxX: x + d.raio, maxY: y + d.raio };
      }
      return bboxDePontos(cantosRetangulo(x, y, d.largura, d.profundidade, rotacaoRad(e.rotacao)));
    }
    case "sapata": {
      const largura = clamp(numero(e.larguraCm, LADO_SAPATA_CM), 1, 1e6) * CM;
      const comprimento = clamp(numero(e.comprimentoCm, LADO_SAPATA_CM), 1, 1e6) * CM;
      return bboxDePontos(
        cantosRetangulo(numero(e.x, 0), numero(e.y, 0), largura, comprimento, rotacaoRad(e.rotacao)),
      );
    }
  }
}

function pontosSnapDaEntidade(e: EntidadeEstrutural2D): Array<{ ponto: Ponto2D; tipo: "no" | "meio" }> {
  switch (e.tipo) {
    case "viga":
    case "eixo":
      return [
        { ponto: e.de, tipo: "no" },
        { ponto: e.para, tipo: "no" },
        { ponto: centroDe(e), tipo: "meio" },
      ];
    case "laje": {
      const centro = { ponto: centroDe(e), tipo: "no" as const };
      const pol = pontosPoligonoLaje(e);
      if (pol.length === 0) {
        const r = 2;
        return [centro, ...pontosCardinais(numero(e.x, 0), numero(e.y, 0), r).map((p) => ({ ponto: p, tipo: "no" as const }))];
      }
      const vertices = pol.map((p) => ({ ponto: p, tipo: "no" as const }));
      const meios: Array<{ ponto: Ponto2D; tipo: "meio" }> = [];
      for (let i = 0; i < pol.length; i++) {
        const a = pol[i];
        const b = pol[(i + 1) % pol.length];
        meios.push({ ponto: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, tipo: "meio" });
      }
      return [centro, ...vertices, ...meios];
    }
    case "pilar": {
      const d = dimensoesPilar(e);
      const x = numero(e.x, 0);
      const y = numero(e.y, 0);
      const cantos =
        d.forma === "circular"
          ? pontosCardinais(x, y, d.raio)
          : cantosRetangulo(x, y, d.largura, d.profundidade, rotacaoRad(e.rotacao));
      return [{ ponto: { x, y }, tipo: "no" }, ...cantos.map((p) => ({ ponto: p, tipo: "no" as const }))];
    }
    case "sapata": {
      const largura = clamp(numero(e.larguraCm, LADO_SAPATA_CM), 1, 1e6) * CM;
      const comprimento = clamp(numero(e.comprimentoCm, LADO_SAPATA_CM), 1, 1e6) * CM;
      const x = numero(e.x, 0);
      const y = numero(e.y, 0);
      const cantos = cantosRetangulo(x, y, largura, comprimento, rotacaoRad(e.rotacao));
      return [{ ponto: { x, y }, tipo: "no" }, ...cantos.map((p) => ({ ponto: p, tipo: "no" as const }))];
    }
  }
}

function segmentosDaEntidade(e: EntidadeEstrutural2D): Array<[Ponto2D, Ponto2D]> {
  switch (e.tipo) {
    case "viga":
    case "eixo":
      return [[e.de, e.para]];
    case "laje": {
      const pol = pontosPoligonoLaje(e);
      if (pol.length < 2) return [];
      const segs: Array<[Ponto2D, Ponto2D]> = [];
      for (let i = 0; i < pol.length - 1; i++) segs.push([pol[i], pol[i + 1]]);
      if (pol.length >= 3) segs.push([pol[pol.length - 1], pol[0]]);
      return segs;
    }
    case "pilar": {
      const d = dimensoesPilar(e);
      if (d.forma === "circular") return [];
      const cantos = cantosRetangulo(
        numero(e.x, 0),
        numero(e.y, 0),
        d.largura,
        d.profundidade,
        rotacaoRad(e.rotacao),
      );
      return [
        [cantos[0], cantos[1]],
        [cantos[1], cantos[2]],
        [cantos[2], cantos[3]],
        [cantos[3], cantos[0]],
      ];
    }
    case "sapata": {
      const largura = clamp(numero(e.larguraCm, LADO_SAPATA_CM), 1, 1e6) * CM;
      const comprimento = clamp(numero(e.comprimentoCm, LADO_SAPATA_CM), 1, 1e6) * CM;
      const cantos = cantosRetangulo(
        numero(e.x, 0),
        numero(e.y, 0),
        largura,
        comprimento,
        rotacaoRad(e.rotacao),
      );
      return [
        [cantos[0], cantos[1]],
        [cantos[1], cantos[2]],
        [cantos[2], cantos[3]],
        [cantos[3], cantos[0]],
      ];
    }
  }
}

function rotuloPilar(e: PilarEstrutural2D): string {
  const d = dimensoesPilar(e);
  const nome = e.nome ?? e.id;
  if (d.forma === "circular") return `${nome} (Ø${fmtCm(e.diametroCm, DIAMETRO_PILAR_CM)})`;
  return `${nome} (${fmtCm(e.larguraCm, LARGURA_PILAR_CM)}×${fmtCm(e.profundidadeCm, PROFUNDIDADE_PILAR_CM)})`;
}

function rotuloViga(e: VigaEstrutural2D): string {
  return `${e.nome ?? e.id} (${fmtCm(e.larguraCm, LARGURA_VIGA_CM)}×${fmtCm(e.alturaCm, ALTURA_VIGA_CM)})`;
}

function rotuloSapata(e: SapataEstrutural2D): string {
  return `${e.nome ?? e.id} (${fmtCm(e.larguraCm, LADO_SAPATA_CM)}×${fmtCm(e.comprimentoCm, LADO_SAPATA_CM)})`;
}

function rotuloLaje(e: LajeEstrutural2D): string {
  return `${e.nome ?? e.id} (h=${fmtCm(e.espessuraCm, ESPESSURA_LAJE_CM)}cm)`;
}

/** Hachura diagonal de concreto em um retângulo centrado na origem. */
function hachuraRetangular(
  ctx: CanvasRenderingContext2D,
  meiaLargura: number,
  meiaAltura: number,
  cor: string,
): void {
  const diagonal = meiaLargura + meiaAltura;
  const passo = clamp(Math.max(5, diagonal * 0.18), 5, 9);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-meiaLargura, -meiaAltura, meiaLargura * 2, meiaAltura * 2);
  ctx.clip();
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1;
  for (let d = -diagonal; d <= diagonal; d += passo) {
    ctx.beginPath();
    ctx.moveTo(d, -meiaAltura);
    ctx.lineTo(d + meiaAltura * 2, meiaAltura);
    ctx.stroke();
  }
  ctx.restore();
}

/** Hachura diagonal de concreto em um círculo centrado na origem. */
function hachuraCircular(ctx: CanvasRenderingContext2D, raio: number, cor: string): void {
  const passo = clamp(Math.max(5, raio * 0.26), 5, 9);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, raio, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1;
  for (let d = -raio * 2; d <= raio * 2; d += passo) {
    ctx.beginPath();
    ctx.moveTo(d, -raio);
    ctx.lineTo(d + raio * 2, raio);
    ctx.stroke();
  }
  ctx.restore();
}

function desenharPilar(ctx: CanvasRenderingContext2D, e: PilarEstrutural2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const d = dimensoesPilar(e);
  const c = paraTela(estado.vista, { x: numero(e.x, 0), y: numero(e.y, 0) });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;

  const ativo = estado.selecionado || estado.hover || estado.arrastando;
  const maiorLado = d.forma === "circular" ? d.raio * 2 : Math.max(d.largura, d.profundidade);
  const raioHalo = clamp(maiorLado * estado.zoom * 0.5, 5, 120) + 8;
  if (ativo) desenharHaloCirculo(ctx, c.x, c.y, raioHalo, p.halo);

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(-rotacaoRad(e.rotacao));

  if (d.forma === "circular") {
    const r = Math.max(3, d.raio * estado.zoom);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = p.preenchimento;
    ctx.fill();
    hachuraCircular(ctx, r, p.hachura);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = p.contorno;
    ctx.lineWidth = estado.selecionado ? 2.6 : 2;
    ctx.stroke();

    ctx.strokeStyle = p.contornoSuave;
    ctx.lineWidth = 1;
    for (let i = 0; i < 2; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -r, Math.sin(a) * -r);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
  } else {
    const lx = Math.max(4, d.largura * estado.zoom);
    const ly = Math.max(4, d.profundidade * estado.zoom);
    const raio = Math.min(2, lx / 4, ly / 4);
    caminhoRetangulo(ctx, -lx / 2, -ly / 2, lx, ly, raio);
    ctx.fillStyle = p.preenchimento;
    ctx.fill();
    hachuraRetangular(ctx, lx / 2, ly / 2, p.hachura);
    caminhoRetangulo(ctx, -lx / 2, -ly / 2, lx, ly, raio);
    ctx.strokeStyle = p.contorno;
    ctx.lineWidth = estado.selecionado ? 2.6 : 2;
    ctx.stroke();

    // Eixos locais da seção.
    ctx.strokeStyle = p.contornoSuave;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(-lx / 2 - 4, 0);
    ctx.lineTo(lx / 2 + 4, 0);
    ctx.moveTo(0, -ly / 2 - 4);
    ctx.lineTo(0, ly / 2 + 4);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();

  ctx.save();
  ctx.translate(c.x, c.y + raioHalo + 6);
  desenharRotulo(ctx, rotuloPilar(e), 0, 0, estado, "centro");
  ctx.restore();
}

function desenharViga(ctx: CanvasRenderingContext2D, e: VigaEstrutural2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const a = paraTela(estado.vista, e.de);
  const b = paraTela(estado.vista, e.para);
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const comp = Math.hypot(dx, dy);
  const larguraPx = clamp((numero(e.larguraCm, LARGURA_VIGA_CM) * CM) * estado.zoom, 2.5, 40);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  if (comp < 1e-6) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.fillStyle = p.vigaFace;
    ctx.strokeStyle = p.vigaBorda;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.5, larguraPx / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  const ux = dx / comp;
  const uy = dy / comp;
  const nx = -uy;
  const ny = ux;
  const meia = larguraPx / 2;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const ax1 = a.x + nx * meia;
  const ay1 = a.y + ny * meia;
  const ax2 = a.x - nx * meia;
  const ay2 = a.y - ny * meia;
  const bx1 = b.x + nx * meia;
  const by1 = b.y + ny * meia;
  const bx2 = b.x - nx * meia;
  const by2 = b.y - ny * meia;

  if (ativo) {
    ctx.strokeStyle = p.halo;
    ctx.lineWidth = larguraPx + 10;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(ax1, ay1);
  ctx.lineTo(bx1, by1);
  ctx.lineTo(bx2, by2);
  ctx.lineTo(ax2, ay2);
  ctx.closePath();
  ctx.fillStyle = p.vigaFace;
  ctx.fill();
  ctx.strokeStyle = p.vigaBorda;
  ctx.lineWidth = estado.selecionado ? 2 : 1.5;
  ctx.stroke();

  // Linha de eixo tracejada.
  ctx.setLineDash([7, 4]);
  ctx.strokeStyle = p.contornoSuave;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);

  const rotulo = rotuloViga(e);
  if (rotulo) {
    let anguloTexto = Math.atan2(dy, dx);
    if (anguloTexto > Math.PI / 2 || anguloTexto < -Math.PI / 2) anguloTexto += Math.PI;
    const offset = meia + 14;
    const midX = (a.x + b.x) / 2 + nx * offset;
    const midY = (a.y + b.y) / 2 + ny * offset;
    if (comp >= 24) {
      ctx.save();
      ctx.translate(midX, midY);
      ctx.rotate(anguloTexto);
      desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2 - offset - 4);
      desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
      ctx.restore();
    }
  }

  ctx.restore();
}

function pontaFlecha(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angulo: number,
  tamanho: number,
  cor: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angulo);
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-tamanho, -tamanho * 0.55);
  ctx.lineTo(-tamanho, tamanho * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function setaDupla(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angulo: number,
  comprimento: number,
  cor: string,
): void {
  const hx = Math.cos(angulo) * comprimento * 0.5;
  const hy = Math.sin(angulo) * comprimento * 0.5;
  ctx.save();
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - hx, cy - hy);
  ctx.lineTo(cx + hx, cy + hy);
  ctx.stroke();
  pontaFlecha(ctx, cx + hx, cy + hy, angulo, 8, cor);
  pontaFlecha(ctx, cx - hx, cy - hy, angulo + Math.PI, 8, cor);
  ctx.restore();
}

function desenharLaje(ctx: CanvasRenderingContext2D, e: LajeEstrutural2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const pol = pontosPoligonoLaje(e);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  if (pol.length > 0) {
    const tela = pol.map((ponto) => paraTela(estado.vista, ponto));
    if (tela.some((ponto) => !Number.isFinite(ponto.x) || !Number.isFinite(ponto.y))) return;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tela[0].x, tela[0].y);
    for (let i = 1; i < tela.length; i++) ctx.lineTo(tela[i].x, tela[i].y);
    if (tela.length >= 3) ctx.closePath();

    if (tela.length >= 3) {
      ctx.fillStyle = p.lajeFundo;
      ctx.fill();
    }

    if (ativo) {
      ctx.strokeStyle = p.halo;
      ctx.lineWidth = 7;
      ctx.stroke();
    }
    ctx.strokeStyle = estado.selecionado ? p.contorno : p.lajeBorda;
    ctx.lineWidth = estado.selecionado ? 2.4 : 1.8;
    ctx.stroke();
    ctx.restore();
  } else {
    const x = numero(e.x, 0);
    const y = numero(e.y, 0);
    const c = paraTela(estado.vista, { x, y });
    if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
    const lado = Math.max(24, 4 * estado.zoom);
    if (ativo) desenharHaloCirculo(ctx, c.x, c.y, lado, p.halo);
    ctx.save();
    caminhoRetangulo(ctx, c.x - lado / 2, c.y - lado / 2, lado, lado, 3);
    ctx.fillStyle = p.lajeFundo;
    ctx.fill();
    ctx.strokeStyle = p.lajeBorda;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.restore();
  }

  const centro = paraTela(estado.vista, centroDe(e));
  if (!Number.isFinite(centro.x) || !Number.isFinite(centro.y)) return;

  // Símbolo de direção da armadura principal.
  const b = bboxDaEntidade(e);
  const larguraPx = Math.max(20, (b.maxX - b.minX) * estado.zoom);
  const alturaPx = Math.max(20, (b.maxY - b.minY) * estado.zoom);
  const comprimentoFlecha = clamp(Math.min(larguraPx, alturaPx) * 0.55, 22, 80);
  const direcao = e.direcaoArmadura ?? "x";

  ctx.save();
  ctx.translate(centro.x, centro.y);
  if (direcao === "x" || direcao === "duas") {
    setaDupla(ctx, 0, -6, 0, comprimentoFlecha, p.destaque);
  }
  if (direcao === "y" || direcao === "duas") {
    setaDupla(ctx, 0, -6, -Math.PI / 2, comprimentoFlecha, p.destaque);
  }
  ctx.restore();

  ctx.save();
  ctx.translate(centro.x, centro.y + 16);
  desenharRotulo(ctx, rotuloLaje(e), 0, 0, estado, "centro");
  ctx.restore();
}

function desenharSapata(ctx: CanvasRenderingContext2D, e: SapataEstrutural2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const c = paraTela(estado.vista, { x: numero(e.x, 0), y: numero(e.y, 0) });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;

  const largura = clamp(numero(e.larguraCm, LADO_SAPATA_CM), 1, 1e6) * CM;
  const comprimento = clamp(numero(e.comprimentoCm, LADO_SAPATA_CM), 1, 1e6) * CM;
  const lx = Math.max(12, largura * estado.zoom);
  const ly = Math.max(12, comprimento * estado.zoom);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  if (ativo) desenharHaloCirculo(ctx, c.x, c.y, Math.hypot(lx, ly) / 2 + 8, p.halo);

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(-rotacaoRad(e.rotacao));

  // Bloco inferior (base da sapata).
  caminhoRetangulo(ctx, -lx / 2, -ly / 2, lx, ly, 1);
  ctx.fillStyle = p.sapataFundo;
  ctx.fill();
  ctx.strokeStyle = p.sapataBorda;
  ctx.lineWidth = estado.selecionado ? 2.6 : 2;
  ctx.stroke();

  // Degrau superior escalonado.
  const k = 0.68;
  const lx2 = lx * k;
  const ly2 = ly * k;
  caminhoRetangulo(ctx, -lx2 / 2, -ly2 / 2, lx2, ly2, 1);
  ctx.fillStyle = p.sapataFundo;
  ctx.fill();
  ctx.strokeStyle = p.contornoSuave;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Chanfros ligando os cantos do bloco inferior ao degrau superior.
  ctx.strokeStyle = p.contornoSuave;
  ctx.lineWidth = 1;
  const cantosExternos: Array<[number, number]> = [
    [-lx / 2, -ly / 2],
    [lx / 2, -ly / 2],
    [lx / 2, ly / 2],
    [-lx / 2, ly / 2],
  ];
  const cantosInternos: Array<[number, number]> = [
    [-lx2 / 2, -ly2 / 2],
    [lx2 / 2, -ly2 / 2],
    [lx2 / 2, ly2 / 2],
    [-lx2 / 2, ly2 / 2],
  ];
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(cantosExternos[i][0], cantosExternos[i][1]);
    ctx.lineTo(cantosInternos[i][0], cantosInternos[i][1]);
    ctx.stroke();
  }

  // Marca de centro (arranque do pilar).
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.5, Math.min(lx2, ly2) * 0.04), 0, Math.PI * 2);
  ctx.fillStyle = p.destaque;
  ctx.fill();

  ctx.restore();

  ctx.save();
  ctx.translate(c.x, c.y + Math.hypot(lx, ly) / 2 + 15);
  desenharRotulo(ctx, rotuloSapata(e), 0, 0, estado, "centro");
  ctx.restore();
}

function desenharEixo(ctx: CanvasRenderingContext2D, e: EixoEstrutural2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const a = paraTela(estado.vista, e.de);
  const b = paraTela(estado.vista, e.para);
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return;

  ctx.save();
  ctx.strokeStyle = estado.selecionado ? p.contorno : p.eixo;
  ctx.lineWidth = estado.selecionado ? 2.2 : 1.4;
  ctx.setLineDash([10, 5]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);

  const rotulo = e.rotulo ?? e.nome ?? "A";
  for (const ponto of [a, b]) {
    ctx.beginPath();
    ctx.arc(ponto.x, ponto.y, RAIO_BOLHA_PX, 0, Math.PI * 2);
    ctx.fillStyle = p.eixoFundo;
    ctx.fill();
    ctx.strokeStyle = estado.selecionado ? p.contorno : p.eixo;
    ctx.lineWidth = estado.selecionado ? 2.2 : 1.5;
    ctx.stroke();
    ctx.fillStyle = p.texto;
    ctx.font = "700 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(rotulo, ponto.x, ponto.y + 0.5);
  }
  ctx.restore();
}

function desenharEstrutural(
  ctx: CanvasRenderingContext2D,
  entidade: EntidadeEstrutural2D,
  estado: EstadoRender2D,
): void {
  switch (entidade.tipo) {
    case "pilar":
      desenharPilar(ctx, entidade, estado);
      break;
    case "viga":
      desenharViga(ctx, entidade, estado);
      break;
    case "laje":
      desenharLaje(ctx, entidade, estado);
      break;
    case "sapata":
      desenharSapata(ctx, entidade, estado);
      break;
    case "eixo":
      desenharEixo(ctx, entidade, estado);
      break;
  }
}

function desenharPreviewEstrutural(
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
    pontaFlecha(ctx, b.x, b.y, ang, 11, destaque);
  }
  ctx.restore();
}

export const rendererEstrutural2D: Renderer2D<EntidadeEstrutural2D> = {
  id: (entidade) => entidade.id,
  bbox: bboxDaEntidade,
  pontosSnap: pontosSnapDaEntidade,
  segmentos: segmentosDaEntidade,
  desenhar: desenharEstrutural,
  desenharPreview: desenharPreviewEstrutural,
};

export const centroEntidadeEstrutural2D = centroDe;

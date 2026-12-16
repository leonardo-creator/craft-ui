/**
 * Canvas2DInfinito — motor HTML5 Canvas 2D HiDPI para desenho técnico infinito.
 *
 * - Coordenadas relativas à câmera (subtrai cx/cy antes de multiplicar pela
 *   escala): zero jitter em UTM (500000, 7500000) e zoom 0.001..1000.
 * - Estado transitório local a 60fps (refs + requestAnimationFrame); callbacks
 *   de intenção (onMove/onPlace/onConnect/onSelect/onDelete/onCursor) só são
 *   emitidos na confirmação.
 * - Máquina de estado pura exportada (criarEstadoInteracao2D / reduzirInteracao2D)
 *   com seleção por janela (contido x cruzando), arrasto, colocar/ligar com
 *   Trace & Snap completo, cota dinâmica e cancelamento limpo sem intenções.
 * - Camadas: underlays → pavimentosFantasma → grade adaptativa infinita
 *   → entidades (renderer) → trace/snap/preview/cota/janela.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { EntradaCoordenada, teclaIniciaCoordenada, useVistaAtiva } from "./EntradaCoordenada";
import { useRoda } from "../base/useRoda";
import { formatarPasso, lerCoordenada, type Vec3 } from "./geometria";
import { IndiceEspacial } from "./indiceEspacial";
import {
  bboxDePontos,
  bboxIntersecta,
  paraMundo,
  paraTela,
  type BBox2D,
  type CamadaFantasma,
  type CamadaUnderlay,
  type EstadoRender2D,
  type Ponto2D,
  type Renderer2D,
  type SnapResultado2D,
  type Tema2D,
  type TipoSnap2D,
  type Vista2D,
} from "./renderers2d/tipos";

export const ESCALA_MIN = 0.001;
export const ESCALA_MAX = 1000;

/** Converte mundo → tela usando a vista atual. */
export function mundoParaTela(vista: Vista2D, ponto: Ponto2D): Ponto2D {
  return paraTela(vista, ponto);
}

/** Converte tela (px CSS) → mundo usando a vista atual. */
export function telaParaMundo(vista: Vista2D, px: number, py: number): Ponto2D {
  return paraMundo(vista, px, py);
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function distancia2D(a: Ponto2D, b: Ponto2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function normalizarAngulo(graus: number): number {
  const a = graus % 360;
  return a < 0 ? a + 360 : a;
}

function anguloEntre(origem: Ponto2D, destino: Ponto2D): number {
  return normalizarAngulo((Math.atan2(destino.y - origem.y, destino.x - origem.x) * 180) / Math.PI);
}

export interface Grade2D {
  passo: number;
  passoForte: number;
  linhasX: number[];
  linhasY: number[];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

const MAX_LINHAS_GRADE = 400;
const DIVISOES_GRADE = 10;

function passoBonito(alvo: number): number {
  if (!Number.isFinite(alvo) || alvo <= 0) return 1;
  const exp = Math.floor(Math.log10(alvo));
  const base = Math.pow(10, exp);
  const multiplicadores = [1, 2, 5, 10];
  for (const m of multiplicadores) {
    const candidato = base * m;
    if (candidato >= alvo * (1 - 1e-9)) return candidato;
  }
  return base * 10;
}

function coletarLinhas(lo: number, hi: number, passo: number, maxLinhas: number): number[] {
  const linhas: number[] = [];
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || !(passo > 0)) return linhas;
  const i0 = Math.floor(lo / passo);
  const i1 = Math.ceil(hi / passo);
  if (!Number.isFinite(i0) || !Number.isFinite(i1)) return linhas;
  const total = i1 - i0 + 1;
  if (total <= 0) return linhas;
  if (total > maxLinhas) {
    for (let i = i0; i < i0 + maxLinhas; i++) {
      const valor = i * passo;
      if (Number.isFinite(valor)) linhas.push(valor);
    }
    return linhas;
  }
  for (let i = i0; i <= i1; i++) {
    const valor = i * passo;
    if (Number.isFinite(valor)) linhas.push(valor);
  }
  return linhas;
}

/**
 * Grade adaptativa: passo em 1/2/5 x 10^n, alinhado ao mundo (0,0).
 * Sempre retorna passo finito > 0 e listas de linhas limitadas por `maxLinhas`.
 */
export function calcularGrade2D(
  vista: Vista2D,
  opcoes: { divisoesAlvo?: number; maxLinhas?: number } = {},
): Grade2D {
  const escala = Number.isFinite(vista.escala) && vista.escala > 0 ? clamp(vista.escala, 1e-6, 1e6) : 1;
  const largura = Number.isFinite(vista.largura) && vista.largura > 0 ? vista.largura : 800;
  const altura = Number.isFinite(vista.altura) && vista.altura > 0 ? vista.altura : 600;
  const cx = Number.isFinite(vista.cx) ? vista.cx : 0;
  const cy = Number.isFinite(vista.cy) ? vista.cy : 0;
  const maxLinhas = Math.max(
    2,
    Math.min(
      2000,
      Math.floor(
        Number.isFinite(opcoes.maxLinhas) && (opcoes.maxLinhas as number) > 0
          ? (opcoes.maxLinhas as number)
          : MAX_LINHAS_GRADE,
      ),
    ),
  );
  const divisoes = Math.max(
    2,
    Number.isFinite(opcoes.divisoesAlvo) && (opcoes.divisoesAlvo as number) > 0
      ? (opcoes.divisoesAlvo as number)
      : DIVISOES_GRADE,
  );

  const xMin = cx - largura / (2 * escala);
  const xMax = cx + largura / (2 * escala);
  const yMin = cy - altura / (2 * escala);
  const yMax = cy + altura / (2 * escala);

  const mundoVisivel = Math.max(largura, altura) / escala;
  let passo = passoBonito(mundoVisivel / divisoes);
  if (!Number.isFinite(passo) || passo <= 0) passo = 1;

  let linhasX: number[] = [];
  let linhasY: number[] = [];
  for (let tentativa = 0; tentativa < 24; tentativa++) {
    if (!Number.isFinite(passo) || passo <= 0) {
      passo = 1;
    }
    const countX = Math.floor(xMax / passo) - Math.floor(xMin / passo) + 1;
    const countY = Math.floor(yMax / passo) - Math.floor(yMin / passo) + 1;
    if (countX <= maxLinhas && countY <= maxLinhas) {
      linhasX = coletarLinhas(xMin, xMax, passo, maxLinhas);
      linhasY = coletarLinhas(yMin, yMax, passo, maxLinhas);
      break;
    }
    passo = passoBonito(passo * 10);
  }
  if (linhasX.length === 0) linhasX = coletarLinhas(xMin, xMax, passo, maxLinhas);
  if (linhasY.length === 0) linhasY = coletarLinhas(yMin, yMax, passo, maxLinhas);

  let passoForte = passo * 10;
  if (!Number.isFinite(passoForte) || passoForte <= passo) passoForte = passo;
  return { passo, passoForte, linhasX, linhasY, xMin, xMax, yMin, yMax };
}

function bboxSegmento(a: Ponto2D, b: Ponto2D): BBox2D {
  return {
    minX: Math.min(a.x, b.x),
    minY: Math.min(a.y, b.y),
    maxX: Math.max(a.x, b.x),
    maxY: Math.max(a.y, b.y),
  };
}

function projetarEmSegmento(p: Ponto2D, a: Ponto2D, b: Ponto2D): Ponto2D {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const l2 = vx * vx + vy * vy;
  if (l2 <= 1e-24) return { x: a.x, y: a.y };
  let t = ((p.x - a.x) * vx + (p.y - a.y) * vy) / l2;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  return { x: a.x + t * vx, y: a.y + t * vy };
}

function intersecaoSegmentos(a1: Ponto2D, b1: Ponto2D, a2: Ponto2D, b2: Ponto2D): Ponto2D | null {
  const rx = b1.x - a1.x;
  const ry = b1.y - a1.y;
  const sx = b2.x - a2.x;
  const sy = b2.y - a2.y;
  const denom = rx * sy - ry * sx;
  if (Math.abs(denom) < 1e-12) return null;
  const qpx = a2.x - a1.x;
  const qpy = a2.y - a1.y;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * ry - qpy * rx) / denom;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
  return { x: a1.x + t * rx, y: a1.y + t * ry };
}

export type Ferramenta2D = "selecionar" | "mover" | "colocar" | "ligar";
export type TipoJanelaSelecao = "contido" | "cruzando";
export type FaseInteracao2D = "ocioso" | "pressionado" | "janela" | "arrastando" | "colocando" | "ligando";

export interface ContextoInteracao2D<T> {
  renderer: Renderer2D<T>;
  entidades: T[];
  indice: IndiceEspacial<T>;
  /** Tolerância de captura em unidades de mundo (ex.: 10 px / escala). */
  tolerancia: number;
  /** Passo da grade para o snap "grade"; desligado quando 0/undefined. */
  passoGrade?: number;
  /** Guias de trace ativas (padrão true). */
  rastreamento?: boolean;
  incrementoPolar?: number;
  toleranciaAngular?: number;
  limiarArrasto?: number;
  /** Ponto de referência opcional para trace/cota ao colocar. */
  referencia?: Ponto2D | null;
}

export interface GuiaTrace2D {
  origem: Ponto2D;
  /** Graus (0 = +x, sentido anti-horário). */
  angulo: number;
  tipo: "ortogonal" | "polar";
  ativo: boolean;
}

export interface ResultadoTrace2D {
  ponto: Ponto2D;
  guias: GuiaTrace2D[];
  comprimento: number;
  angulo: number;
  tipo: "livre" | "ortogonal" | "polar";
  anguloAtivo: number | null;
}

export interface Cota2D {
  origem: Ponto2D;
  destino: Ponto2D;
  comprimento: number;
  angulo: number;
}

function criarCota(origem: Ponto2D, destino: Ponto2D): Cota2D {
  return {
    origem,
    destino,
    comprimento: distancia2D(origem, destino),
    angulo: anguloEntre(origem, destino),
  };
}

function snapGrade<T>(ponto: Ponto2D, ctx: ContextoInteracao2D<T>): SnapResultado2D | null {
  const passo = ctx.passoGrade;
  if (typeof passo !== "number" || !Number.isFinite(passo) || passo <= 0) return null;
  const x = Math.round(ponto.x / passo) * passo;
  const y = Math.round(ponto.y / passo) * passo;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { ponto: { x, y }, tipo: "grade" };
}

export function encontrarSnap2D<T>(
  ponto: Ponto2D,
  ctx: ContextoInteracao2D<T>,
  opcoes: { incluirGrade?: boolean } = {},
): SnapResultado2D | null {
  if (!Number.isFinite(ponto.x) || !Number.isFinite(ponto.y)) return null;
  const tol = Number.isFinite(ctx.tolerancia) && ctx.tolerancia > 0 ? ctx.tolerancia : 0;
  const area: BBox2D = {
    minX: ponto.x - tol,
    minY: ponto.y - tol,
    maxX: ponto.x + tol,
    maxY: ponto.y + tol,
  };
  const candidatos = ctx.indice.consultarBBox(area);
  let melhorNo: { ponto: Ponto2D; distancia: number; referencia?: string } | null = null;
  let melhorMeio: { ponto: Ponto2D; distancia: number; referencia?: string } | null = null;
  const segmentos: Array<{ a: Ponto2D; b: Ponto2D }> = [];

  for (let i = 0; i < candidatos.length; i++) {
    const ent = candidatos[i];
    const id = ctx.renderer.id(ent);
    const pontos = ctx.renderer.pontosSnap(ent);
    for (let j = 0; j < pontos.length; j++) {
      const ps = pontos[j];
      const d = Math.hypot(ps.ponto.x - ponto.x, ps.ponto.y - ponto.y);
      if (d > tol) continue;
      if (ps.tipo === "no") {
        if (!melhorNo || d < melhorNo.distancia) melhorNo = { ponto: ps.ponto, distancia: d, referencia: id };
      } else if (!melhorMeio || d < melhorMeio.distancia) {
        melhorMeio = { ponto: ps.ponto, distancia: d, referencia: id };
      }
    }
    const segs = ctx.renderer.segmentos ? ctx.renderer.segmentos(ent) : [];
    for (let k = 0; k < segs.length; k++) {
      const seg = segs[k];
      const sb = bboxSegmento(seg[0], seg[1]);
      if (bboxIntersecta(sb, area)) segmentos.push({ a: seg[0], b: seg[1] });
    }
  }
  if (melhorNo) return { ponto: melhorNo.ponto, tipo: "no", referencia: melhorNo.referencia };
  if (melhorMeio) return { ponto: melhorMeio.ponto, tipo: "meio", referencia: melhorMeio.referencia };

  let melhorIntersecao: { ponto: Ponto2D; distancia: number } | null = null;
  for (let i = 0; i < segmentos.length; i++) {
    for (let j = i + 1; j < segmentos.length; j++) {
      const p = intersecaoSegmentos(segmentos[i].a, segmentos[i].b, segmentos[j].a, segmentos[j].b);
      if (!p) continue;
      const d = Math.hypot(p.x - ponto.x, p.y - ponto.y);
      if (d <= tol && (!melhorIntersecao || d < melhorIntersecao.distancia)) {
        melhorIntersecao = { ponto: p, distancia: d };
      }
    }
  }
  if (melhorIntersecao) return { ponto: melhorIntersecao.ponto, tipo: "intersecao" };
  let melhorPerpendicular: { ponto: Ponto2D; distancia: number } | null = null;
  for (let i = 0; i < segmentos.length; i++) {
    const proj = projetarEmSegmento(ponto, segmentos[i].a, segmentos[i].b);
    const d = Math.hypot(proj.x - ponto.x, proj.y - ponto.y);
    if (d <= tol && (!melhorPerpendicular || d < melhorPerpendicular.distancia)) {
      melhorPerpendicular = { ponto: proj, distancia: d };
    }
  }
  if (melhorPerpendicular) return { ponto: melhorPerpendicular.ponto, tipo: "perpendicular" };
  if (opcoes.incluirGrade !== false) {
    const grade = snapGrade(ponto, ctx);
    if (grade) return grade;
  }
  return null;
}

export function calcularTrace2D(
  origem: Ponto2D,
  cursor: Ponto2D,
  opcoes: { ortogonal?: boolean; polar?: boolean; incrementoPolar?: number; toleranciaAngular?: number } = {},
): ResultadoTrace2D {
  const incremento =
    Number.isFinite(opcoes.incrementoPolar) && (opcoes.incrementoPolar as number) > 0
      ? (opcoes.incrementoPolar as number)
      : 15;
  const toleranciaAngular = Number.isFinite(opcoes.toleranciaAngular)
    ? Math.max(0, opcoes.toleranciaAngular as number)
    : 3;
  const dx = cursor.x - origem.x;
  const dy = cursor.y - origem.y;
  const comprimentoBruto = Math.hypot(dx, dy);
  const anguloBruto =
    comprimentoBruto > 1e-12 ? normalizarAngulo((Math.atan2(dy, dx) * 180) / Math.PI) : 0;

  const guias: GuiaTrace2D[] = [];
  const ortogonais = [0, 90, 180, 270];
  for (const a of ortogonais) guias.push({ origem, angulo: a, tipo: "ortogonal", ativo: false });
  const polares: number[] = [];
  for (let a = 0; a < 360; a += incremento) {
    const arredondado = normalizarAngulo(a);
    if (ortogonais.some((o) => Math.abs(o - arredondado) < 1e-9)) continue;
    polares.push(arredondado);
    if (polares.length > 720) break;
  }
  for (const a of polares) guias.push({ origem, angulo: a, tipo: "polar", ativo: false });

  let tipo: ResultadoTrace2D["tipo"] = "livre";
  let anguloAtivo: number | null = null;
  let ponto: Ponto2D = { x: cursor.x, y: cursor.y };

  if (comprimentoBruto > 1e-12) {
    if (opcoes.ortogonal) {
      const horizontal = Math.abs(dx) >= Math.abs(dy);
      if (horizontal) {
        ponto = { x: cursor.x, y: origem.y };
        anguloAtivo = dx >= 0 ? 0 : 180;
      } else {
        ponto = { x: origem.x, y: cursor.y };
        anguloAtivo = dy >= 0 ? 90 : 270;
      }
      tipo = "ortogonal";
    } else if (opcoes.polar) {
      const indice = Math.round(anguloBruto / incremento);
      const candidato = normalizarAngulo(indice * incremento);
      let diferenca = Math.abs(anguloBruto - candidato);
      if (diferenca > 180) diferenca = 360 - diferenca;
      if (diferenca <= toleranciaAngular) {
        const rad = (candidato * Math.PI) / 180;
        ponto = {
          x: origem.x + Math.cos(rad) * comprimentoBruto,
          y: origem.y + Math.sin(rad) * comprimentoBruto,
        };
        anguloAtivo = candidato;
        tipo = "polar";
      }
    }
  }

  if (anguloAtivo != null) {
    for (const guia of guias) {
      const diff = Math.abs(guia.angulo - anguloAtivo);
      if (Math.min(diff, 360 - diff) < 1e-6) guia.ativo = true;
    }
  }

  const rdx = ponto.x - origem.x;
  const rdy = ponto.y - origem.y;
  const comprimento = Math.hypot(rdx, rdy);
  const angulo = comprimento > 1e-12 ? normalizarAngulo((Math.atan2(rdy, rdx) * 180) / Math.PI) : 0;
  return { ponto, guias, comprimento, angulo, tipo, anguloAtivo };
}

export interface ResolucaoPonto2D {
  ponto: Ponto2D;
  snap: SnapResultado2D | null;
  trace: ResultadoTrace2D | null;
  cota: Cota2D | null;
}

export function resolverPonto2D<T>(
  bruto: Ponto2D,
  ctx: ContextoInteracao2D<T>,
  opcoes: { origem?: Ponto2D | null; shift?: boolean } = {},
): ResolucaoPonto2D {
  const origem = opcoes.origem ?? ctx.referencia ?? null;
  const feature = encontrarSnap2D(bruto, ctx, { incluirGrade: false });
  const rastrear = ctx.rastreamento !== false;
  const incrementoPolar = ctx.incrementoPolar ?? 15;
  const toleranciaAngular = ctx.toleranciaAngular ?? 3;

  if (feature && feature.tipo !== "grade") {
    const trace =
      origem && rastrear
        ? calcularTrace2D(origem, feature.ponto, {
            ortogonal: false,
            polar: false,
            incrementoPolar,
            toleranciaAngular,
          })
        : null;
    return {
      ponto: feature.ponto,
      snap: feature,
      trace,
      cota: origem ? criarCota(origem, feature.ponto) : null,
    };
  }

  let ponto: Ponto2D = bruto;
  let snap: SnapResultado2D | null = null;
  let trace: ResultadoTrace2D | null = null;

  if (origem && rastrear) {
    trace = calcularTrace2D(origem, bruto, {
      ortogonal: !!opcoes.shift,
      polar: true,
      incrementoPolar,
      toleranciaAngular,
    });
    if (trace.tipo === "livre") {
      snap = snapGrade(bruto, ctx);
      ponto = snap ? snap.ponto : bruto;
    } else {
      ponto = trace.ponto;
      if (trace.tipo === "ortogonal") {
        const passo = ctx.passoGrade;
        if (typeof passo === "number" && Number.isFinite(passo) && passo > 0) {
          if (Math.abs(ponto.y - origem.y) < 1e-9) {
            ponto = { x: Math.round(ponto.x / passo) * passo, y: origem.y };
          } else if (Math.abs(ponto.x - origem.x) < 1e-9) {
            ponto = { x: origem.x, y: Math.round(ponto.y / passo) * passo };
          }
        }
      }
      snap = null;
    }
    trace = {
      ...trace,
      ponto,
      comprimento: distancia2D(origem, ponto),
      angulo: anguloEntre(origem, ponto),
    };
  } else {
    snap = snapGrade(bruto, ctx);
    ponto = snap ? snap.ponto : bruto;
  }

  return { ponto, snap, trace, cota: origem ? criarCota(origem, ponto) : null };
}

export function acertarEntidade2D<T>(ponto: Ponto2D, ctx: ContextoInteracao2D<T>): string | null {
  if (!Number.isFinite(ponto.x) || !Number.isFinite(ponto.y)) return null;
  const tol = Number.isFinite(ctx.tolerancia) && ctx.tolerancia > 0 ? ctx.tolerancia : 0;
  const area: BBox2D = {
    minX: ponto.x - tol,
    minY: ponto.y - tol,
    maxX: ponto.x + tol,
    maxY: ponto.y + tol,
  };
  const candidatos = ctx.indice.consultarBBox(area);
  let melhorId: string | null = null;
  let melhorDistancia = Infinity;
  for (let i = 0; i < candidatos.length; i++) {
    const ent = candidatos[i];
    let d = Infinity;
    const segs = ctx.renderer.segmentos ? ctx.renderer.segmentos(ent) : [];
    if (segs.length > 0) {
      for (let j = 0; j < segs.length; j++) {
        const proj = projetarEmSegmento(ponto, segs[j][0], segs[j][1]);
        const dj = distancia2D(ponto, proj);
        if (dj < d) d = dj;
      }
    } else {
      const b = ctx.renderer.bbox(ent);
      const dx = ponto.x < b.minX ? b.minX - ponto.x : ponto.x > b.maxX ? ponto.x - b.maxX : 0;
      const dy = ponto.y < b.minY ? b.minY - ponto.y : ponto.y > b.maxY ? ponto.y - b.maxY : 0;
      d = Math.hypot(dx, dy);
    }
    if (d <= tol && d < melhorDistancia) {
      melhorDistancia = d;
      melhorId = ctx.renderer.id(ent);
    }
  }
  return melhorId;
}

export function selecionarPorJanela2D<T>(
  ctx: Pick<ContextoInteracao2D<T>, "indice" | "renderer">,
  inicio: Ponto2D,
  fim: Ponto2D,
): { ids: string[]; modo: TipoJanelaSelecao } {
  const modo: TipoJanelaSelecao = fim.x >= inicio.x ? "contido" : "cruzando";
  const ret: BBox2D = {
    minX: Math.min(inicio.x, fim.x),
    minY: Math.min(inicio.y, fim.y),
    maxX: Math.max(inicio.x, fim.x),
    maxY: Math.max(inicio.y, fim.y),
  };
  const candidatos = ctx.indice.consultarBBox(ret);
  const vistos = new Set<string>();
  const ids: string[] = [];
  for (let i = 0; i < candidatos.length; i++) {
    const ent = candidatos[i];
    const b = ctx.renderer.bbox(ent);
    const ok =
      modo === "contido"
        ? b.minX >= ret.minX && b.maxX <= ret.maxX && b.minY >= ret.minY && b.maxY <= ret.maxY
        : !(b.maxX < ret.minX || b.minX > ret.maxX || b.maxY < ret.minY || b.minY > ret.maxY);
    if (!ok) continue;
    const id = ctx.renderer.id(ent);
    if (vistos.has(id)) continue;
    vistos.add(id);
    ids.push(id);
  }
  ids.sort();
  return { ids, modo };
}

export type PressaoTipo =
  | "selecionar"
  | "selecionar-janela"
  | "arrastar"
  | "colocar"
  | "ligar-iniciar"
  | "ligar-ponto";

export interface JanelaSelecao2D {
  inicio: Ponto2D;
  atual: Ponto2D;
  modo: TipoJanelaSelecao;
}

export interface Arrasto2D {
  ids: string[];
  inicio: Ponto2D;
  atual: Ponto2D;
  delta: Ponto2D;
  ativo: boolean;
}

export interface Ligacao2D {
  origem: Ponto2D;
  origemSnap: SnapResultado2D | null;
  pendente: { ponto: Ponto2D; snap: SnapResultado2D | null } | null;
}

export interface Colocacao2D {
  ponto: Ponto2D;
  snap: SnapResultado2D | null;
  confirmando: boolean;
}

export interface Pressao2D {
  tipo: PressaoTipo;
  inicio: Ponto2D;
  alvo?: string;
  selecaoMudou?: boolean;
}

export type Intencao2D =
  | { tipo: "mover"; ids: string[]; delta: Ponto2D }
  | { tipo: "colocar"; ponto: Ponto2D; snap: SnapResultado2D | null }
  | { tipo: "ligar"; origem: Ponto2D; destino: Ponto2D; snap: SnapResultado2D | null }
  | { tipo: "selecionar"; ids: string[]; modo: "simples" | TipoJanelaSelecao }
  | { tipo: "apagar"; ids: string[] }
  | { tipo: "cursor"; ponto: Ponto2D; snap: SnapResultado2D | null };

export type EventoInteracao2D =
  | { tipo: "definir-ferramenta"; ferramenta: Ferramenta2D }
  | { tipo: "mover"; ponto: Ponto2D; shift?: boolean }
  | { tipo: "baixo"; ponto: Ponto2D; shift?: boolean }
  | { tipo: "cima"; ponto: Ponto2D; shift?: boolean }
  | { tipo: "cancelar"; motivo?: "escape" | "pointercancel" | "blur" }
  | { tipo: "apagar" }
  | { tipo: "aplicar-coordenada"; ponto: Ponto2D };

export interface EstadoInteracao2D {
  ferramenta: Ferramenta2D;
  fase: FaseInteracao2D;
  selecionados: string[];
  hover: string | null;
  cursor: Ponto2D | null;
  snap: SnapResultado2D | null;
  trace: ResultadoTrace2D | null;
  cota: Cota2D | null;
  janela: JanelaSelecao2D | null;
  arrasto: Arrasto2D | null;
  ligacao: Ligacao2D | null;
  colocacao: Colocacao2D | null;
  pressao: Pressao2D | null;
  intencoes: Intencao2D[];
}

export function criarEstadoInteracao2D(
  opcoes: { ferramenta?: Ferramenta2D; selecionados?: string[] } = {},
): EstadoInteracao2D {
  return {
    ferramenta: opcoes.ferramenta ?? "selecionar",
    fase: "ocioso",
    selecionados: opcoes.selecionados ? [...opcoes.selecionados] : [],
    hover: null,
    cursor: null,
    snap: null,
    trace: null,
    cota: null,
    janela: null,
    arrasto: null,
    ligacao: null,
    colocacao: null,
    pressao: null,
    intencoes: [],
  };
}

export function reduzirInteracao2D<T>(
  estado: EstadoInteracao2D,
  evento: EventoInteracao2D,
  ctx: ContextoInteracao2D<T>,
): EstadoInteracao2D {
  const prox: EstadoInteracao2D = { ...estado, intencoes: [] };

  switch (evento.tipo) {
    case "definir-ferramenta": {
      return {
        ...prox,
        ferramenta: evento.ferramenta,
        fase: "ocioso",
        hover: null,
        snap: null,
        trace: null,
        cota: null,
        janela: null,
        arrasto: null,
        ligacao: null,
        colocacao: null,
        pressao: null,
      };
    }

    case "cancelar": {
      return {
        ...prox,
        fase: "ocioso",
        snap: null,
        trace: null,
        cota: null,
        janela: null,
        arrasto: null,
        ligacao: null,
        colocacao: null,
        pressao: null,
      };
    }

    case "apagar": {
      if (estado.selecionados.length > 0) {
        prox.intencoes = [{ tipo: "apagar", ids: [...estado.selecionados] }];
      }
      return prox;
    }

    case "mover": {
      const ponto = evento.ponto;
      prox.cursor = ponto;
      prox.snap = null;
      prox.trace = null;
      prox.cota = null;

      if (estado.arrasto) {
        const delta = { x: ponto.x - estado.arrasto.inicio.x, y: ponto.y - estado.arrasto.inicio.y };
        const limiar = ctx.limiarArrasto ?? 0;
        const ativo = estado.arrasto.ativo || Math.hypot(delta.x, delta.y) > limiar;
        prox.arrasto = { ...estado.arrasto, atual: ponto, delta, ativo };
        if (ativo) prox.fase = "arrastando";
        prox.hover = null;
        return prox;
      }

      if (estado.janela) {
        const modo: TipoJanelaSelecao = ponto.x >= estado.janela.inicio.x ? "contido" : "cruzando";
        prox.janela = { inicio: estado.janela.inicio, atual: ponto, modo };
        prox.fase = "janela";
        return prox;
      }

      if (estado.ferramenta === "colocar") {
        const resol = resolverPonto2D(ponto, ctx, { origem: ctx.referencia ?? null, shift: evento.shift });
        prox.colocacao = {
          ponto: resol.ponto,
          snap: resol.snap,
          confirmando: estado.colocacao?.confirmando ?? false,
        };
        prox.snap = resol.snap;
        prox.trace = resol.trace;
        prox.cota = resol.cota;
        prox.hover = null;
        return prox;
      }

      if (estado.ferramenta === "ligar") {
        if (estado.ligacao) {
          const resol = resolverPonto2D(ponto, ctx, { origem: estado.ligacao.origem, shift: evento.shift });
          prox.snap = resol.snap;
          prox.trace = resol.trace;
          prox.cota = resol.cota;
          if (estado.ligacao.pendente) {
            prox.ligacao = { ...estado.ligacao, pendente: { ponto: resol.ponto, snap: resol.snap } };
          }
        } else {
          const resol = resolverPonto2D(ponto, ctx, { origem: null, shift: evento.shift });
          prox.snap = resol.snap;
          prox.trace = null;
          prox.cota = null;
        }
        prox.hover = null;
        return prox;
      }

      prox.hover = acertarEntidade2D(ponto, ctx);
      prox.fase = "ocioso";
      return prox;
    }
    case "baixo": {
      const ponto = evento.ponto;
      prox.cursor = ponto;
      prox.snap = null;
      prox.trace = null;
      prox.cota = null;

      if (estado.pressao) {
        return prox;
      }

      if (estado.ferramenta === "selecionar") {
        const alvo = acertarEntidade2D(ponto, ctx);
        prox.hover = alvo;
        if (alvo && estado.selecionados.includes(alvo)) {
          prox.arrasto = { ids: [...estado.selecionados], inicio: ponto, atual: ponto, delta: { x: 0, y: 0 }, ativo: false };
          prox.pressao = { tipo: "arrastar", inicio: ponto, alvo };
          prox.fase = "pressionado";
        } else if (alvo) {
          prox.pressao = { tipo: "selecionar", inicio: ponto, alvo };
          prox.fase = "pressionado";
        } else {
          prox.janela = { inicio: ponto, atual: ponto, modo: "contido" };
          prox.pressao = { tipo: "selecionar-janela", inicio: ponto };
          prox.fase = "janela";
        }
        return prox;
      }

      if (estado.ferramenta === "mover") {
        const alvo = acertarEntidade2D(ponto, ctx);
        prox.hover = alvo;
        if (alvo) {
          const jaSelecionado = estado.selecionados.includes(alvo);
          const ids = jaSelecionado ? [...estado.selecionados] : [alvo];
          prox.selecionados = ids;
          prox.arrasto = { ids, inicio: ponto, atual: ponto, delta: { x: 0, y: 0 }, ativo: true };
          prox.pressao = { tipo: "arrastar", inicio: ponto, alvo, selecaoMudou: !jaSelecionado };
          prox.fase = "arrastando";
        } else {
          prox.janela = { inicio: ponto, atual: ponto, modo: "contido" };
          prox.pressao = { tipo: "selecionar-janela", inicio: ponto };
          prox.fase = "janela";
        }
        return prox;
      }

      if (estado.ferramenta === "colocar") {
        const resol = resolverPonto2D(ponto, ctx, { origem: ctx.referencia ?? null, shift: evento.shift });
        prox.pressao = { tipo: "colocar", inicio: ponto };
        prox.colocacao = { ponto: resol.ponto, snap: resol.snap, confirmando: true };
        prox.snap = resol.snap;
        prox.trace = resol.trace;
        prox.cota = resol.cota;
        prox.fase = "colocando";
        prox.hover = null;
        return prox;
      }

      if (estado.ferramenta === "ligar") {
        if (!estado.ligacao) {
          const resol = resolverPonto2D(ponto, ctx, { origem: null, shift: evento.shift });
          prox.ligacao = { origem: resol.ponto, origemSnap: resol.snap, pendente: null };
          prox.pressao = { tipo: "ligar-iniciar", inicio: ponto };
          prox.snap = resol.snap;
          prox.trace = null;
          prox.cota = null;
          prox.fase = "ligando";
        } else {
          const resol = resolverPonto2D(ponto, ctx, { origem: estado.ligacao.origem, shift: evento.shift });
          prox.ligacao = { ...estado.ligacao, pendente: { ponto: resol.ponto, snap: resol.snap } };
          prox.pressao = { tipo: "ligar-ponto", inicio: ponto };
          prox.snap = resol.snap;
          prox.trace = resol.trace;
          prox.cota = resol.cota;
          prox.fase = "ligando";
        }
        prox.hover = null;
        return prox;
      }

      return prox;
    }
    case "cima": {
      const ponto = evento.ponto;
      prox.cursor = ponto;

      if (estado.arrasto) {
        const delta = { x: ponto.x - estado.arrasto.inicio.x, y: ponto.y - estado.arrasto.inicio.y };
        const mexeu = Math.hypot(delta.x, delta.y) > 1e-9;
        if (estado.arrasto.ativo && mexeu) {
          prox.intencoes.push({ tipo: "mover", ids: [...estado.arrasto.ids], delta });
        }
        if (estado.pressao?.selecaoMudou) {
          prox.intencoes.push({ tipo: "selecionar", ids: [...estado.arrasto.ids], modo: "simples" });
        }
        if (
          !mexeu &&
          estado.pressao?.tipo === "arrastar" &&
          estado.pressao.alvo &&
          !estado.pressao.selecaoMudou
        ) {
          prox.selecionados = [estado.pressao.alvo];
          prox.intencoes.push({ tipo: "selecionar", ids: [estado.pressao.alvo], modo: "simples" });
        }
        prox.arrasto = null;
        prox.pressao = null;
        prox.janela = null;
        prox.fase = "ocioso";
        prox.snap = null;
        prox.trace = null;
        prox.cota = null;
        prox.intencoes.push({ tipo: "cursor", ponto, snap: estado.snap });
        return prox;
      }

      if (estado.janela) {
        const res = selecionarPorJanela2D(ctx, estado.janela.inicio, ponto);
        prox.selecionados = [...res.ids];
        prox.janela = null;
        prox.pressao = null;
        prox.fase = "ocioso";
        prox.hover = null;
        prox.snap = null;
        prox.trace = null;
        prox.cota = null;
        prox.intencoes.push({ tipo: "selecionar", ids: [...res.ids], modo: res.modo });
        prox.intencoes.push({ tipo: "cursor", ponto, snap: null });
        return prox;
      }

      if (estado.ligacao && estado.ligacao.pendente) {
        const origem = estado.ligacao.origem;
        const resol = resolverPonto2D(ponto, ctx, { origem, shift: evento.shift });
        const destino = resol.ponto;
        if (distancia2D(origem, destino) > 1e-12) {
          prox.intencoes.push({ tipo: "ligar", origem, destino, snap: resol.snap });
          prox.ligacao = { origem: destino, origemSnap: resol.snap, pendente: null };
        } else {
          prox.ligacao = { ...estado.ligacao, pendente: null };
        }
        prox.pressao = null;
        prox.fase = "ligando";
        prox.snap = resol.snap;
        prox.trace = resol.trace;
        prox.cota = resol.cota;
        prox.cursor = destino;
        prox.intencoes.push({ tipo: "cursor", ponto: destino, snap: resol.snap });
        return prox;
      }

      if (estado.pressao?.tipo === "selecionar" && estado.pressao.alvo) {
        prox.selecionados = [estado.pressao.alvo];
        prox.pressao = null;
        prox.fase = "ocioso";
        prox.snap = null;
        prox.trace = null;
        prox.cota = null;
        prox.intencoes.push({ tipo: "selecionar", ids: [estado.pressao.alvo], modo: "simples" });
        prox.intencoes.push({ tipo: "cursor", ponto, snap: null });
        return prox;
      }

      if (estado.pressao?.tipo === "colocar") {
        const resol = resolverPonto2D(ponto, ctx, { origem: ctx.referencia ?? null, shift: evento.shift });
        prox.intencoes.push({ tipo: "colocar", ponto: resol.ponto, snap: resol.snap });
        prox.colocacao = { ponto: resol.ponto, snap: resol.snap, confirmando: false };
        prox.pressao = null;
        prox.fase = "ocioso";
        prox.snap = resol.snap;
        prox.trace = resol.trace;
        prox.cota = resol.cota;
        prox.cursor = resol.ponto;
        prox.intencoes.push({ tipo: "cursor", ponto: resol.ponto, snap: resol.snap });
        return prox;
      }

      if (estado.pressao?.tipo === "ligar-iniciar") {
        prox.pressao = null;
        prox.fase = estado.ligacao ? "ligando" : "ocioso";
        return prox;
      }

      if (estado.pressao?.tipo === "ligar-ponto") {
        prox.pressao = null;
        prox.fase = estado.ligacao ? "ligando" : "ocioso";
        return prox;
      }

      prox.pressao = null;
      prox.fase = "ocioso";
      return prox;
    }
    case "aplicar-coordenada": {
      const ponto = evento.ponto;
      prox.cursor = ponto;

      if (estado.ferramenta=== "ligar") {
        if (estado.ligacao) {
          const origem = estado.ligacao.origem;
          if (distancia2D(origem, ponto) > 1e-12) {
            prox.intencoes.push({ tipo: "ligar", origem, destino: ponto, snap: null });
            prox.ligacao = { origem: ponto, origemSnap: null, pendente: null };
          } else {
            prox.ligacao = { ...estado.ligacao, pendente: null };
          }
        } else {
          prox.ligacao = { origem: ponto, origemSnap: null, pendente: null };
        }
        prox.snap = null;
        prox.trace = null;
        prox.cota = null;
        prox.pressao = null;
        prox.fase = "ligando";
        prox.intencoes.push({ tipo: "cursor", ponto, snap: null });
        return prox;
      }

      if (estado.ferramenta === "colocar") {
        prox.intencoes.push({ tipo: "colocar", ponto, snap: null });
        prox.colocacao = { ponto, snap: null, confirmando: false };
        prox.snap = null;
        prox.trace = null;
        prox.cota = null;
        prox.pressao = null;
        prox.fase = "ocioso";
        prox.intencoes.push({ tipo: "cursor", ponto, snap: null });
        return prox;
      }

      prox.intencoes.push({ tipo: "cursor", ponto, snap: null });
      return prox;
    }

    default:
      return prox;
  }
}

interface PaletaCanvas {
  fundo: string;
  gradeFina: string;
  gradeForte: string;
  eixoX: string;
  eixoY: string;
  acento: string;
  selecao: string;
  selecaoPreenche: string;
  cruzando: string;
  cruzandoPreenche: string;
  snap: string;
  texto: string;
  textoSuave: string;
  guiaOrto: string;
  guiaPolar: string;
  guiaAtiva: string;
  painel: string;
  painelBorda: string;
  handleFundo: string;
}

function coresCanvas(tema: Tema2D): PaletaCanvas {
  const escuro = tema === "escuro";
  return {
    fundo: escuro ? "#0d131d" : "#f8fafc",
    gradeFina: escuro ? "#1e293b" : "#e2e8f0",
    gradeForte: escuro ? "#334155" : "#cbd5e1",
    eixoX: escuro ? "#f87171" : "#dc2626",
    eixoY: escuro ? "#4ade80" : "#16a34a",
    acento: escuro ? "#a78bfa" : "#2563eb",
    selecao: escuro ? "#60a5fa" : "#2563eb",
    selecaoPreenche: escuro ? "rgba(96,165,250,0.14)" : "rgba(37,99,235,0.10)",
    cruzando: escuro ? "#4ade80" : "#16a34a",
    cruzandoPreenche: escuro ? "rgba(74,222,128,0.12)" : "rgba(22,163,74,0.10)",
    snap: escuro ? "#fbbf24" : "#d97706",
    texto: escuro ? "#e2e8f0" : "#0f172a",
    textoSuave: escuro ? "#94a3b8" : "#64748b",
    guiaOrto: escuro ? "#93c5fd" : "#2563eb",
    guiaPolar: escuro ? "#67e8f9" : "#0891b2",
    guiaAtiva: escuro ? "#fbbf24" : "#d97706",
    painel: escuro ? "rgba(13,19,29,0.88)" : "rgba(255,255,255,0.92)",
    painelBorda: escuro ? "rgba(148,163,184,0.4)" : "rgba(100,116,139,0.3)",
    handleFundo: escuro ? "#0f172a" : "#ffffff",
  };
}

function desenharRotuloCanvas(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  cores: PaletaCanvas,
  alinhamento: "centro" | "esquerda" = "esquerda",
): void {
  if (!texto) return;
  ctx.save();
  ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const larguraTexto = ctx.measureText ? ctx.measureText(texto).width : texto.length * 6.5;
  const padX = 5;
  const altura = 17;
  const largura = larguraTexto + padX * 2;
  const x0 = alinhamento === "centro" ? x - largura / 2 : x;
  const y0 = y - altura / 2;
  ctx.fillStyle = cores.painel;
  ctx.fillRect(x0, y0, largura, altura);
  ctx.strokeStyle = cores.painelBorda;
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, largura - 1, altura - 1);
  ctx.fillStyle = cores.texto;
  ctx.fillText(texto, x0 + padX, y + 0.5);
  ctx.restore();
}

function formatarDistancia(v: number): string {
  if (!Number.isFinite(v)) return "—";
  if (v >= 1000) return `${(v / 1000).toFixed(2).replace(".", ",")} km`;
  if (v >= 1) return `${v.toFixed(2).replace(".", ",")} m`;
  return `${Math.round(v * 1000)} mm`;
}

function desenharMarcadorSnap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tipo: TipoSnap2D,
  cores: PaletaCanvas,
): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  ctx.save();
  ctx.strokeStyle = cores.snap;
  ctx.fillStyle = cores.snap;
  ctx.lineWidth = 2;
  const s = 6;
  if (tipo === "no") {
    ctx.strokeRect(x - s, y - s, s * 2, s * 2);
  } else if (tipo === "meio") {
    ctx.beginPath();
    ctx.moveTo(x, y - s - 1);
    ctx.lineTo(x + s + 1, y + s + 1);
    ctx.lineTo(x - s - 1, y + s + 1);
    ctx.closePath();
    ctx.stroke();
  } else if (tipo === "intersecao") {
    ctx.beginPath();
    ctx.moveTo(x - s, y - s);
    ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y - s);
    ctx.lineTo(x - s, y + s);
    ctx.stroke();
  } else if (tipo === "perpendicular") {
    ctx.beginPath();
    ctx.moveTo(x - s, y - s);
    ctx.lineTo(x - s, y + s);
    ctx.lineTo(x + s, y + s);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.moveTo(x - s - 2, y);
    ctx.lineTo(x + s + 2, y);
    ctx.moveTo(x, y - s - 2);
    ctx.lineTo(x, y + s + 2);
    ctx.stroke();
  }
  ctx.restore();
  const rotulos: Record<TipoSnap2D, string> = {
    no: "nó",
    meio: "meio",
    intersecao: "interseção",
    perpendicular: "perpendicular",
    grade: "grade",
  };
  desenharRotuloCanvas(ctx, rotulos[tipo], x + 12, y - 16, cores, "esquerda");
}

function desenharPreviewPadrao(
  ctx: CanvasRenderingContext2D,
  vista: Vista2D,
  origem: Ponto2D,
  destino: Ponto2D,
  cores: PaletaCanvas,
): void {
  const a = paraTela(vista, origem);
  const b = paraTela(vista, destino);
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return;
  ctx.save();
  ctx.strokeStyle = cores.selecao;
  ctx.fillStyle = cores.selecao;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 4]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(a.x, a.y, 3.5, 0, Math.PI * 2);
  ctx.fill();
  const comp = Math.hypot(b.x - a.x, b.y - a.y);
  if (comp > 12) {
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-11, -4.5);
    ctx.lineTo(-11, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export interface EventoMover2D {
  ids: string[];
  delta: Ponto2D;
}

export interface EventoColocar2D {
  ponto: Ponto2D;
  snap: SnapResultado2D | null;
}

export interface EventoConectar2D {
  origem: Ponto2D;
  destino: Ponto2D;
  snap: SnapResultado2D | null;
}

export interface EventoSelecao2D {
  ids: string[];
  modo: "simples" | TipoJanelaSelecao;
}

export interface EventoApagar2D {
  ids: string[];
}

export interface EventoCursor2D {
  ponto: Ponto2D;
  snap: SnapResultado2D | null;
}

export interface Canvas2DInfinitoProps<T> {
  entidades: T[];
  renderer: Renderer2D<T>;
  ferramenta?: Ferramenta2D;
  underlays?: CamadaUnderlay[];
  pavimentosFantasma?: CamadaFantasma[];
  tema?: Tema2D;
  /** Ponto de referência opcional para trace/cota da ferramenta colocar. */
  referencia?: Ponto2D | null;
  onMove?: (evento: EventoMover2D) => void;
  onPlace?: (evento: EventoColocar2D) => void;
  onConnect?: (evento: EventoConectar2D) => void;
  onSelect?: (evento: EventoSelecao2D) => void;
  onDelete?: (evento: EventoApagar2D) => void;
  onCursor?: (evento: EventoCursor2D) => void;
  /** Passo de grade opcional; se omitido usa o passo adaptativo. Use null para desligar. */
  passoGrade?: number | null;
  className?: string;
}


export function Canvas2DInfinito<T>(props: Canvas2DInfinitoProps<T>) {
  const caixaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsAtuais = useRef(props);
  propsAtuais.current = props;

  const [tam, setTam] = useState({ w: 800, h: 600 });
  const tamRef = useRef(tam);
  tamRef.current = tam;
  const [medido, setMedido] = useState(false);
  const [espaco, setEspaco] = useState(false);
  const espacoRef = useRef(false);
  const [digitando, setDigitando] = useState<string | null>(null);
  const [erroCoord, setErroCoord] = useState<string | null>(null);
  const [infoVista, setInfoVista] = useState({ passo: 1, escala: 40 });

  const vistaRef = useRef({ cx: 0, cy: 0, escala: 40 });
  const estadoRef = useRef<EstadoInteracao2D>(
    criarEstadoInteracao2D({ ferramenta: props.ferramenta ?? "selecionar" }),
  );
  const panRef = useRef<{ pointerId: number; x: number; y: number; cx: number; cy: number } | null>(null);
  const agendadoRef = useRef<number | null>(null);
  const desenharRef = useRef<() => void>(() => {});
  const ajusteInicialRef = useRef(false);
  const ativa = useVistaAtiva(caixaRef);

  const indice = useMemo(() => {
    const idx = new IndiceEspacial<T>();
    const entidades = props.entidades ?? [];
    const lote: Array<{ item: T; bbox: BBox2D }> = [];
    for (let i = 0; i < entidades.length; i++) {
      const item = entidades[i];
      lote.push({ item, bbox: props.renderer.bbox(item) });
    }
    idx.inserirLote(lote);
    return idx;
  }, [props.entidades, props.renderer]);
  const indiceRef = useRef(indice);
  indiceRef.current = indice;

  const agendar = useCallback(() => {
    if (agendadoRef.current != null) return;
    const executar = () => {
      agendadoRef.current = null;
      desenharRef.current();
    };
    if (typeof requestAnimationFrame === "function") {
      agendadoRef.current = requestAnimationFrame(executar);
    } else {
      executar();
    }
  }, []);

  const vistaAtual = useCallback((): Vista2D => {
    const v = vistaRef.current;
    const t = tamRef.current;
    return { cx: v.cx, cy: v.cy, escala: v.escala, largura: t.w, altura: t.h };
  }, []);

  const contextoAtual = useCallback((): ContextoInteracao2D<T> => {
    const p = propsAtuais.current;
    const vista = vistaAtual();
    const grade = calcularGrade2D(vista);
    const escalaSegura = Math.max(vista.escala, ESCALA_MIN);
    const passo =
      typeof p.passoGrade === "number" && Number.isFinite(p.passoGrade) && p.passoGrade > 0
        ? p.passoGrade
        : p.passoGrade === null
          ? undefined
          : grade.passo;
    return {
      renderer: p.renderer,
      entidades: p.entidades ?? [],
      indice: indiceRef.current,
      tolerancia: 10 / escalaSegura,
      passoGrade: passo,
      rastreamento: true,
      incrementoPolar: 15,
      toleranciaAngular: 3,
      limiarArrasto: 4 / escalaSegura,
      referencia: p.referencia ?? null,
    };
  }, [vistaAtual]);

  const emitirIntencoes = useCallback((intencoes: Intencao2D[]) => {
    const p = propsAtuais.current;
    for (let i = 0; i < intencoes.length; i++) {
      const it = intencoes[i];
      if (it.tipo === "mover") p.onMove?.({ ids: it.ids, delta: it.delta });
      else if (it.tipo === "colocar") p.onPlace?.({ ponto: it.ponto, snap: it.snap });
      else if (it.tipo === "ligar") p.onConnect?.({ origem: it.origem, destino: it.destino, snap: it.snap });
      else if (it.tipo === "selecionar") p.onSelect?.({ ids: it.ids, modo: it.modo });
      else if (it.tipo === "apagar") p.onDelete?.({ ids: it.ids });
      else p.onCursor?.({ ponto: it.ponto, snap: it.snap });
    }
  }, []);

  const despachar = useCallback(
    (evento: EventoInteracao2D) => {
      const novo = reduzirInteracao2D(estadoRef.current, evento, contextoAtual());
      estadoRef.current = novo;
      if (novo.intencoes.length > 0) emitirIntencoes(novo.intencoes);
      agendar();
    },
    [agendar, contextoAtual, emitirIntencoes],
  );

  const atualizarInfo = useCallback(() => {
    const vista = vistaAtual();
    const grade = calcularGrade2D(vista);
    setInfoVista((anterior) =>
      anterior.passo === grade.passo && anterior.escala === vista.escala
        ? anterior
        : { passo: grade.passo, escala: vista.escala },
    );
  }, [vistaAtual]);

  const enquadrarTudo = useCallback(() => {
    const p = propsAtuais.current;
    const entidades = p.entidades ?? [];
    if (entidades.length === 0) return;
    const pontos: Ponto2D[] = [];
    for (let i = 0; i < entidades.length; i++) {
      const b = p.renderer.bbox(entidades[i]);
      if (!Number.isFinite(b.minX) || !Number.isFinite(b.minY) || !Number.isFinite(b.maxX) || !Number.isFinite(b.maxY)) {
        continue;
      }
      pontos.push({ x: b.minX, y: b.minY }, { x: b.maxX, y: b.maxY });
    }
    if (pontos.length === 0) return;
    const caixa = bboxDePontos(pontos);
    const largura = Math.max(caixa.maxX - caixa.minX, 1e-6);
    const altura = Math.max(caixa.maxY - caixa.minY, 1e-6);
    const t = tamRef.current;
    const disponW = Math.max(1, t.w - 88);
    const disponH = Math.max(1, t.h - 88);
    const escala = clamp(Math.min(disponW / largura, disponH / altura), ESCALA_MIN, ESCALA_MAX);
    vistaRef.current = { cx: (caixa.minX + caixa.maxX) / 2, cy: (caixa.minY + caixa.maxY) / 2, escala };
    atualizarInfo();
    agendar();
  }, [agendar, atualizarInfo]);

  useEffect(() => {
    const el = caixaRef.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width || el.clientWidth || 800));
      const h = Math.max(1, Math.round(r.height || el.clientHeight || 600));
      tamRef.current = { w, h };
      setTam((anterior) => (anterior.w === w && anterior.h === h ? anterior : { w, h }));
      setMedido(true);
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!medido) return;
    atualizarInfo();
    agendar();
  }, [medido, tam, atualizarInfo, agendar]);

  useEffect(() => {
    if (!medido || ajusteInicialRef.current) return;
    if (!(props.entidades ?? []).length) return;
    ajusteInicialRef.current = true;
    enquadrarTudo();
  }, [medido, props.entidades, enquadrarTudo]);

  useEffect(() => {
    const ferramenta = props.ferramenta ?? "selecionar";
    if (estadoRef.current.ferramenta !== ferramenta) {
      estadoRef.current = reduzirInteracao2D(
        estadoRef.current,
        { tipo: "definir-ferramenta", ferramenta },
        contextoAtual(),
      );
      agendar();
    }
  }, [props.ferramenta, contextoAtual, agendar]);

  useEffect(() => {
    agendar();
  }, [agendar, props.entidades, props.renderer, props.tema, props.underlays, props.pavimentosFantasma, props.ferramenta]);

  useEffect(() => {
    return () => {
      if (agendadoRef.current != null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(agendadoRef.current);
        agendadoRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const aoBorrar = () => {
      panRef.current = null;
      despachar({ tipo: "cancelar", motivo: "blur" });
    };
    window.addEventListener("blur", aoBorrar);
    return () => window.removeEventListener("blur", aoBorrar);
  }, [despachar]);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.tagName === "SELECT")) return;
      if (!ativa.current) return;
      if (e.key === " ") {
        e.preventDefault();
        espacoRef.current = true;
        setEspaco(true);

        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        despachar({ tipo: "cancelar", motivo: "escape" });
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        despachar({ tipo: "apagar" });
        return;
      }
      const tecla = e.key.toLowerCase();
      if (tecla === "f") {
        e.preventDefault();
        enquadrarTudo();
        return;
      }
      const ferramenta = propsAtuais.current.ferramenta ?? "selecionar";
      if ((ferramenta === "colocar" || ferramenta === "ligar") && teclaIniciaCoordenada(e)) {
        e.preventDefault();
        setErroCoord(null);
        setDigitando(e.key);
      }
    };

    const aoSoltar = (e: KeyboardEvent) => {
      if (e.key === " ") {
        espacoRef.current = false;
        setEspaco(false);
      }
    };
    window.addEventListener("keydown", aoTeclar);
    window.addEventListener("keyup", aoSoltar);
    return () => {
      window.removeEventListener("keydown", aoTeclar);
      window.removeEventListener("keyup", aoSoltar);
    };
  }, [ativa, despachar, enquadrarTudo]);

  useRoda(canvasRef, (e) => {
    e.preventDefault();
    const t = tamRef.current;
    const v = vistaRef.current;
    const atual = clamp(v.escala, ESCALA_MIN, ESCALA_MAX);
    const fator = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const nova = clamp(atual * fator, ESCALA_MIN, ESCALA_MAX);
    if (!Number.isFinite(nova) || nova === atual) return;
    const el = canvasRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const vista: Vista2D = { cx: v.cx, cy: v.cy, escala: atual, largura: t.w, altura: t.h };
    const antes = paraMundo(vista, px, py);
    const cx = antes.x - (px - t.w / 2) / nova;
    const cy = antes.y + (py - t.h / 2) / nova;
    vistaRef.current = { cx, cy, escala: nova };
    atualizarInfo();
    agendar();
  });

  const posicaoEvento = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    return { px, py, ponto: paraMundo(vistaAtual(), px, py) };
  };

  const aplicarCoordenada = (texto: string) => {
    const estado = estadoRef.current;
    const base = estado.ligacao?.origem ?? estado.cursor ?? { x: 0, y: 0 };
    const dir: Vec3 | null =
      estado.ligacao?.origem && estado.cursor
        ? [estado.cursor.x - estado.ligacao.origem.x, estado.cursor.y - estado.ligacao.origem.y, 0]
        : null;
    const r = lerCoordenada(texto, [base.x, base.y, 0] as Vec3, { plano: [0, 1], direcao: dir });
    if (!r.ok) {
      setErroCoord(r.erro);
      return;
    }
    setDigitando(null);
    setErroCoord(null);
    despachar({ tipo: "aplicar-coordenada", ponto: { x: r.ponto[0], y: r.ponto[1] } });
  };

  const aoPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.button === 1 || (e.button === 0 && espacoRef.current)) {
      e.preventDefault();
      panRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, cx: vistaRef.current.cx, cy: vistaRef.current.cy };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
      }
      return;
    }
    if (e.button !== 0) return;
    const { ponto } = posicaoEvento(e);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
    }
    despachar({ tipo: "baixo", ponto, shift: e.shiftKey });
  };

  const aoPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const pan = panRef.current;
    if (pan && pan.pointerId === e.pointerId) {
      const escala = vistaRef.current.escala;
      const cx = pan.cx - (e.clientX - pan.x) / escala;
      const cy = pan.cy + (e.clientY - pan.y) / escala;
      vistaRef.current = { cx, cy, escala };
      agendar();
      return;
    }
    const { ponto } = posicaoEvento(e);
    despachar({ tipo: "mover", ponto, shift: e.shiftKey });
  };

  const aoPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const pan = panRef.current;
    if (pan && pan.pointerId === e.pointerId) {
      panRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
      }
      return;
    }
    if (e.button !== 0) return;
    const { ponto } = posicaoEvento(e);
    despachar({ tipo: "cima", ponto, shift: e.shiftKey });
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
    }
  };

  const aoPointerCancel = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (panRef.current?.pointerId === e.pointerId) panRef.current = null;
    despachar({ tipo: "cancelar", motivo: "pointercancel" });
  };

  const desenhar = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const p = propsAtuais.current;
    const tema = p.tema ?? "claro";
    const cores = coresCanvas(tema);
    const largura = tamRef.current.w;
    const altura = tamRef.current.h;
    const dpr = typeof window !== "undefined" ? Math.max(1, Math.min(4, window.devicePixelRatio || 1)) : 1;
    const pixelW = Math.max(1, Math.round(largura * dpr));
    const pixelH = Math.max(1, Math.round(altura * dpr));
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, largura, altura);
    ctx.fillStyle = cores.fundo;
    ctx.fillRect(0, 0, largura, altura);
    const vv = vistaRef.current;
    const vista: Vista2D = { cx: vv.cx, cy: vv.cy, escala: vv.escala, largura, altura };
    const estado = estadoRef.current;

    for (const camada of p.underlays ?? []) {
      if (!camada.visivel) continue;
      const op = Number.isFinite(camada.opacidade) ? clamp(camada.opacidade, 0, 1) : 1;
      if (op <= 0) continue;
      ctx.save();
      ctx.globalAlpha = op;
      camada.renderizar(ctx, vista);
      ctx.restore();
    }

    for (const fantasma of p.pavimentosFantasma ?? []) {
      if (!fantasma.visivel) continue;
      const op = Number.isFinite(fantasma.opacidade) ? clamp(fantasma.opacidade, 0, 1) : 1;
      if (op <= 0) continue;
      ctx.save();
      ctx.globalAlpha = op;
      if (fantasma.renderizar) {
        fantasma.renderizar(ctx, vista);
      } else if (fantasma.bbox) {
        const b = fantasma.bbox;
        const pa = paraTela(vista, { x: b.minX, y: b.minY });
        const pb = paraTela(vista, { x: b.maxX, y: b.maxY });
        const x = Math.min(pa.x, pb.x);

        const y = Math.min(pa.y, pb.y);
        const w = Math.abs(pb.x - pa.x);
        const h = Math.abs(pb.y - pa.y);
        ctx.strokeStyle = cores.textoSuave;
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);
        desenharRotuloCanvas(ctx, fantasma.nome ?? fantasma.pavimento, x + 4, y + 12, cores, "esquerda");
      }
      ctx.restore();
    }

    const grade = calcularGrade2D(vista);
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = cores.gradeFina;
    ctx.beginPath();
    for (let i = 0; i < grade.linhasX.length; i++) {
      const gx = grade.linhasX[i];
      if (!Number.isFinite(gx)) continue;
      const forte = Math.abs(gx - Math.round(gx / grade.passoForte) * grade.passoForte) < grade.passo * 0.5;
      if (forte) continue;
      const sx = largura / 2 + (gx - vista.cx) * vista.escala;
      if (!Number.isFinite(sx)) continue;
      const x = Math.round(sx) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, altura);
    }
    for (let i = 0; i < grade.linhasY.length; i++) {
      const gy = grade.linhasY[i];
      if (!Number.isFinite(gy)) continue;
      const forte = Math.abs(gy - Math.round(gy / grade.passoForte) * grade.passoForte) < grade.passo * 0.5;
      if (forte) continue;
      const sy = altura / 2 - (gy - vista.cy) * vista.escala;
      if (!Number.isFinite(sy)) continue;
      const y = Math.round(sy) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(largura, y);
    }
    ctx.stroke();
    ctx.strokeStyle = cores.gradeForte;
    ctx.beginPath();
    for (let i = 0; i < grade.linhasX.length; i++) {
      const gx = grade.linhasX[i];
      if (!Number.isFinite(gx)) continue;
      const forte = Math.abs(gx - Math.round(gx / grade.passoForte) * grade.passoForte) < grade.passo * 0.5;
      if (!forte) continue;
      const sx = largura / 2 + (gx - vista.cx) * vista.escala;
      if (!Number.isFinite(sx)) continue;
      const x = Math.round(sx) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, altura);
    }
    for (let i = 0; i < grade.linhasY.length; i++) {
      const gy = grade.linhasY[i];
      if (!Number.isFinite(gy)) continue;
      const forte = Math.abs(gy - Math.round(gy / grade.passoForte) * grade.passoForte) < grade.passo * 0.5;
      if (!forte) continue;
      const sy = altura / 2 - (gy - vista.cy) * vista.escala;
      if (!Number.isFinite(sy)) continue;
      const y = Math.round(sy) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(largura, y);
    }
    ctx.stroke();

    const origemTela = paraTela(vista, { x: 0, y: 0 });
    if (Number.isFinite(origemTela.x) && origemTela.x >= -2 && origemTela.x <= largura + 2) {
      ctx.strokeStyle = cores.eixoY;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(Math.round(origemTela.x) + 0.5, 0);
      ctx.lineTo(Math.round(origemTela.x) + 0.5, altura);
      ctx.stroke();
    }
    if (Number.isFinite(origemTela.y) && origemTela.y >= -2 && origemTela.y <= altura + 2) {
      ctx.strokeStyle = cores.eixoX;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, Math.round(origemTela.y) + 0.5);
      ctx.lineTo(largura, Math.round(origemTela.y) + 0.5);
      ctx.stroke();
    }
    ctx.restore();

    const selecionados = new Set(estado.selecionados);
    const entidades = p.entidades ?? [];
    const renderer = p.renderer;
    const arrasto = estado.arrasto;
    const escala = vista.escala;
    const margem = 40 / Math.max(escala, ESCALA_MIN);
    const mundoVisivel: BBox2D = {
      minX: vista.cx - largura / (2 * escala) - margem,
      minY: vista.cy - altura / (2 * escala) - margem,
      maxX: vista.cx + largura / (2 * escala) + margem,
      maxY: vista.cy + altura / (2 * escala) + margem,
    };
    for (let i = 0; i < entidades.length; i++) {
      const entidade = entidades[i];
      const id = renderer.id(entidade);
      const bbox = renderer.bbox(entidade);
      const desloc = arrasto && arrasto.ids.includes(id) ? arrasto.delta : null;
      if (!desloc && !bboxIntersecta(bbox, mundoVisivel)) continue;
      const estadoEntidade: EstadoRender2D = {
        zoom: vista.escala,
        tema,
        selecionado: selecionados.has(id),
        hover: estado.hover === id,
        arrastando: !!arrasto && arrasto.ativo && arrasto.ids.includes(id),
        vista,
      };
      ctx.save();
      if (desloc) {
        ctx.translate(desloc.x * escala, -desloc.y * escala);
      }
      renderer.desenhar(ctx, entidade, estadoEntidade);
      ctx.restore();
    }
    if (selecionados.size > 0) {
      ctx.save();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = cores.selecao;
      ctx.fillStyle = cores.handleFundo;
      for (let i = 0; i < entidades.length; i++) {
        const entidade = entidades[i];
        const id = renderer.id(entidade);
        if (!selecionados.has(id)) continue;
        const b = renderer.bbox(entidade);
        if (!Number.isFinite(b.minX) || !Number.isFinite(b.minY) || !Number.isFinite(b.maxX) || !Number.isFinite(b.maxY)) continue;
        const desloc = arrasto && arrasto.ids.includes(id) ? arrasto.delta : { x: 0, y: 0 };
        const pa = paraTela(vista, { x: b.minX + desloc.x, y: b.minY + desloc.y });
        const pb = paraTela(vista, { x: b.maxX + desloc.x, y: b.maxY + desloc.y });
        const left = Math.min(pa.x, pb.x);
        const right = Math.max(pa.x, pb.x);
        const top = Math.min(pa.y, pb.y);
        const bot = Math.max(pa.y, pb.y);
        const mx = (left + right) / 2;
        const my = (top + bot) / 2;
        const marcas = [
          [left, top],
          [mx, top],
          [right, top],
          [right, my],
          [right, bot],
          [mx, bot],
          [left, bot],
          [left, my],
        ];
        for (let k = 0; k < marcas.length; k++) {
          const hx = marcas[k][0];
          const hy = marcas[k][1];
          if (!Number.isFinite(hx) || !Number.isFinite(hy)) continue;
          ctx.fillRect(hx - 3, hy - 3, 6, 6);
          ctx.strokeRect(hx - 3, hy - 3, 6, 6);
        }
      }
      ctx.restore();
    }

    if (estado.trace && estado.trace.guias.length > 0) {
      const origemGuia = estado.trace.guias[0].origem;
      const os = paraTela(vista, origemGuia);
      if (Number.isFinite(os.x) && Number.isFinite(os.y)) {
        const comprimentoTela = Math.hypot(largura, altura) * 1.4;
        ctx.save();
        for (let i = 0; i < estado.trace.guias.length; i++) {
          const guia = estado.trace.guias[i];
          const rad = (guia.angulo * Math.PI) / 180;
          const gx = Math.cos(rad) * comprimentoTela;
          const gy = -Math.sin(rad) * comprimentoTela;
          ctx.strokeStyle = guia.ativo ? cores.guiaAtiva : guia.tipo === "ortogonal" ? cores.guiaOrto : cores.guiaPolar;
          ctx.globalAlpha = guia.ativo ? 0.95 : guia.tipo === "ortogonal" ? 0.45 : 0.22;
          ctx.lineWidth = guia.ativo ? 1.6 : 1;
          ctx.setLineDash(guia.tipo === "ortogonal" ? [7, 5] : [3, 5]);
          ctx.beginPath();
          if (guia.tipo === "ortogonal") {
            ctx.moveTo(os.x - gx, os.y - gy);
            ctx.lineTo(os.x + gx, os.y + gy);
          } else {
            ctx.moveTo(os.x, os.y);
            ctx.lineTo(os.x + gx, os.y + gy);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (estado.ferramenta === "ligar" && estado.ligacao) {
      const origem = estado.ligacao.origem;
      const destino = estado.ligacao.pendente
        ? estado.ligacao.pendente.ponto
        : estado.cota?.destino ?? estado.snap?.ponto ?? estado.cursor ?? null;
      if (destino) {
        const estadoPreview: EstadoRender2D = {
          zoom: vista.escala,
          tema,
          selecionado: false,
          hover: true,
          arrastando: false,
          vista,
        };
        if (renderer.desenharPreview) {
          renderer.desenharPreview(ctx, origem, destino, estadoPreview);
        } else {
          desenharPreviewPadrao(ctx, vista, origem, destino, cores);
        }
      }
    }

    if (estado.ferramenta === "colocar") {
      const alvo = estado.colocacao?.ponto ?? estado.snap?.ponto ?? estado.cursor;
      if (alvo) {
        const s = paraTela(vista, alvo);
        if (Number.isFinite(s.x) && Number.isFinite(s.y)) {
          ctx.save();
          ctx.strokeStyle = cores.acento;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(s.x, s.y, 9, 0, Math.PI * 2);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(s.x - 12, s.y);
          ctx.lineTo(s.x - 5, s.y);
          ctx.moveTo(s.x + 5, s.y);
          ctx.lineTo(s.x + 12, s.y);
          ctx.moveTo(s.x, s.y - 12);
          ctx.lineTo(s.x, s.y - 5);
          ctx.moveTo(s.x, s.y + 5);
          ctx.lineTo(s.x, s.y + 12);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    if (estado.snap && (estado.ferramenta === "colocar" || estado.ferramenta === "ligar")) {
      const s = paraTela(vista, estado.snap.ponto);
      desenharMarcadorSnap(ctx, s.x, s.y, estado.snap.tipo, cores);
    }

    if (estado.cota && estado.ferramenta !== "selecionar" && estado.ferramenta !== "mover") {
      const origemCota = paraTela(vista, estado.cota.origem);
      const destinoCota = paraTela(vista, estado.cota.destino);
      ctx.save();
      const dxc = destinoCota.x - origemCota.x;
      const dyc = destinoCota.y - origemCota.y;
      const distCota = Math.hypot(dxc, dyc);
      if (distCota > 12) {
        const nx = -dyc / distCota;
        const ny = dxc / distCota;
        const off = 26;
        const oa = { x: origemCota.x + nx * off, y: origemCota.y + ny * off };
        const ob = { x: destinoCota.x + nx * off, y: destinoCota.y + ny * off };
        ctx.strokeStyle = cores.acento;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(origemCota.x, origemCota.y);
        ctx.lineTo(oa.x, oa.y);
        ctx.moveTo(destinoCota.x, destinoCota.y);
        ctx.lineTo(ob.x, ob.y);
        ctx.moveTo(oa.x, oa.y);
        ctx.lineTo(ob.x, ob.y);
        ctx.stroke();
      }
      const texto = formatarDistancia(estado.cota.comprimento) + " · " + estado.cota.angulo.toFixed(1).replace(".", ",") + "°";
      const lx = clamp(destinoCota.x + 16, 80, largura - 80);
      const ly = clamp(destinoCota.y - 28, 12, altura - 12);
      desenharRotuloCanvas(ctx, texto, lx, ly, cores, "centro");
      ctx.restore();
    }

    if (estado.janela) {
      const a = paraTela(vista, estado.janela.inicio);
      const b = paraTela(vista, estado.janela.atual);
      if (Number.isFinite(a.x) && Number.isFinite(a.y) && Number.isFinite(b.x) && Number.isFinite(b.y)) {
        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        const w = Math.abs(b.x - a.x);
        const h = Math.abs(b.y - a.y);
        const contido = estado.janela.modo === "contido";
        ctx.save();
        ctx.fillStyle = contido ? cores.selecaoPreenche : cores.cruzandoPreenche;
        ctx.strokeStyle = contido ? cores.selecao : cores.cruzando;
        ctx.lineWidth = 1.4;
        ctx.setLineDash(contido ? [] : [6, 4]);
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        ctx.restore();
      }
    }
  };
  desenharRef.current = desenhar;

  const ferramentaAtual = props.ferramenta ?? "selecionar";
  const cursorClasse = espaco
    ? "cursor-grab"
    : ferramentaAtual === "colocar" || ferramentaAtual === "ligar"
      ? "cursor-crosshair"
      : ferramentaAtual === "mover"
        ? "cursor-move"
        : "cursor-default";

  return (
    <div
      ref={caixaRef}
      className={`relative h-full w-full select-none overflow-hidden ${props.className ?? ""}`}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        className={`block h-full w-full ${cursorClasse}`}
        style={{ width: "100%", height: "100%", display: "block", touchAction: "none" }}
        onPointerDown={aoPointerDown}
        onPointerMove={aoPointerMove}
        onPointerUp={aoPointerUp}
        onPointerCancel={aoPointerCancel}
      />
      <div className="pointer-events-none absolute left-2 top-2 flex gap-1 font-mono text-[11px]">
        <span className="border border-linha bg-painel px-1.5 text-texto-2">{ferramentaAtual}</span>
        <span className="border border-linha bg-painel px-1.5 text-texto-2">grade {formatarPasso(infoVista.passo)}</span>
        <span className="border border-linha bg-painel px-1.5 text-texto-2">zoom {infoVista.escala.toFixed(2)}</span>
      </div>
      <div className="pointer-events-none absolute bottom-2 left-2 text-[10px] text-texto-3">
        Esquerdo: desenhar · Meio/Espaço+arraste: mover · Roda: zoom · F: enquadrar · Esc: cancelar · Delete: apagar
      </div>
      <EntradaCoordenada
        aberta={digitando != null}
        textoInicial={digitando ?? ""}
        onAplicar={aplicarCoordenada}
        onFechar={() => {
          setDigitando(null);

          setErroCoord(null);
        }}
        dica="3 (na direção do cursor) · @2,0 · 4,3 · @5<30"
        erro={erroCoord}
      />
    </div>
  );
}

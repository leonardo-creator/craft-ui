/**
 * Renderer 2D de saneamento: poços de visita (PV) com círculo técnico, anel
 * concêntrico e leitura CT / CF / H; coletores com espessura proporcional ao
 * DN, seta de escoamento e cor semântica de lâmina; estação elevatória de
 * esgoto; lançamento (outfall) com triângulo de descarga; e sub-bacia
 * contribuinte com polígono opcional.
 */
import type { BBox2D, EstadoRender2D, Ponto2D, Renderer2D } from "./tipos";
import { bboxDePontos, paraTela } from "./tipos";

export interface BaseEntidadeSaneamento2D {
  id: string;
  nome?: string;
  /** Raio do símbolo em unidades de mundo (m); se omitido, derivado por tipo. */
  raio?: number;
}

export interface PvSaneamento2D extends BaseEntidadeSaneamento2D {
  tipo: "pv";
  x: number;
  y: number;
  cotaTampa: number;
  cotaFundo: number;
  diametroMm: number;
  /** Nível d'água na lâmina (%) — acima de 85% realça extravasamento. */
  laminaPct?: number;
  alertaExtravasamento?: boolean;
}

export interface ColetorSaneamento2D extends BaseEntidadeSaneamento2D {
  tipo: "coletor";
  de: Ponto2D;
  para: Ponto2D;
  dnMm: number;
  /** Declividade longitudinal em m/m (positiva no sentido de → para). */
  declividade: number;
  laminaPct?: number;
  vazaoLs?: number;
}

export interface ElevatoriaSaneamento2D extends BaseEntidadeSaneamento2D {
  tipo: "elevatoria";
  x: number;
  y: number;
  vazaoLs?: number;
  potenciaKw?: number;
  laminaPct?: number;
  alertaExtravasamento?: boolean;
}

export interface OutfallSaneamento2D extends BaseEntidadeSaneamento2D {
  tipo: "outfall";
  x: number;
  y: number;
  vazaoLs?: number;
  corpoReceptor?: string;
  cota?: number;
}

export interface BaciaSaneamento2D extends BaseEntidadeSaneamento2D {
  tipo: "bacia";
  x: number;
  y: number;
  poligono?: Ponto2D[];
  areaHa?: number;
  populacao?: number;
}

export type EntidadeSaneamento2D =
  | PvSaneamento2D
  | ColetorSaneamento2D
  | ElevatoriaSaneamento2D
  | OutfallSaneamento2D
  | BaciaSaneamento2D;

export type TipoEntidadeSaneamento2D = EntidadeSaneamento2D["tipo"];

const RAIO_ELEVATORIA = 1.5;
const RAIO_OUTFALL = 1.2;
const RAIO_BACIA = 4;
const LIMIAR_EXTRAVASAMENTO_PCT = 85;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function numero(valor: number | undefined, padrao: number): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : padrao;
}

function fmt(v: number, casas = 1): string {
  if (!Number.isFinite(v)) return "—";
  return v.toFixed(casas).replace(".", ",");
}

function partesRotulo(partes: Array<string | null | undefined>): string {
  return partes.filter((v): v is string => !!v && v.length > 0).join(" · ");
}

export function emExtravasamento(e: { alertaExtravasamento?: boolean; laminaPct?: number }): boolean {
  return (
    e.alertaExtravasamento === true ||
    (typeof e.laminaPct === "number" && Number.isFinite(e.laminaPct) && e.laminaPct > LIMIAR_EXTRAVASAMENTO_PCT)
  );
}

interface PaletaSaneamento {
  contorno: string;
  contornoSuave: string;
  preenchimento: string;
  destaque: string;
  halo: string;
  texto: string;
  fundoTexto: string;
  bordaTexto: string;
  tubo: string;
  tuboBorda: string;
  tuboBrilho: string;
  seta: string;
  agua: string;
  aguaFundo: string;
  sucesso: string;
  alerta: string;
  erro: string;
  erroFundo: string;
  erroHalo: string;
  baciaFundo: string;
  baciaBorda: string;
}

function paleta(estado: EstadoRender2D): PaletaSaneamento {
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
    contornoSuave: ativo ? destaque : escuro ? "#94a3b8" : "#64748b",
    preenchimento: escuro ? "#172554" : "#e0f2fe",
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
    tubo: escuro ? "#60a5fa" : "#1d4ed8",
    tuboBorda: escuro ? "#0f172a" : "#1e3a8a",
    tuboBrilho: escuro ? "rgba(226,232,240,0.55)" : "rgba(219,234,254,0.6)",
    seta: estado.selecionado ? (escuro ? "#f5d0fe" : "#1e40af") : escuro ? "#f8fafc" : "#eff6ff",
    agua: escuro ? "#7dd3fc" : "#0284c7",
    aguaFundo: escuro ? "rgba(14,165,233,0.35)" : "rgba(14,165,233,0.26)",
    sucesso: escuro ? "#34d399" : "#15803d",
    alerta: escuro ? "#fbbf24" : "#b45309",
    erro: escuro ? "#d63737" : "#dc2626",
    erroFundo: escuro ? "#2b1013" : "#fef2f2",
    erroHalo: escuro ? "rgba(214,55,55,0.32)" : "rgba(220,38,38,0.24)",
    baciaFundo: escuro ? "rgba(56,189,248,0.12)" : "rgba(14,165,233,0.12)",
    baciaBorda: escuro ? "#7dd3fc" : "#0369a1",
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

function profundidadePv(cotaTampa: number, cotaFundo: number): number {
  return Math.max(0, numero(cotaTampa, 0) - numero(cotaFundo, 0));
}

function raioMundo(e: EntidadeSaneamento2D): number {
  if (e.tipo === "coletor") return 0;
  if (e.raio != null) return clamp(numero(e.raio, 1), 0.01, 1e6);
  switch (e.tipo) {
    case "pv":
      return clamp(Math.max(0.25, numero(e.diametroMm, 600) / 2000), 0.25, 1e4);
    case "elevatoria":
      return RAIO_ELEVATORIA;
    case "outfall":
      return RAIO_OUTFALL;
    case "bacia":
      return RAIO_BACIA;
  }
}

function pontosPoligonoBacia(e: BaciaSaneamento2D): Ponto2D[] {
  if (!Array.isArray(e.poligono)) return [];
  return e.poligono.filter((p) => p != null && Number.isFinite(p.x) && Number.isFinite(p.y));
}

function pontosCardinais(x: number, y: number, r: number): Array<{ ponto: Ponto2D; tipo: "no" | "meio" }> {
  return [
    { ponto: { x: x + r, y }, tipo: "no" },
    { ponto: { x: x - r, y }, tipo: "no" },
    { ponto: { x, y: y + r }, tipo: "no" },
    { ponto: { x, y: y - r }, tipo: "no" },
  ];
}

function bboxDaEntidade(e: EntidadeSaneamento2D): BBox2D {
  switch (e.tipo) {
    case "coletor": {
      const margem = Math.max(0.25, numero(e.dnMm, 200) / 2000);
      return {
        minX: Math.min(e.de.x, e.para.x) - margem,
        minY: Math.min(e.de.y, e.para.y) - margem,
        maxX: Math.max(e.de.x, e.para.x) + margem,
        maxY: Math.max(e.de.y, e.para.y) + margem,
      };
    }
    case "bacia": {
      const pol = pontosPoligonoBacia(e);
      if (pol.length > 0) return bboxDePontos(pol);
      const r = raioMundo(e);
      return { minX: e.x - r, minY: e.y - r, maxX: e.x + r, maxY: e.y + r };
    }
    default: {
      const r = raioMundo(e);
      return { minX: e.x - r, minY: e.y - r, maxX: e.x + r, maxY: e.y + r };
    }
  }
}

function pontosSnapDaEntidade(e: EntidadeSaneamento2D): Array<{ ponto: Ponto2D; tipo: "no" | "meio" }> {
  switch (e.tipo) {
    case "coletor":
      return [
        { ponto: e.de, tipo: "no" },
        { ponto: e.para, tipo: "no" },
        {
          ponto: {
            x: e.de.x + (e.para.x - e.de.x) / 2,
            y: e.de.y + (e.para.y - e.de.y) / 2,
          },
          tipo: "meio",
        },
      ];
    case "bacia": {
      const centro = { ponto: { x: e.x, y: e.y }, tipo: "no" as const };
      const pol = pontosPoligonoBacia(e);
      if (pol.length > 0) {
        return [centro, ...pol.map((p) => ({ ponto: p, tipo: "no" as const }))];
      }
      return [centro, ...pontosCardinais(e.x, e.y, raioMundo(e))];
    }
    default: {
      const r = raioMundo(e);
      return [{ ponto: { x: e.x, y: e.y }, tipo: "no" }, ...pontosCardinais(e.x, e.y, r)];
    }
  }
}

function segmentosDaEntidade(e: EntidadeSaneamento2D): Array<[Ponto2D, Ponto2D]> {
  if (e.tipo === "coletor") return [[e.de, e.para]];
  if (e.tipo === "bacia") {
    const pol = pontosPoligonoBacia(e);
    if (pol.length < 2) return [];
    const segs: Array<[Ponto2D, Ponto2D]> = [];
    for (let i = 0; i < pol.length - 1; i++) segs.push([pol[i], pol[i + 1]]);
    if (pol.length >= 3) segs.push([pol[pol.length - 1], pol[0]]);
    return segs;
  }
  return [];
}

function centroDe(e: EntidadeSaneamento2D): Ponto2D {
  if (e.tipo === "coletor") {
    return {
      x: e.de.x + (e.para.x - e.de.x) / 2,
      y: e.de.y + (e.para.y - e.de.y) / 2,
    };
  }
  return { x: e.x, y: e.y };
}

function corLamina(laminaPct: number | undefined, p: PaletaSaneamento): string {
  if (typeof laminaPct !== "number" || !Number.isFinite(laminaPct)) return p.tubo;
  if (laminaPct > LIMIAR_EXTRAVASAMENTO_PCT) return p.erro;
  if (laminaPct > 50) return p.alerta;
  return p.sucesso;
}

function desenharPv(ctx: CanvasRenderingContext2D, e: PvSaneamento2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const r = clamp(raioMundo(e) * estado.zoom, 6, 26);
  const extravasando = emExtravasamento(e);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  if (ativo || extravasando) {
    desenharHaloCirculo(ctx, c.x, c.y, r + 8, extravasando ? p.erroHalo : p.halo);
  }

  ctx.save();

  // Círculo técnico externo do poço.
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fillStyle = extravasando ? p.erroFundo : p.preenchimento;
  ctx.fill();
  ctx.strokeStyle = extravasando ? p.erro : p.contorno;
  ctx.lineWidth = estado.selecionado ? 2.6 : 2;
  ctx.stroke();

  // Anel concêntrico.
  ctx.beginPath();
  ctx.arc(c.x, c.y, Math.max(2.5, r * 0.62), 0, Math.PI * 2);
  ctx.strokeStyle = extravasando ? p.erro : p.contornoSuave;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Marcas cardeais discretas.
  ctx.strokeStyle = extravasando ? p.erro : p.contornoSuave;
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(c.x + Math.cos(a) * r * 0.82, c.y + Math.sin(a) * r * 0.82);
    ctx.lineTo(c.x + Math.cos(a) * r * 1.06, c.y + Math.sin(a) * r * 1.06);
    ctx.stroke();
  }

  // Centro do poço.
  ctx.beginPath();
  ctx.arc(c.x, c.y, Math.max(1.6, r * 0.17), 0, Math.PI * 2);
  ctx.fillStyle = extravasando ? p.erro : p.destaque;
  ctx.fill();
  ctx.restore();

  if (extravasando) {
    const bx = c.x + r * 0.78;
    const by = c.y - r * 0.78;
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, 6, 0, Math.PI * 2);
    ctx.fillStyle = p.erro;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", bx, by + 0.5);
    ctx.restore();
  }

  const profundidade = profundidadePv(e.cotaTampa, e.cotaFundo);
  const rotulo = partesRotulo([
    e.nome,
    `CT ${fmt(numero(e.cotaTampa, 0), 2)}`,
    `CF ${fmt(numero(e.cotaFundo, 0), 2)}`,
    `H ${fmt(profundidade, 2)} m`,
  ]);
  if (rotulo) {
    ctx.save();
    ctx.translate(c.x, c.y + r + 16);
    desenharRotulo(ctx, rotulo, 0, 0, estado, "centro", extravasando ? p.erro : undefined);
    ctx.restore();
  }
}

function desenharColetor(ctx: CanvasRenderingContext2D, e: ColetorSaneamento2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const a = paraTela(estado.vista, e.de);
  const b = paraTela(estado.vista, e.para);
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const comp = Math.hypot(dx, dy);
  const dn = Math.max(0, numero(e.dnMm, 200));
  const espessura = clamp(1.5 + dn / 150, 2, 14);
  const cor = corLamina(e.laminaPct, p);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (estado.selecionado || estado.hover || estado.arrastando) {
    ctx.strokeStyle = p.halo;
    ctx.lineWidth = espessura + 10;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  ctx.strokeStyle = p.tuboBorda;
  ctx.lineWidth = espessura + 2.4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();

  ctx.strokeStyle = cor;
  ctx.lineWidth = espessura;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();

  ctx.strokeStyle = p.tuboBrilho;
  ctx.lineWidth = Math.max(0.7, espessura * 0.22);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();

  if (comp > 1e-6) {
    const ux = dx / comp;
    const uy = dy / comp;

    // Seta de escoamento a ~58% do trecho, apontando de de → para.
    if (comp >= 16) {
      const mx = a.x + dx * 0.58;
      const my = a.y + dy * 0.58;
      const tam = clamp(4.5 + espessura * 0.28, 5, 9);
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.fillStyle = p.seta;
      ctx.strokeStyle = p.tuboBorda;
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

    const rotulo = partesRotulo([
      e.nome,
      `DN ${fmt(dn, 0)}`,
      `i ${fmt(numero(e.declividade, 0), 4)} m/m`,
      e.vazaoLs != null ? `${fmt(e.vazaoLs, 1)} L/s` : null,
    ]);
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
        desenharRotulo(ctx, rotulo, 0, 0, estado, "centro", e.laminaPct != null && e.laminaPct > LIMIAR_EXTRAVASAMENTO_PCT ? p.erro : undefined);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2 - offset - 4);
        desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
        ctx.restore();
      }
    }
  }

  // Em seleção/hover, realça o trecho mesmo que comp < 16.
  if (ativo && comp > 1e-6) {
    ctx.strokeStyle = p.halo;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(a.x, a.y, 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function desenharElevatoria(ctx: CanvasRenderingContext2D, e: ElevatoriaSaneamento2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const r = clamp(raioMundo(e) * estado.zoom, 10, 32);
  const extravasando = emExtravasamento(e);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  if (ativo || extravasando) {
    desenharHaloCirculo(ctx, c.x, c.y, r + 8, extravasando ? p.erroHalo : p.halo);
  }

  ctx.save();
  ctx.translate(c.x, c.y);

  // Poço da estação elevatória.
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = extravasando ? p.erroFundo : p.preenchimento;
  ctx.fill();
  ctx.strokeStyle = extravasando ? p.erro : p.contorno;
  ctx.lineWidth = estado.selecionado ? 2.4 : 2;
  ctx.stroke();

  // Parede interna do poço.
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
  ctx.strokeStyle = p.contornoSuave;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Bomba: carcaça e rotor de 3 pás.
  const rb = r * 0.36;
  ctx.beginPath();
  ctx.arc(0, 0, rb, 0, Math.PI * 2);
  ctx.fillStyle = p.aguaFundo;
  ctx.fill();
  ctx.strokeStyle = p.agua;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.strokeStyle = p.agua;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * rb * 0.82, Math.sin(a) * rb * 0.82);
  }
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.8, rb * 0.3), 0, Math.PI * 2);
  ctx.fillStyle = p.agua;
  ctx.fill();

  // Tubulação de recalque saindo pelo quadrante superior direito.
  const x0 = rb * 0.72;
  const y0 = -rb * 0.72;
  const x1 = r * 0.95;
  const y1 = -r * 0.95;
  ctx.strokeStyle = p.contorno;
  ctx.fillStyle = p.agua;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(-Math.PI / 4);
  ctx.beginPath();
  ctx.moveTo(4.5, 0);
  ctx.lineTo(-2.5, -3);
  ctx.lineTo(-2.5, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();

  const rotulo = partesRotulo([
    e.nome ?? "EE",
    e.vazaoLs != null ? `${fmt(e.vazaoLs, 1)} L/s` : null,
    e.potenciaKw != null ? `${fmt(e.potenciaKw, 1)} kW` : null,
  ]);
  ctx.save();
  ctx.translate(c.x, c.y + r + 16);
  desenharRotulo(ctx, rotulo, 0, 0, estado, "centro", extravasando ? p.erro : undefined);
  ctx.restore();
}

function desenharOutfall(ctx: CanvasRenderingContext2D, e: OutfallSaneamento2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const r = clamp(raioMundo(e) * estado.zoom, 8, 24);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  if (ativo) {
    desenharHaloCirculo(ctx, c.x, c.y, r + 8, p.halo);
  }

  ctx.save();
  ctx.translate(c.x, c.y);

  // Triângulo de descarga apontando para o corpo receptor.
  ctx.beginPath();
  ctx.moveTo(0, r * 0.58);
  ctx.lineTo(r * 0.92, -r * 0.85);
  ctx.lineTo(-r * 0.92, -r * 0.85);
  ctx.closePath();
  ctx.fillStyle = p.aguaFundo;
  ctx.fill();
  ctx.strokeStyle = estado.selecionado ? p.contorno : p.contornoSuave;
  ctx.lineWidth = estado.selecionado ? 2.4 : 1.9;
  ctx.stroke();

  // Haste de chegada do coletor.
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.85);
  ctx.lineTo(0, -r * 1.35);
  ctx.strokeStyle = p.tubo;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Linhas d'água do lançamento.
  ctx.strokeStyle = p.agua;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 2; i++) {
    const y = r * (0.72 + i * 0.17);
    ctx.beginPath();
    for (let j = 0; j <= 12; j++) {
      const t = j / 12;
      const px = -r * 0.72 + t * r * 1.44;
      const py = y + Math.sin(t * Math.PI * 4) * 1.5;
      if (j === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.restore();

  const rotulo = partesRotulo([
    e.nome ?? "Lançamento",
    e.corpoReceptor,
    e.vazaoLs != null ? `${fmt(e.vazaoLs, 1)} L/s` : null,
    e.cota != null ? `cota ${fmt(e.cota, 2)} m` : null,
  ]);
  ctx.save();
  ctx.translate(c.x, c.y + r + 18);
  desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
  ctx.restore();
}

function desenharBacia(ctx: CanvasRenderingContext2D, e: BaciaSaneamento2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const pol = pontosPoligonoBacia(e);
  const ativo = estado.selecionado || estado.hover || estado.arrastando;

  if (pol.length > 0) {
    const tela = pol.map((ponto) => paraTela(estado.vista, ponto));
    if (tela.some((ponto) => !Number.isFinite(ponto.x) || !Number.isFinite(ponto.y))) return;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tela[0].x, tela[0].y);
    for (let i = 1; i < tela.length; i++) ctx.lineTo(tela[i].x, tela[i].y);
    if (tela.length >= 3) ctx.closePath();

    ctx.fillStyle = p.baciaFundo;
    if (tela.length >= 3) ctx.fill();

    if (ativo) {
      ctx.strokeStyle = p.halo;
      ctx.lineWidth = 7;
      ctx.stroke();
    }
    ctx.strokeStyle = estado.selecionado ? p.contorno : p.baciaBorda;
    ctx.lineWidth = estado.selecionado ? 2.4 : 1.6;
    ctx.setLineDash([7, 4]);
    ctx.stroke();
    ctx.restore();
  } else {
    const c = paraTela(estado.vista, { x: e.x, y: e.y });
    if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
    const r = clamp(raioMundo(e) * estado.zoom, 16, 120);
    if (ativo) desenharHaloCirculo(ctx, c.x, c.y, r + 8, p.halo);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fillStyle = p.baciaFundo;
    ctx.fill();
    ctx.strokeStyle = estado.selecionado ? p.contorno : p.baciaBorda;
    ctx.lineWidth = estado.selecionado ? 2.4 : 1.6;
    ctx.setLineDash([7, 4]);
    ctx.stroke();
    ctx.restore();
  }

  const centro = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(centro.x) || !Number.isFinite(centro.y)) return;
  const rotulo = partesRotulo([
    e.nome ?? "Sub-bacia",
    e.areaHa != null ? `${fmt(e.areaHa, 2)} ha` : null,
    e.populacao != null ? `${Math.round(e.populacao)} hab` : null,
  ]);
  ctx.save();
  ctx.translate(centro.x, centro.y);
  desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
  ctx.restore();
}

function desenharSaneamento(ctx: CanvasRenderingContext2D, entidade: EntidadeSaneamento2D, estado: EstadoRender2D): void {
  switch (entidade.tipo) {
    case "pv":
      desenharPv(ctx, entidade, estado);
      break;
    case "coletor":
      desenharColetor(ctx, entidade, estado);
      break;
    case "elevatoria":
      desenharElevatoria(ctx, entidade, estado);
      break;
    case "outfall":
      desenharOutfall(ctx, entidade, estado);
      break;
    case "bacia":
      desenharBacia(ctx, entidade, estado);
      break;
  }
}

function desenharPreviewSaneamento(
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

export const rendererSaneamento2D: Renderer2D<EntidadeSaneamento2D> = {
  id: (entidade) => entidade.id,
  bbox: bboxDaEntidade,
  pontosSnap: pontosSnapDaEntidade,
  segmentos: segmentosDaEntidade,
  desenhar: desenharSaneamento,
  desenharPreview: desenharPreviewSaneamento,
};

export const centroEntidadeSaneamento2D = centroDe;

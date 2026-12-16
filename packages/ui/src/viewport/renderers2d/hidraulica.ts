/**
 * Renderer 2D de rede hidráulica: reservatório (com nível), tanque, bomba
 * (rotor + seta de fluxo), válvula (registro/borboleta), tubulação com
 * espessura proporcional ao DN, seta direcional e rótulos sempre legíveis
 * (tamanho em px constante, com fundo próprio) em qualquer zoom.
 */
import type { BBox2D, EstadoRender2D, Ponto2D, Renderer2D } from "./tipos";
import { paraTela } from "./tipos";

export interface BaseEntidadeHidraulica2D {
  id: string;
  nome?: string;
  /** Cota em metros (opcional, só para rótulo). */
  cota?: number;
  /** Raio do símbolo em unidades de mundo (varia por tipo se omitido). */
  raio?: number;
}

export interface NoHidraulico2D extends BaseEntidadeHidraulica2D {
  tipo: "no";
  x: number;
  y: number;
  pressao?: number;
}

export interface Reservatorio2D extends BaseEntidadeHidraulica2D {
  tipo: "reservatorio";
  x: number;
  y: number;
  /** Nível d'água normalizado de 0 a 1. */
  nivel?: number;
}

export interface Tanque2D extends BaseEntidadeHidraulica2D {
  tipo: "tanque";
  x: number;
  y: number;
  nivel?: number;
}

export interface Bomba2D extends BaseEntidadeHidraulica2D {
  tipo: "bomba";
  x: number;
  y: number;
  /** Rotação do símbolo em graus (0 = fluxo para +x). */
  rotacao?: number;
  vazao?: number;
  pressao?: number;
  dn?: number;
}

export interface Valvula2D extends BaseEntidadeHidraulica2D {
  tipo: "valvula";
  x: number;
  y: number;
  tipoValvula?: "borboleta" | "registro";
  rotacao?: number;
  dn?: number;
  pressao?: number;
  vazao?: number;
}

export interface Tubulacao2D extends BaseEntidadeHidraulica2D {
  tipo: "tubulacao";
  a: Ponto2D;
  b: Ponto2D;
  dn?: number;
  pressao?: number;
  vazao?: number;
}

export type EntidadeHidraulica2D =
  | NoHidraulico2D
  | Reservatorio2D
  | Tanque2D
  | Bomba2D
  | Valvula2D
  | Tubulacao2D;

export type TipoEntidadeHidraulica2D = EntidadeHidraulica2D["tipo"];

const RAIO_NO = 0.4;
const RAIO_RESERVATORIO = 2;
const RAIO_TANQUE = 1.6;
const RAIO_BOMBA = 1;
const RAIO_VALVULA = 0.8;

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

interface Paleta {
  contorno: string;
  contornoSuave: string;
  preenchimento: string;
  agua: string;
  aguaFundo: string;
  destaque: string;
  halo: string;
  texto: string;
  fundoTexto: string;
  bordaTexto: string;
  tubo: string;
  tuboBorda: string;
  tuboBrilho: string;
  seta: string;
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
    contornoSuave: ativo ? destaque : escuro ? "#94a3b8" : "#64748b",
    preenchimento: escuro ? "#172554" : "#e0f2fe",
    agua: escuro ? "#7dd3fc" : "#0284c7",
    aguaFundo: escuro ? "rgba(14,165,233,0.35)" : "rgba(14,165,233,0.26)",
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
    tubo: estado.selecionado
      ? escuro
        ? "#c4b5fd"
        : "#2563eb"
      : escuro
        ? "#60a5fa"
        : "#1d4ed8",
    tuboBorda: escuro ? "#0f172a" : "#1e3a8a",
    tuboBrilho: escuro ? "rgba(226,232,240,0.55)" : "rgba(219,234,254,0.6)",
    seta: estado.selecionado ? (escuro ? "#f5d0fe" : "#1e40af") : escuro ? "#f8fafc" : "#eff6ff",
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

function desenharHalo(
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
  ctx.strokeStyle = cor;
  caminhoRetangulo(ctx, x - largura / 2, y - altura / 2, largura, altura, raio);
  ctx.fill();
  ctx.restore();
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

function partesRotulo(partes: Array<string | null | undefined>): string {
  return partes.filter((v): v is string => !!v && v.length > 0).join(" · ");
}

function rotuloEntidade(e: EntidadeHidraulica2D): string {
  switch (e.tipo) {
    case "tubulacao": {
      const partes: string[] = [];
      if (e.dn != null || (e.pressao == null && e.vazao == null)) partes.push(`DN ${e.dn ?? 100}`);
      if (e.pressao != null) partes.push(`${fmt(e.pressao)} bar`);
      if (e.vazao != null) partes.push(`${fmt(e.vazao)} L/s`);
      return partesRotulo(partes);
    }
    case "bomba": {
      const partes: string[] = [e.nome ?? "Bomba"];
      if (e.vazao != null) partes.push(`${fmt(e.vazao)} L/s`);
      if (e.pressao != null) partes.push(`${fmt(e.pressao)} bar`);
      if (e.dn != null) partes.push(`DN ${e.dn}`);
      return partesRotulo(partes);
    }
    case "valvula": {
      const nome = e.nome ?? (e.tipoValvula === "borboleta" ? "Válvula borboleta" : "Válvula registro");
      return partesRotulo([nome, e.dn != null ? `DN ${e.dn}` : null, e.pressao != null ? `${fmt(e.pressao)} bar` : null]);
    }
    case "reservatorio": {
      const nivel = e.nivel != null ? `${Math.round(clamp(numero(e.nivel, 0.7), 0, 1) * 100)}%` : null;
      return partesRotulo([e.nome ?? "Reservatório", nivel ? `nível ${nivel}` : null, e.cota != null ? `cota ${fmt(e.cota, 2)} m` : null]);
    }
    case "tanque": {
      const nivel = e.nivel != null ? `${Math.round(clamp(numero(e.nivel, 0.5), 0, 1) * 100)}%` : null;
      return partesRotulo([e.nome ?? "Tanque", nivel ? `nível ${nivel}` : null]);
    }
    default: {
      return partesRotulo([
        e.nome ?? e.id,
        e.cota != null ? `cota ${fmt(e.cota, 2)} m` : null,
        e.pressao != null ? `${fmt(e.pressao)} bar` : null,
      ]);
    }
  }
}

function centroDe(e: EntidadeHidraulica2D): Ponto2D {
  switch (e.tipo) {
    case "tubulacao":
      return { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 };
    default:
      return { x: e.x, y: e.y };
  }
}

function raioMundo(e: EntidadeHidraulica2D): number {
  switch (e.tipo) {
    case "no":
      return clamp(numero(e.raio, RAIO_NO), 0.01, 1e6);
    case "reservatorio":
      return clamp(numero(e.raio, RAIO_RESERVATORIO), 0.01, 1e6);
    case "tanque":
      return clamp(numero(e.raio, RAIO_TANQUE), 0.01, 1e6);
    case "bomba":
      return clamp(numero(e.raio, RAIO_BOMBA), 0.01, 1e6);
    case "valvula":
      return clamp(numero(e.raio, RAIO_VALVULA), 0.01, 1e6);
    case "tubulacao":
      return 0;
  }
}

function bboxDaEntidade(e: EntidadeHidraulica2D): BBox2D {
  if (e.tipo === "tubulacao") {
    const margem = Math.max(0.25, numero(e.dn, 100) / 2000);
    return {
      minX: Math.min(e.a.x, e.b.x) - margem,
      minY: Math.min(e.a.y, e.b.y) - margem,
      maxX: Math.max(e.a.x, e.b.x) + margem,
      maxY: Math.max(e.a.y, e.b.y) + margem,
    };
  }
  const r = raioMundo(e);
  return { minX: e.x - r, minY: e.y - r, maxX: e.x + r, maxY: e.y + r };
}

function pontosSnapDaEntidade(e: EntidadeHidraulica2D): Array<{ ponto: Ponto2D; tipo: "no" | "meio" }> {
  switch (e.tipo) {
    case "tubulacao":
      return [
        { ponto: e.a, tipo: "no" },
        { ponto: e.b, tipo: "no" },
        { ponto: { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 }, tipo: "meio" },
      ];
    case "no":
      return [{ ponto: { x: e.x, y: e.y }, tipo: "no" }];
    default: {
      const r = raioMundo(e);
      return [
        { ponto: { x: e.x, y: e.y }, tipo: "no" },
        { ponto: { x: e.x + r, y: e.y }, tipo: "no" },
        { ponto: { x: e.x - r, y: e.y }, tipo: "no" },
        { ponto: { x: e.x, y: e.y + r }, tipo: "no" },
        { ponto: { x: e.x, y: e.y - r }, tipo: "no" },
      ];
    }
  }
}

function segmentosDaEntidade(e: EntidadeHidraulica2D): Array<[Ponto2D, Ponto2D]> {
  return e.tipo === "tubulacao" ? [[e.a, e.b]] : [];
}

function desenharReservatorio(ctx: CanvasRenderingContext2D, e: Reservatorio2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const meiaL = clamp(raioMundo(e) * estado.zoom, 20, 72);
  const meiaA = meiaL * 0.68;
  const x0 = c.x - meiaL;
  const y0 = c.y - meiaA;
  const largura = meiaL * 2;
  const altura = meiaA * 2;

  if (estado.selecionado || estado.hover || estado.arrastando) {
    desenharHalo(ctx, c.x, c.y, largura + 16, altura + 16, p.halo, 8);
  }

  ctx.save();
  caminhoRetangulo(ctx, x0, y0, largura, altura, 4);
  ctx.fillStyle = p.preenchimento;
  ctx.fill();

  ctx.save();
  ctx.clip();
  const nivel = clamp(numero(e.nivel, 0.7), 0, 1);
  const superficie = y0 + altura - altura * nivel;
  ctx.fillStyle = p.aguaFundo;
  ctx.fillRect(x0, superficie, largura, y0 + altura - superficie);
  ctx.strokeStyle = p.agua;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const px = x0 + t * largura;
    const py = superficie + Math.sin(t * Math.PI * 4) * 2.1;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  caminhoRetangulo(ctx, x0, y0, largura, altura, 4);
  ctx.strokeStyle = p.contorno;
  ctx.lineWidth = estado.selecionado ? 2.6 : 2;
  ctx.stroke();

  // Símbolo de nível: triângulo apontando para a linha d'água.
  const nx = x0 + largura - 10;
  const ny = Math.max(y0 + 8, Math.min(y0 + altura - 8, superficie));
  ctx.fillStyle = p.agua;
  ctx.beginPath();
  ctx.moveTo(nx - 5, ny - 8);
  ctx.lineTo(nx + 5, ny - 8);
  ctx.lineTo(nx, ny);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const ty = y0 + altura * (0.72 + i * 0.1);
    ctx.strokeStyle = p.contornoSuave;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(nx - 2, ty);
    ctx.lineTo(nx + 7, ty);
    ctx.stroke();
  }

  // Pés/base discretos
  ctx.strokeStyle = p.contornoSuave;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x0 + 5, y0);
  ctx.lineTo(x0 + 5, y0 - 4);
  ctx.lineTo(x0 + largura - 5, y0 - 4);
  ctx.lineTo(x0 + largura - 5, y0);
  ctx.stroke();
  ctx.restore();

  const rotulo = rotuloEntidade(e);
  ctx.save();
  ctx.translate(c.x, c.y + meiaA + 16);
  desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
  ctx.restore();
}

function desenharTanque(ctx: CanvasRenderingContext2D, e: Tanque2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const r = clamp(raioMundo(e) * estado.zoom, 12, 46);

  if (estado.selecionado || estado.hover || estado.arrastando) {
    desenharHaloCirculo(ctx, c.x, c.y, r + 8, p.halo);
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fillStyle = p.preenchimento;
  ctx.fill();

  ctx.save();
  ctx.clip();
  const nivel = clamp(numero(e.nivel, 0.5), 0, 1);
  const superficie = c.y + r - 2 * r * nivel;
  ctx.fillStyle = p.aguaFundo;
  ctx.fillRect(c.x - r, superficie, r * 2, c.y + r - superficie);
  ctx.strokeStyle = p.agua;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const px = c.x - r + t * 2 * r;
    const py = superficie + Math.sin(t * Math.PI * 4) * 2;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = p.contorno;
  ctx.lineWidth = estado.selecionado ? 2.6 : 2;
  ctx.stroke();

  // Anel interno e símbolo de nível.
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = p.contornoSuave;
  ctx.lineWidth = 1;
  ctx.stroke();

  const nx = c.x + r - 8;
  const ny = Math.max(c.y - r + 7, Math.min(c.y + r - 7, superficie));
  ctx.fillStyle = p.agua;
  ctx.beginPath();
  ctx.moveTo(nx - 4, ny - 7);
  ctx.lineTo(nx + 4, ny - 7);
  ctx.lineTo(nx, ny);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.destaque;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(c.x, c.y + r + 15);
  desenharRotulo(ctx, rotuloEntidade(e), 0, 0, estado, "centro");
  ctx.restore();
}

function desenharBomba(ctx: CanvasRenderingContext2D, e: Bomba2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const r = clamp(raioMundo(e) * estado.zoom, 9, 30);
  const rot = (numero(e.rotacao, 0) * Math.PI) / 180;

  if (estado.selecionado || estado.hover || estado.arrastando) {
    desenharHaloCirculo(ctx, c.x, c.y, r + 8, p.halo);
  }

  ctx.save();
  ctx.translate(c.x, c.y);
  // Carcaça
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = p.preenchimento;
  ctx.fill();
  ctx.strokeStyle = p.contorno;
  ctx.lineWidth = estado.selecionado ? 2.4 : 2;
  ctx.stroke();

  // Rotor (3 pás) girando conforme rotação do símbolo
  ctx.save();
  ctx.rotate(rot);
  ctx.strokeStyle = p.contornoSuave;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const x1 = Math.cos(a) * r * 0.2;
    const y1 = Math.sin(a) * r * 0.2;
    const x2 = Math.cos(a) * r * 0.72;
    const y2 = Math.sin(a) * r * 0.72;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
  ctx.restore();

  // Cubo do rotor
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.2, r * 0.18), 0, Math.PI * 2);
  ctx.fillStyle = p.destaque;
  ctx.fill();

  // Seta de fluxo (direcional)
  ctx.rotate(rot);
  ctx.strokeStyle = p.agua;
  ctx.fillStyle = p.agua;
  ctx.lineWidth = 1.8;
  const inicioX = r * 0.85;
  const fimX = r * 1.45;
  ctx.beginPath();
  ctx.moveTo(inicioX, 0);
  ctx.lineTo(fimX, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(fimX + 4, 0);
  ctx.lineTo(fimX - 2, -3.5);
  ctx.lineTo(fimX - 2, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(c.x, c.y + r + 16);
  desenharRotulo(ctx, rotuloEntidade(e), 0, 0, estado, "centro");
  ctx.restore();
}

function desenharValvula(ctx: CanvasRenderingContext2D, e: Valvula2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const r = clamp(raioMundo(e) * estado.zoom, 7, 22);
  const rot = (numero(e.rotacao, 0) * Math.PI) / 180;
  const borboleta = e.tipoValvula === "borboleta";

  if (estado.selecionado || estado.hover || estado.arrastando) {
    desenharHaloCirculo(ctx, c.x, c.y, r + 7, p.halo);
  }

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(rot);
  ctx.strokeStyle = p.contorno;
  ctx.fillStyle = p.preenchimento;
  ctx.lineWidth = estado.selecionado ? 2.2 : 1.8;

  if (borboleta) {
    // Borboleta: disco inclinado dentro de um anel.
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = p.preenchimento;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, r * 0.62);
    ctx.lineTo(r * 0.78, -r * 0.62);
    ctx.strokeStyle = p.agua;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = p.contorno;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -r * 1.55, Math.max(2.4, r * 0.24), 0, Math.PI * 2);
    ctx.fillStyle = p.agua;
    ctx.fill();
    ctx.stroke();
  } else {
    // Registro: "gravata" (dois triângulos) com haste e volante.
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.68);
    ctx.lineTo(-r, r * 0.68);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r, -r * 0.68);
    ctx.lineTo(r, r * 0.68);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r * 1.35);
    ctx.lineTo(r * 0.65, -r * 1.35);
    ctx.strokeStyle = p.contorno;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, r * 0.2), 0, Math.PI * 2);
    ctx.fillStyle = p.agua;
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(c.x, c.y + r + 16);
  desenharRotulo(ctx, rotuloEntidade(e), 0, 0, estado, "centro");
  ctx.restore();
}

function desenharNo(ctx: CanvasRenderingContext2D, e: NoHidraulico2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const c = paraTela(estado.vista, { x: e.x, y: e.y });
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const r = clamp(raioMundo(e) * estado.zoom, 3.5, 10);

  if (estado.selecionado || estado.hover || estado.arrastando) {
    desenharHaloCirculo(ctx, c.x, c.y, r + 7, p.halo);
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fillStyle = p.preenchimento;
  ctx.fill();
  ctx.strokeStyle = p.contorno;
  ctx.lineWidth = estado.selecionado ? 2.4 : 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.x, c.y, Math.max(1.5, r * 0.36), 0, Math.PI * 2);
  ctx.fillStyle = p.destaque;
  ctx.fill();
  ctx.restore();

  if (e.nome) {
    ctx.save();
    ctx.translate(c.x, c.y + r + 14);
    desenharRotulo(ctx, rotuloEntidade(e), 0, 0, estado, "centro");
    ctx.restore();
  }
}

function desenharTubulacao(ctx: CanvasRenderingContext2D, e: Tubulacao2D, estado: EstadoRender2D): void {
  const p = paleta(estado);
  const a = paraTela(estado.vista, e.a);
  const b = paraTela(estado.vista, e.b);
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const comp = Math.hypot(dx, dy);
  const dn = numero(e.dn, 100);
  const espessura = clamp(1.5 + dn / 60, 1.5, 16);

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (estado.selecionado) {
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

  ctx.strokeStyle = p.tubo;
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
    // Seta de fluxo a ~58% do trecho, apontando de a → b.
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

    // Rótulo acompanha a direção do tubo e nunca fica de cabeça para baixo.
    const rotulo = rotuloEntidade(e);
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
        desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2 - offset - 4);
        desenharRotulo(ctx, rotulo, 0, 0, estado, "centro");
        ctx.restore();
      }
    }
  }
  ctx.restore();
}

function desenharHidraulica(ctx: CanvasRenderingContext2D, entidade: EntidadeHidraulica2D, estado: EstadoRender2D): void {
  switch (entidade.tipo) {
    case "reservatorio":
      desenharReservatorio(ctx, entidade, estado);
      break;
    case "tanque":
      desenharTanque(ctx, entidade, estado);
      break;
    case "bomba":
      desenharBomba(ctx, entidade, estado);
      break;
    case "valvula":
      desenharValvula(ctx, entidade, estado);
      break;
    case "no":
      desenharNo(ctx, entidade, estado);
      break;
    case "tubulacao":
      desenharTubulacao(ctx, entidade, estado);
      break;
  }
}

function desenharPreviewHidraulica(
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

export const rendererHidraulica2D: Renderer2D<EntidadeHidraulica2D> = {
  id: (entidade) => entidade.id,
  bbox: bboxDaEntidade,
  pontosSnap: pontosSnapDaEntidade,
  segmentos: segmentosDaEntidade,
  desenhar: desenharHidraulica,
  desenharPreview: desenharPreviewHidraulica,
};

export const centroEntidadeHidraulica2D = centroDe;

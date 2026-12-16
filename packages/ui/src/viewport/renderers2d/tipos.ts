/**
 * Tipos compartilhados pelo motor Canvas2DInfinito, pelo índice espacial e
 * pelos renderers 2D (ex.: hidráulica). Sem dependência de React/three.
 */

export interface Ponto2D {
  x: number;
  y: number;
}

export interface BBox2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export type TipoSnap2D = "no" | "meio" | "intersecao" | "perpendicular" | "grade";

export interface SnapResultado2D {
  ponto: Ponto2D;
  tipo: TipoSnap2D;
  /** id da entidade de referência, quando houver. */
  referencia?: string;
}

/** Câmera 2D: centro do mundo em (cx, cy), escala em px por unidade de mundo. */
export interface Vista2D {
  cx: number;
  cy: number;
  escala: number;
  /** Tamanho da área de desenho em px CSS (sem dpr). */
  largura: number;
  altura: number;
}

export type Tema2D = "claro" | "escuro";

/** Estado passado ao renderer para cada entidade desenhada. */
export interface EstadoRender2D {
  /** Escala atual em px por unidade de mundo (igual a vista.escala). */
  zoom: number;
  tema: Tema2D;
  selecionado: boolean;
  hover: boolean;
  arrastando: boolean;
  vista: Vista2D;
}

/** Camada de fundo georreferenciada (DXF, PDF ou imagem). */
export interface CamadaUnderlay {
  id: string;
  nome?: string;
  tipo: "dxf" | "pdf" | "imagem";
  bbox: BBox2D;
  opacidade: number;
  visivel: boolean;
  renderizar: (ctx: CanvasRenderingContext2D, vista: Vista2D) => void;
}

/** Pavimento de referência sobreposto (fantasma). */
export interface CamadaFantasma {
  id: string;
  nome?: string;
  /** Identificação do pavimento de referência (ex.: "Pav. tipo", "Cobertura"). */
  pavimento: string;
  bbox?: BBox2D;
  opacidade: number;
  visivel: boolean;
  renderizar?: (ctx: CanvasRenderingContext2D, vista: Vista2D) => void;
}

/** Renderer plugável: transforma uma entidade de domínio em geometria e desenho. */
export interface Renderer2D<T> {
  id: (entidade: T) => string;
  bbox: (entidade: T) => BBox2D;
  pontosSnap: (entidade: T) => Array<{ ponto: Ponto2D; tipo: "no" | "meio" }>;
  segmentos?: (entidade: T) => Array<[Ponto2D, Ponto2D]>;
  desenhar: (ctx: CanvasRenderingContext2D, entidade: T, estado: EstadoRender2D) => void;
  desenharPreview?: (
    ctx: CanvasRenderingContext2D,
    origem: Ponto2D,
    destino: Ponto2D,
    estado: EstadoRender2D,
  ) => void;
}

/**
 * Converte mundo → tela subtraindo a câmera ANTES de multiplicar pela escala.
 * É isso que mantém precisão total em UTM (ex.: x = 500000, y = 7500000)
 * mesmo com zoom extremo.
 */
export function paraTela(vista: Vista2D, p: Ponto2D): Ponto2D {
  return {
    x: vista.largura / 2 + (p.x - vista.cx) * vista.escala,
    y: vista.altura / 2 - (p.y - vista.cy) * vista.escala,
  };
}

/** Converte tela (px CSS) → mundo. Inversa exata de `paraTela`. */
export function paraMundo(vista: Vista2D, px: number, py: number): Ponto2D {
  return {
    x: vista.cx + (px - vista.largura / 2) / vista.escala,
    y: vista.cy - (py - vista.altura / 2) / vista.escala,
  };
}

export function bboxDePontos(pontos: readonly Ponto2D[]): BBox2D {
  if (pontos.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pontos) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

export function expandirBBox(b: BBox2D, margem: number): BBox2D {
  const m = Number.isFinite(margem) && margem > 0 ? margem : 0;
  return { minX: b.minX - m, minY: b.minY - m, maxX: b.maxX + m, maxY: b.maxY + m };
}

export function bboxIntersecta(a: BBox2D, b: BBox2D): boolean {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

export function bboxContem(externo: BBox2D, interno: BBox2D): boolean {
  return (
    interno.minX >= externo.minX &&
    interno.maxX <= externo.maxX &&
    interno.minY >= externo.minY &&
    interno.maxY <= externo.maxY
  );
}

export function pontoEmBBox(p: Ponto2D, b: BBox2D, margem = 0): boolean {
  return p.x >= b.minX - margem && p.x <= b.maxX + margem && p.y >= b.minY - margem && p.y <= b.maxY + margem;
}

/**
 * Tipos do motor compartilhado de input 3D CAD (@craft/ui).
 * Zero dependência de Three.js — funciona tanto em viewports WebGL/Three.js
 * quanto em projeções axonométricas SVG (ex.: MefCraft).
 */

export interface Ponto3D {
  x: number;
  y: number;
  z: number;
}

export interface Ponto2D {
  x: number;
  y: number;
}

export interface NoCadInput {
  id: number;
  x: number;
  y: number;
  z: number;
}

export interface BarraCadInput {
  id: number;
  no_i: number;
  no_j: number;
}

export type Eixo3D = "x" | "y" | "z";

export type PlanoCad = "xy" | "xz" | "yz";

export type TipoOsnap =
  | "endpoint"
  | "midpoint"
  | "intersection"
  | "perpendicular"
  | "on-member"
  | "axis-track"
  | "grid"
  | "free";

export interface ConfigOsnap {
  endpoint: boolean;
  midpoint: boolean;
  intersection: boolean;
  perpendicular: boolean;
  onMember: boolean;
  axisTrack: boolean;
  grid: boolean;
  autoSubdividir: boolean;
  /** Passo da grade em metros (null = livre / sem snap de grade). */
  passoGrade: number | null;
}

export const CONFIG_OSNAP_PADRAO: ConfigOsnap = {
  endpoint: true,
  midpoint: true,
  intersection: true,
  perpendicular: true,
  onMember: true,
  axisTrack: true,
  grid: true,
  autoSubdividir: true,
  passoGrade: 0.5,
};

export interface GuiaAlinhamento {
  eixo: Eixo3D;
  de: Ponto3D;
  ate: Ponto3D;
  noId?: number;
  /** Verdadeiro quando o eixo está travado explicitamente pelo usuário (X/Y/Z/Shift). */
  travado?: boolean;
}

export interface GradeModeloCad {
  eixosX: number[];
  eixosY: number[];
  niveisZ: number[];
}

export interface ResultadoSnap3D {
  ponto: Ponto3D;
  tela: Ponto2D;
  tipo: TipoOsnap;
  rotulo: string;
  distPx: number;
  noId?: number;
  barraId?: number;
  /** Parâmetro t ∈ (0, 1) ao longo da barra (para midpoint / perpendicular / on-member). */
  barraT?: number;
  eixoInferido?: Eixo3D | null;
  guiasAlinhamento: GuiaAlinhamento[];
}

export type ModoEntradaDinamica = "comprimento" | "dx" | "dy" | "dz";

export const CORES_EIXO_3D: Record<Eixo3D, string> = {
  x: "#ef4444",
  y: "#22c55e",
  z: "#38bdf8",
};

export const CORES_OSNAP: Record<TipoOsnap, string> = {
  endpoint: "#22c55e",
  midpoint: "#06b6d4",
  intersection: "#eab308",
  perpendicular: "#a855f7",
  "on-member": "#f97316",
  "axis-track": "#38bdf8",
  grid: "#94a3b8",
  free: "#cbd5e1",
};

export const ROTULOS_OSNAP: Record<TipoOsnap, string> = {
  endpoint: "NÓ",
  midpoint: "MEIO",
  intersection: "INTER",
  perpendicular: "PERP",
  "on-member": "BARRA",
  "axis-track": "GUIA",
  grid: "GRADE",
  free: "LIVRE",
};

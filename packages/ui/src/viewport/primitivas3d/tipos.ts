import type { Vec3 } from "../geometria";

export type TipoEntidadeHidraulica = "no" | "tubulacao" | "reservatorio" | "tanque" | "bomba" | "valvula";

export interface NoHidraulico {
  id: string;
  tipo: "no";
  nome?: string;
  posicao: Vec3;
  raio?: number;
}

export interface TubulacaoHidraulica {
  id: string;
  tipo: "tubulacao";
  nome?: string;
  de: Vec3;
  para: Vec3;
  diametro?: number;
  cor?: string;
}

export interface ReservatorioHidraulico {
  id: string;
  tipo: "reservatorio";
  nome?: string;
  posicao: Vec3;
  raio?: number;
  altura?: number;
  nivelAgua?: number;
}

export interface TanqueHidraulico {
  id: string;
  tipo: "tanque";
  nome?: string;
  posicao: Vec3;
  forma?: "cilindrico" | "retangular";
  raio?: number;
  largura?: number;
  profundidade?: number;
  altura?: number;
  nivelAgua?: number;
}

export interface BombaHidraulica {
  id: string;
  tipo: "bomba";
  nome?: string;
  posicao: Vec3;
  escala?: number;
  rotacao?: Vec3;
}

export interface ValvulaHidraulica {
  id: string;
  tipo: "valvula";
  nome?: string;
  posicao: Vec3;
  escala?: number;
  rotacao?: Vec3;
}

export type Entidade3DHidraulica =
  | NoHidraulico
  | TubulacaoHidraulica
  | ReservatorioHidraulico
  | TanqueHidraulico
  | BombaHidraulica
  | ValvulaHidraulica;

export function posicaoEntidade3D(entidade: Entidade3DHidraulica): Vec3 {
  if (entidade.tipo === "tubulacao") {
    return [
      (entidade.de[0] + entidade.para[0]) / 2,
      (entidade.de[1] + entidade.para[1]) / 2,
      (entidade.de[2] + entidade.para[2]) / 2,
    ];
  }
  return entidade.posicao;
}

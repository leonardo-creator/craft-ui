/**
 * Primitivas 3D de MEF e aço estrutural (R3F + PBR): perfis metálicos com
 * seção extrudada real (I, H, U, L, tubular e retangular), placas/cascas com
 * cor por mapa de tensão, apoios 3D (pirâmide, roletes e bloco de engaste),
 * setas de carga 3D, diagramas de esforços N/V/M e deformada amplificada.
 * Aço metálico com metalness 0.45 e roughness 0.35.
 */
import { createElement as h, type ReactElement } from "react";
import * as THREE from "three";
import type { Vec3 } from "../geometria";
import type { Ponto2D } from "../renderers2d/tipos";
import { corMapaCalor } from "../renderers2d/mef";

export { corMapaCalor, rgbMapaCalor } from "../renderers2d/mef";

type Elem = ReactElement;
type Props = Record<string, unknown>;
const el = h as unknown as (tipo: string, props?: Props | null, ...filhos: Elem[]) => Elem;

const EPS = 1e-9;

function numero(valor: number | undefined, padrao: number): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : padrao;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function vec3Valido(v: Vec3 | undefined | null): v is Vec3 {
  return (
    Array.isArray(v) &&
    v.length >= 3 &&
    Number.isFinite(v[0]) &&
    Number.isFinite(v[1]) &&
    Number.isFinite(v[2])
  );
}

function vec3Seguro(v: Vec3 | undefined | null): Vec3 {
  if (!vec3Valido(v)) return [0, 0, 0];
  return [v[0], v[1], v[2]];
}

// ---------------------------------------------------------------------------
// Perfis metálicos — contorno 2D real para extrusão
// ---------------------------------------------------------------------------

export type TipoPerfilMetalico = "I" | "H" | "U" | "L" | "tubular" | "retangular";

export interface EspecificacaoPerfilMetalico {
  tipo: TipoPerfilMetalico;
  /** Altura total da seção. */
  h: number;
  /** Largura total (mesas/banzos). */
  b: number;
  /** Espessura da alma. */
  tw: number;
  /** Espessura das mesas. */
  tf: number;
}

interface DimensoesPerfil {
  altura: number;
  largura: number;
  alma: number;
  mesa: number;
}

function positivo(v: number, padrao: number): number {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : padrao;
}

function dimensoesPerfil(h: number, b: number, tw: number, tf: number): DimensoesPerfil {
  const altura = positivo(h, 200);
  const largura = positivo(b, altura * 0.5);
  const menor = Math.min(altura, largura);
  const alma = clamp(positivo(tw, menor * 0.05), menor * 0.001, menor * 0.45);
  const mesa = clamp(
    positivo(tf, menor * 0.07),
    menor * 0.001,
    Math.min(altura * 0.45, largura * 0.45),
  );
  return { altura, largura, alma, mesa };
}

/**
 * Pontos 2D (plano da seção, centrado na origem) do contorno externo real de
 * um perfil metálico. Poligonal fechada em sentido anti-horário (área > 0),
 * pronta para `THREE.Shape` + extrusão. Nunca retorna NaN.
 */
export function gerarContornoPerfilMetalico(
  tipo: TipoPerfilMetalico,
  h: number,
  b: number,
  tw: number,
  tf: number,
): Ponto2D[] {
  const { altura, largura, alma, mesa } = dimensoesPerfil(h, b, tw, tf);
  const hh = altura / 2;
  const bb = largura / 2;

  switch (tipo) {
    case "I":
    case "H": {
      const hw = alma / 2;
      const yInf = -hh + mesa;
      const ySup = hh - mesa;
      return [
        { x: -bb, y: -hh },
        { x: bb, y: -hh },
        { x: bb, y: yInf },
        { x: hw, y: yInf },
        { x: hw, y: ySup },
        { x: bb, y: ySup },
        { x: bb, y: hh },
        { x: -bb, y: hh },
        { x: -bb, y: ySup },
        { x: -hw, y: ySup },
        { x: -hw, y: yInf },
        { x: -bb, y: yInf },
      ];
    }
    case "U": {
      const xInterno = -bb + alma;
      return [
        { x: -bb, y: -hh },
        { x: bb, y: -hh },
        { x: bb, y: -hh + mesa },
        { x: xInterno, y: -hh + mesa },
        { x: xInterno, y: hh - mesa },
        { x: bb, y: hh - mesa },
        { x: bb, y: hh },
        { x: -bb, y: hh },
      ];
    }
    case "L": {
      const xInterno = -bb + alma;
      return [
        { x: -bb, y: -hh },
        { x: bb, y: -hh },
        { x: bb, y: -hh + mesa },
        { x: xInterno, y: -hh + mesa },
        { x: xInterno, y: hh },
        { x: -bb, y: hh },
      ];
    }
    case "tubular": {
      const pontos: Ponto2D[] = [];
      const n = 32;
      for (let i = 0; i < n; i++) {
        const angulo = (i / n) * Math.PI * 2;
        pontos.push({ x: Math.cos(angulo) * bb, y: Math.sin(angulo) * hh });
      }
      return pontos;
    }
    case "retangular":
    default:
      return [
        { x: -bb, y: -hh },
        { x: bb, y: -hh },
        { x: bb, y: hh },
        { x: -bb, y: hh },
      ];
  }
}

/** Cria a `THREE.Shape` (com furo no caso tubular) para extrusão da seção. */
export function criarFormaPerfilMetalico(perfil: EspecificacaoPerfilMetalico): THREE.Shape {
  const dimensoes = dimensoesPerfil(perfil.h, perfil.b, perfil.tw, perfil.tf);
  const contorno = gerarContornoPerfilMetalico(
    perfil.tipo,
    dimensoes.altura,
    dimensoes.largura,
    dimensoes.alma,
    dimensoes.mesa,
  );
  const forma = new THREE.Shape();
  if (contorno.length > 0) {
    forma.moveTo(contorno[0].x, contorno[0].y);
    for (let i = 1; i < contorno.length; i++) forma.lineTo(contorno[i].x, contorno[i].y);
    forma.closePath();
  }
  if (perfil.tipo === "tubular") {
    const rx = Math.max(dimensoes.largura * 0.01, dimensoes.largura / 2 - dimensoes.alma);
    const ry = Math.max(dimensoes.altura * 0.01, dimensoes.altura / 2 - dimensoes.alma);
    const furo = new THREE.Path();
    const n = 24;
    for (let i = 0; i < n; i++) {
      const angulo = (i / n) * Math.PI * 2;
      const px = Math.cos(angulo) * rx;
      const py = Math.sin(angulo) * ry;
      if (i === 0) furo.moveTo(px, py);
      else furo.lineTo(px, py);
    }
    furo.closePath();
    forma.holes.push(furo);
  }
  return forma;
}

const PERFIS_PADRAO: Record<TipoPerfilMetalico, EspecificacaoPerfilMetalico> = {
  I: { tipo: "I", h: 0.3, b: 0.15, tw: 0.0075, tf: 0.012 },
  H: { tipo: "H", h: 0.3, b: 0.3, tw: 0.01, tf: 0.015 },
  U: { tipo: "U", h: 0.3, b: 0.1, tw: 0.009, tf: 0.0135 },
  L: { tipo: "L", h: 0.2, b: 0.2, tw: 0.016, tf: 0.016 },
  tubular: { tipo: "tubular", h: 0.2, b: 0.2, tw: 0.008, tf: 0.008 },
  retangular: { tipo: "retangular", h: 0.2, b: 0.1, tw: 0.006, tf: 0.006 },
};

function tipoPerfilDeTexto(texto: string): TipoPerfilMetalico {
  const t = texto.toUpperCase();
  if (t.includes("TUB") || t.includes("CHS") || t.includes("RHS")) return "tubular";
  if (t.includes("RET") || t.includes("QUADR") || t.includes("BARRA")) return "retangular";
  const compacto = t.replace(/[^A-Z]/g, "");
  if (compacto.startsWith("U")) return "U";
  if (compacto.startsWith("L") || t.includes("ABAS")) return "L";
  if (
    compacto.startsWith("HE") ||
    compacto.startsWith("HP") ||
    compacto.startsWith("W") ||
    compacto.startsWith("H")
  ) {
    return "H";
  }
  return "I";
}

export type PerfilBarraMef3D = string | EspecificacaoPerfilMetalico;

/**
 * Resolve um nome de perfil ("HEA 200", "I 200x100x6x10", "TUB 200x8") ou uma
 * especificação explícita para dimensões de seção válidas. Nomes com números
 * são interpretados em mm e convertidos para metros; objeto é usado como está.
 */
export function resolverPerfilMetalico(perfil: PerfilBarraMef3D | undefined): EspecificacaoPerfilMetalico {
  if (perfil && typeof perfil === "object") {
    const tipo = typeof perfil.tipo === "string" && perfil.tipo in PERFIS_PADRAO ? perfil.tipo : "I";
    const base = PERFIS_PADRAO[tipo];
    return {
      tipo,
      h: positivo(perfil.h, base.h),
      b: positivo(perfil.b, base.b),
      tw: positivo(perfil.tw, base.tw),
      tf: positivo(perfil.tf, base.tf),
    };
  }
  const texto = typeof perfil === "string" ? perfil.trim() : "";
  if (!texto) return { ...PERFIS_PADRAO.H };
  const tipo = tipoPerfilDeTexto(texto);
  const base = PERFIS_PADRAO[tipo];
  const numeros = (texto.match(/\d+(?:[.,]\d+)?/g) ?? [])
    .map((s) => Number(s.replace(",", ".")))
    .filter((n) => Number.isFinite(n) && n > 0);

  if (tipo === "tubular") {
    if (numeros.length >= 2) {
      const d = numeros[0] / 1000;
      const parede = numeros[1] / 1000;
      return {
        tipo,
        h: positivo(d, base.h),
        b: positivo(d, base.b),
        tw: positivo(parede, base.tw),
        tf: positivo(parede, base.tf),
      };
    }
    if (numeros.length === 1) {
      const fator = numeros[0] / 1000 / base.h;
      return {
        tipo,
        h: base.h * fator,
        b: base.b * fator,
        tw: base.tw * fator,
        tf: base.tf * fator,
      };
    }
    return { ...base };
  }

  if (numeros.length >= 4) {
    return {
      tipo,
      h: numeros[0] / 1000,
      b: numeros[1] / 1000,
      tw: numeros[2] / 1000,
      tf: numeros[3] / 1000,
    };
  }
  if (numeros.length === 3) {
    const fator = numeros[0] / 1000 / base.h;
    return {
      tipo,
      h: numeros[0] / 1000,
      b: numeros[1] / 1000,
      tw: numeros[2] / 1000,
      tf: base.tf * fator,
    };
  }
  if (numeros.length === 2) {
    const h = numeros[0] / 1000;
    const fator = h / base.h;
    return {
      tipo,
      h,
      b: numeros[1] / 1000,
      tw: base.tw * fator,
      tf: base.tf * fator,
    };
  }
  if (numeros.length === 1) {
    const h = numeros[0] / 1000;
    const fator = h / base.h;
    return {
      tipo,
      h,
      b: positivo(base.b * fator, base.b),
      tw: positivo(base.tw * fator, base.tw),
      tf: positivo(base.tf * fator, base.tf),
    };
  }
  return { ...base };
}

// ---------------------------------------------------------------------------
// Entidades 3D
// ---------------------------------------------------------------------------

export type TipoApoioMef3D = "livre" | "fixo" | "movel" | "engaste";

export interface NoMef3D {
  id: string;
  tipo: "no";
  nome?: string;
  posicao?: Vec3;
  x?: number;
  y?: number;
  z?: number;
  apoio?: TipoApoioMef3D;
  deslocamento?: Vec3;
}

export interface EsforcosBarraMef3D {
  n?: number[];
  v?: number[];
  m?: number[];
}

export interface BarraMef3D {
  id: string;
  tipo: "barra";
  nome?: string;
  de: Vec3;
  para: Vec3;
  perfil: PerfilBarraMef3D;
  esforco?: string | number;
  taxaUtilizacao?: number;
  esforcos?: EsforcosBarraMef3D;
  deslocamentoDe?: Vec3;
  deslocamentoPara?: Vec3;
}

export interface ShellMef3D {
  id: string;
  tipo: "shell";
  nome?: string;
  nos: Vec3[];
  valorMapa?: number;
  espessura?: number;
}

export interface CargaMef3D {
  id: string;
  tipo: "nodal" | "distribuida";
  nome?: string;
  posicao?: Vec3;
  x?: number;
  y?: number;
  z?: number;
  de?: Vec3;
  para?: Vec3;
  fx: number;
  fy: number;
  fz?: number;
  valor?: number;
}

export type EntidadeMef3D = NoMef3D | BarraMef3D | ShellMef3D | CargaMef3D;
export type TipoEntidadeMef3D = EntidadeMef3D["tipo"];
export type TipoDiagramaMef3D = "N" | "V" | "M";

export function posicaoNoMef3D(no: NoMef3D): Vec3 {
  if (vec3Valido(no.posicao)) return [no.posicao[0], no.posicao[1], no.posicao[2]];
  return [numero(no.x, 0), numero(no.y, 0), numero(no.z, 0)];
}

export interface GeometriaDeformadaBarra3D {
  de: Vec3;
  para: Vec3;
  meio: Vec3;
  comprimento: number;
}

/** Aplica o deslocamento nodal amplificado por `fator` a um ponto. */
export function pontoDeformada3D(
  posicao: Vec3,
  deslocamento: Vec3 | undefined | null,
  fator = 1,
): Vec3 {
  const p = vec3Seguro(posicao);
  const f = typeof fator === "number" && Number.isFinite(fator) ? fator : 1;
  if (!vec3Valido(deslocamento)) return [p[0], p[1], p[2]];
  return [
    p[0] + deslocamento[0] * f,
    p[1] + deslocamento[1] * f,
    p[2] + deslocamento[2] * f,
  ];
}

/** Extremos, centro e comprimento da barra na configuração deformada. */
export function geometriaDeformadaBarra3D(
  de: Vec3,
  para: Vec3,
  deslocamentoDe?: Vec3 | null,
  deslocamentoPara?: Vec3 | null,
  fator = 1,
): GeometriaDeformadaBarra3D {
  const a = pontoDeformada3D(de, deslocamentoDe, fator);
  const b = pontoDeformada3D(para, deslocamentoPara, fator);
  const comprimentoBruto = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const comprimento = Number.isFinite(comprimentoBruto) ? comprimentoBruto : 0;
  return {
    de: a,
    para: b,
    meio: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    comprimento,
  };
}

function direcaoPerpendicular(a: Vec3, b: Vec3, direcao?: Vec3): Vec3 {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const comp = Math.hypot(dx, dy, dz);

  let d: Vec3 | null = null;
  if (vec3Valido(direcao) && Math.hypot(direcao[0], direcao[1], direcao[2]) > EPS) {
    d = [direcao[0], direcao[1], direcao[2]];
  }
  if (d) {
    const dl = Math.hypot(d[0], d[1], d[2]);
    if (comp > EPS) {
      const projecao = (d[0] * dx + d[1] * dy + d[2] * dz) / (comp * comp);
      const px = d[0] - dx * projecao;
      const py = d[1] - dy * projecao;
      const pz = d[2] - dz * projecao;
      const pl = Math.hypot(px, py, pz);
      if (pl > EPS) return [px / pl, py / pl, pz / pl];
    } else {
      return [d[0] / dl, d[1] / dl, d[2] / dl];
    }
  }

  if (comp > EPS) {
    const ux = dx / comp;
    const uy = dy / comp;
    const uz = dz / comp;
    const candidato: Vec3 = Math.abs(uz) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const dot = candidato[0] * ux + candidato[1] * uy + candidato[2] * uz;
    const px = candidato[0] - ux * dot;
    const py = candidato[1] - uy * dot;
    const pz = candidato[2] - uz * dot;
    const pl = Math.hypot(px, py, pz);
    if (pl > EPS) return [px / pl, py / pl, pz / pl];
  }
  return [0, 0, 1];
}

export interface OpcoesDiagrama3D {
  escala?: number;
  direcao?: Vec3;
}

/**
 * Poligonal 3D do diagrama de esforços ao longo da barra: os valores são
 * distribuídos uniformemente de `de` a `para` e deslocados perpendicularmente
 * ao eixo pela `escala` (unidades de mundo por unidade de esforço).
 */
export function geometriaDiagrama3D(
  de: Vec3,
  para: Vec3,
  valores: readonly number[],
  opcoes: OpcoesDiagrama3D = {},
): Vec3[] {
  const a = vec3Seguro(de);
  const b = vec3Seguro(para);
  const n = Array.isArray(valores) ? valores.length : 0;
  if (n === 0) return [];
  const escala =
    typeof opcoes.escala === "number" && Number.isFinite(opcoes.escala) ? opcoes.escala : 1;
  const dir = direcaoPerpendicular(a, b, opcoes.direcao);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const pontos: Vec3[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const bruto = valores[i];
    const valor = typeof bruto === "number" && Number.isFinite(bruto) ? bruto : 0;
    const off = valor * escala;
    pontos[i] = [
      a[0] + dx * t + dir[0] * off,
      a[1] + dy * t + dir[1] * off,
      a[2] + dz * t + dir[2] * off,
    ];
  }
  return pontos;
}

function pontosBaseBarra(de: Vec3, para: Vec3, n: number): Vec3[] {
  const pontos: Vec3[] = new Array(Math.max(0, n));
  const dx = para[0] - de[0];
  const dy = para[1] - de[1];
  const dz = para[2] - de[2];
  for (let i = 0; i < n; i++) {
    const t = n <= 1 ? 0.5 : i / (n - 1);
    pontos[i] = [de[0] + dx * t, de[1] + dy * t, de[2] + dz * t];
  }
  return pontos;
}

// ---------------------------------------------------------------------------
// Helpers de renderização R3F
// ---------------------------------------------------------------------------

function malha(geometria: Elem, material: Elem, props: Props = {}): Elem {
  return el("mesh", { castShadow: true, receiveShadow: true, ...props }, geometria, material);
}

const cilindro = (rTop: number, rBot: number, h: number, seg = 12) =>
  el("cylinderGeometry", { args: [rTop, rBot, h, seg] });
const coneGeo = (r: number, h: number, seg = 16) =>
  el("coneGeometry", { args: [r, h, seg] });
const caixa = (w: number, h: number, d: number) => el("boxGeometry", { args: [w, h, d] });
const esfera = (r: number) => el("sphereGeometry", { args: [r, 14, 10] });

interface OpMat {
  cor: string;
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  emissive?: string;
  emissiveIntensity?: number;
  depthWrite?: boolean;
  side?: number;
}

function mat(o: OpMat): Elem {
  const p: Props = { color: o.cor, roughness: o.roughness ?? 0.5, metalness: o.metalness ?? 0.35 };
  if (o.transparent) {
    p.transparent = true;
    p.opacity = o.opacity ?? 0.5;
  }
  if (o.emissive) {
    p.emissive = o.emissive;
    p.emissiveIntensity = o.emissiveIntensity ?? 0.4;
  }
  if (o.depthWrite === false) p.depthWrite = false;
  if (o.side != null) p.side = o.side;
  return el("meshStandardMaterial", p);
}

type EventoPonteiro = { stopPropagation: () => void; delta?: number };

interface Acoes {
  selecionado: boolean;
  hover: boolean;
  onSelecionar?: (id: string | null) => void;
  onHover?: (id: string | null) => void;
}

function eventos(id: string, a: Acoes): Props {
  return {
    userData: { id },
    onPointerDown: (e: EventoPonteiro) => e.stopPropagation(),
    onClick: (e: EventoPonteiro) => {
      e.stopPropagation();
      if ((e.delta ?? 0) <= 4) a.onSelecionar?.(id);
    },
    onPointerOver: (e: EventoPonteiro) => {
      e.stopPropagation();
      a.onHover?.(id);
    },
    onPointerOut: (e: EventoPonteiro) => {
      e.stopPropagation();
      a.onHover?.(null);
    },
  };
}

function realce(sel: boolean, hov: boolean): Pick<OpMat, "emissive" | "emissiveIntensity"> {
  if (sel) return { emissive: "#7c3aed", emissiveIntensity: 0.85 };
  if (hov) return { emissive: "#38bdf8", emissiveIntensity: 0.45 };
  return {};
}

function comRealce(base: OpMat, a: Acoes): Elem {
  return mat({ ...base, ...realce(a.selecionado, a.hover) });
}

const ACO_METALICO: OpMat = { cor: "#94a3b8", roughness: 0.35, metalness: 0.45 };

function quatDeVetor(direcao: Vec3, eixoBase: Vec3 = [0, 1, 0]): [number, number, number, number] {
  const d = vec3Seguro(direcao);
  const comp = Math.hypot(d[0], d[1], d[2]);
  if (!(comp > EPS)) return [0, 0, 0, 1];
  const alvo = new THREE.Vector3(d[0] / comp, d[1] / comp, d[2] / comp);
  const base = new THREE.Vector3(eixoBase[0], eixoBase[1], eixoBase[2]).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(base, alvo);
  if (![q.x, q.y, q.z, q.w].every(Number.isFinite)) return [0, 0, 0, 1];
  return [q.x, q.y, q.z, q.w];
}

function criarCilindroEntre(a: Vec3, b: Vec3, raio: number, material: Elem): Elem | null {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const comprimento = Math.hypot(dx, dy, dz);
  if (!(comprimento > EPS)) return null;
  const meio: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const quat = quatDeVetor([dx, dy, dz], [0, 1, 0]);
  return malha(cilindro(raio, raio, comprimento, 8), material, { position: meio, quaternion: quat });
}

function criarSeta3D(
  tip: Vec3,
  direcao: Vec3,
  comprimento: number,
  raio: number,
  material: Elem,
): Elem[] {
  const d = vec3Seguro(direcao);
  const comp = Math.hypot(d[0], d[1], d[2]);
  if (!(comp > EPS) || !(comprimento > EPS)) return [];
  const ux = d[0] / comp;
  const uy = d[1] / comp;
  const uz = d[2] / comp;
  const alturaPonta = Math.min(comprimento * 0.42, raio * 4);
  const comprimentoHaste = Math.max(0.01, comprimento - alturaPonta);
  const quat = quatDeVetor([ux, uy, uz], [0, 1, 0]);
  const centroHaste: Vec3 = [
    tip[0] - ux * (alturaPonta + comprimentoHaste / 2),
    tip[1] - uy * (alturaPonta + comprimentoHaste / 2),
    tip[2] - uz * (alturaPonta + comprimentoHaste / 2),
  ];
  const centroPonta: Vec3 = [
    tip[0] - ux * (alturaPonta / 2),
    tip[1] - uy * (alturaPonta / 2),
    tip[2] - uz * (alturaPonta / 2),
  ];
  const haste = malha(cilindro(raio, raio, comprimentoHaste, 8), material, {
    position: centroHaste,
    quaternion: quat,
  });
  const ponta = malha(coneGeo(raio * 2.6, alturaPonta, 10), material, {
    position: centroPonta,
    quaternion: quat,
  });
  return [haste, ponta];
}

interface ContextoMef3D extends Acoes {
  diagrama: TipoDiagramaMef3D | null;
  escalaDiagrama: number;
  mostrarDeformada: boolean;
  fatorDeformada: number;
}

function renderNo(ent: NoMef3D, ctx3d: ContextoMef3D): Elem {
  const pos = posicaoNoMef3D(ent);
  const mNo = comRealce({ cor: "#cbd5e1", roughness: 0.35, metalness: 0.45 }, ctx3d);
  const mApoio = comRealce({ cor: "#64748b", roughness: 0.55, metalness: 0.45 }, ctx3d);
  const mRolete = comRealce({ cor: "#94a3b8", roughness: 0.35, metalness: 0.55 }, ctx3d);
  const f: Elem[] = [malha(esfera(0.07), mNo)];

  if (ent.apoio === "fixo") {
    f.push(
      malha(coneGeo(0.34, 0.36, 4), mApoio, {
        position: [0, 0, -0.18],
        rotation: [Math.PI / 2, 0, 0],
      }),
    );
  } else if (ent.apoio === "movel") {
    f.push(
      malha(coneGeo(0.28, 0.26, 4), mApoio, {
        position: [0, 0, -0.13],
        rotation: [Math.PI / 2, 0, 0],
      }),
    );
    f.push(malha(esfera(0.07), mRolete, { position: [-0.14, 0, -0.33] }));
    f.push(malha(esfera(0.07), mRolete, { position: [0.14, 0, -0.33] }));
  } else if (ent.apoio === "engaste") {
    f.push(malha(caixa(0.5, 0.5, 0.4), mApoio, { position: [0, 0, -0.2] }));
    f.push(malha(cilindro(0.035, 0.035, 0.1, 8), mRolete, { position: [-0.15, 0.15, 0.02] }));
    f.push(malha(cilindro(0.035, 0.035, 0.1, 8), mRolete, { position: [0.15, -0.15, 0.02] }));
  }

  return el("group", { position: [pos[0], pos[1], pos[2]], ...eventos(ent.id, ctx3d) }, ...f);
}

function valoresDiagrama(
  ent: BarraMef3D,
  tipo: TipoDiagramaMef3D,
): readonly number[] | undefined {
  if (!ent.esforcos) return undefined;
  if (tipo === "N") return ent.esforcos.n;
  if (tipo === "V") return ent.esforcos.v;
  return ent.esforcos.m;
}

const COR_DIAGRAMA: Record<TipoDiagramaMef3D, string> = {
  N: "#2563eb",
  V: "#16a34a",
  M: "#dc2626",
};

function renderBarra(ent: BarraMef3D, ctx3d: ContextoMef3D): Elem {
  const de = vec3Seguro(ent.de);
  const para = vec3Seguro(ent.para);
  const dx = para[0] - de[0];
  const dy = para[1] - de[1];
  const dz = para[2] - de[2];
  const comp = Math.hypot(dx, dy, dz);
  const f: Elem[] = [];

  if (comp > EPS) {
    const espec = resolverPerfilMetalico(ent.perfil);
    const forma = criarFormaPerfilMetalico(espec);
    const quat = quatDeVetor([dx / comp, dy / comp, dz / comp], [0, 0, 1]);
    const mSteel = comRealce(ACO_METALICO, ctx3d);
    f.push(
      malha(
        el("extrudeGeometry", {
          args: [forma, { depth: comp, bevelEnabled: false, steps: 1, curveSegments: 12 }],
        }),
        mSteel,
        { position: [de[0], de[1], de[2]], quaternion: quat },
      ),
    );
  }

  if (ctx3d.diagrama && comp > EPS) {
    const valores = valoresDiagrama(ent, ctx3d.diagrama);
    if (valores && valores.length >= 2) {
      const corDiag = COR_DIAGRAMA[ctx3d.diagrama];
      const pontos = geometriaDiagrama3D(de, para, valores, { escala: ctx3d.escalaDiagrama });
      const base = pontosBaseBarra(de, para, valores.length);
      const posicoes: number[] = [];
      for (let i = 0; i < valores.length - 1; i++) {
        const b0 = base[i];
        const p0 = pontos[i];
        const p1 = pontos[i + 1];
        const b1 = base[i + 1];
        posicoes.push(
          b0[0], b0[1], b0[2], p0[0], p0[1], p0[2], p1[0], p1[1], p1[2],
          b0[0], b0[1], b0[2], p1[0], p1[1], p1[2], b1[0], b1[1], b1[2],
        );
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(posicoes, 3));
      geo.computeVertexNormals();
      const mDiag = mat({
        cor: corDiag,
        roughness: 0.45,
        metalness: 0.25,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      f.push(
        el(
          "mesh",
          { geometry: geo, castShadow: false, receiveShadow: false },
          mDiag,
        ),
      );

      const segs: number[] = [];
      for (let i = 0; i < pontos.length - 1; i++) {
        const p0 = pontos[i];
        const p1 = pontos[i + 1];
        segs.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
      }
      segs.push(de[0], de[1], de[2], pontos[0][0], pontos[0][1], pontos[0][2]);
      const ultimo = pontos[pontos.length - 1];
      segs.push(ultimo[0], ultimo[1], ultimo[2], para[0], para[1], para[2]);
      const geoLinha = new THREE.BufferGeometry();
      geoLinha.setAttribute("position", new THREE.Float32BufferAttribute(segs, 3));
      f.push(
        el("lineSegments", { geometry: geoLinha }, el("lineBasicMaterial", { color: corDiag })),
      );
    }
  }

  if (
    ctx3d.mostrarDeformada &&
    (vec3Valido(ent.deslocamentoDe) || vec3Valido(ent.deslocamentoPara))
  ) {
    const geoDef = geometriaDeformadaBarra3D(
      de,
      para,
      ent.deslocamentoDe,
      ent.deslocamentoPara,
      ctx3d.fatorDeformada,
    );
    const deslocamentoTotal =
      Math.abs(geoDef.de[0] - de[0]) +
      Math.abs(geoDef.de[1] - de[1]) +
      Math.abs(geoDef.de[2] - de[2]) +
      Math.abs(geoDef.para[0] - para[0]) +
      Math.abs(geoDef.para[1] - para[1]) +
      Math.abs(geoDef.para[2] - para[2]);
    if (deslocamentoTotal > 1e-9) {
      const geoLinha = new THREE.BufferGeometry();
      geoLinha.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
          [
            geoDef.de[0], geoDef.de[1], geoDef.de[2],
            geoDef.para[0], geoDef.para[1], geoDef.para[2],
          ],
          3,
        ),
      );
      f.push(
        el(
          "lineSegments",
          { geometry: geoLinha },
          el("lineBasicMaterial", { color: "#f43f5e" }),
        ),
      );
    }
  }

  return el("group", eventos(ent.id, ctx3d), ...f);
}

interface GeometriaPlaca {
  origem: Vec3;
  quat: [number, number, number, number];
  forma: THREE.Shape;
}

function geometriaPlaca3D(nos: readonly Vec3[]): GeometriaPlaca | null {
  const validos: Vec3[] = [];
  for (const n of nos) {
    if (vec3Valido(n)) validos.push([n[0], n[1], n[2]]);
  }
  if (validos.length < 3) return null;

  const p0 = validos[0];
  let p1: Vec3 | null = null;
  for (let i = 1; i < validos.length; i++) {
    const c = validos[i];
    if (Math.hypot(c[0] - p0[0], c[1] - p0[1], c[2] - p0[2]) > EPS) {
      p1 = c;
      break;
    }
  }
  if (!p1) return null;

  let p2: Vec3 | null = null;
  const ax = p1[0] - p0[0];
  const ay = p1[1] - p0[1];
  const az = p1[2] - p0[2];
  for (let i = 2; i < validos.length; i++) {
    const c = validos[i];
    const bx = c[0] - p0[0];
    const by = c[1] - p0[1];
    const bz = c[2] - p0[2];
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    if (Math.hypot(nx, ny, nz) > EPS) {
      p2 = c;
      break;
    }
  }
  if (!p2) return null;

  const compU = Math.hypot(ax, ay, az);
  const u: Vec3 = [ax / compU, ay / compU, az / compU];
  const bx = p2[0] - p0[0];
  const by = p2[1] - p0[1];
  const bz = p2[2] - p0[2];
  const nxBruto = ay * bz - az * by;
  const nyBruto = az * bx - ax * bz;
  const nzBruto = ax * by - ay * bx;
  const compN = Math.hypot(nxBruto, nyBruto, nzBruto);
  const normal: Vec3 = [nxBruto / compN, nyBruto / compN, nzBruto / compN];
  const vx = normal[1] * u[2] - normal[2] * u[1];
  const vy = normal[2] * u[0] - normal[0] * u[2];
  const vz = normal[0] * u[1] - normal[1] * u[0];
  const compV = Math.hypot(vx, vy, vz);
  if (!(compV > EPS)) return null;
  const v: Vec3 = [vx / compV, vy / compV, vz / compV];

  const forma = new THREE.Shape();
  for (let i = 0; i < validos.length; i++) {
    const p = validos[i];
    const rx = p[0] - p0[0];
    const ry = p[1] - p0[1];
    const rz = p[2] - p0[2];
    const lx = rx * u[0] + ry * u[1] + rz * u[2];
    const ly = rx * v[0] + ry * v[1] + rz * v[2];
    if (i === 0) forma.moveTo(lx, ly);
    else forma.lineTo(lx, ly);
  }
  forma.closePath();

  // Área projetada nula (elementos colineares) não gera sólido.
  const contorno = forma.getPoints(0);
  let area2 = 0;
  for (let i = 0; i < contorno.length; i++) {
    const a = contorno[i];
    const b = contorno[(i + 1) % contorno.length];
    area2 += a.x * b.y - b.x * a.y;
  }
  if (!(Math.abs(area2) > EPS)) return null;

  const matriz = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(u[0], u[1], u[2]),
    new THREE.Vector3(v[0], v[1], v[2]),
    new THREE.Vector3(normal[0], normal[1], normal[2]),
  );
  const quatObj = new THREE.Quaternion().setFromRotationMatrix(matriz);
  const quat: [number, number, number, number] = [quatObj.x, quatObj.y, quatObj.z, quatObj.w];
  return { origem: p0, quat, forma };
}

function renderShell(ent: ShellMef3D, ctx3d: ContextoMef3D): Elem {
  const espessura =
    typeof ent.espessura === "number" && Number.isFinite(ent.espessura) && ent.espessura > 0
      ? ent.espessura
      : 0.05;
  const nos = Array.isArray(ent.nos) ? ent.nos : [];
  const geo = geometriaPlaca3D(nos);
  const f: Elem[] = [];
  if (geo) {
    const temMapa = typeof ent.valorMapa === "number" && Number.isFinite(ent.valorMapa);
    const cor = temMapa ? corMapaCalor(ent.valorMapa as number) : "#94a3b8";
    const mPlaca = comRealce(
      { cor, roughness: 0.35, metalness: 0.45 },
      ctx3d,
    );
    f.push(
      malha(
        el("extrudeGeometry", {
          args: [
            geo.forma,
            { depth: espessura, bevelEnabled: false, steps: 1, curveSegments: 8 },
          ],
        }),
        mPlaca,
        { position: [geo.origem[0], geo.origem[1], geo.origem[2]], quaternion: geo.quat },
      ),
    );
  }
  return el("group", eventos(ent.id, ctx3d), ...f);
}

function renderCarga(ent: CargaMef3D, ctx3d: ContextoMef3D): Elem {
  const f: Elem[] = [];
  const mCarga = comRealce({ cor: "#f97316", roughness: 0.4, metalness: 0.3 }, ctx3d);

  const fx = numero(ent.fx, 0);
  const fy = numero(ent.fy, 0);
  const fz = numero(ent.fz, 0);
  const raw = vec3Seguro([fx, fy, fz]);
  const comp = Math.hypot(raw[0], raw[1], raw[2]);
  const dir: Vec3 = comp > EPS ? [raw[0] / comp, raw[1] / comp, raw[2] / comp] : [0, 0, -1];
  const magHipot = Math.hypot(fx, fy, fz);
  const valor = ent.valor != null && Number.isFinite(ent.valor) ? ent.valor : magHipot;
  if (comp <= EPS && !(Math.abs(valor) > 0)) {
    return el("group", eventos(ent.id, ctx3d), ...f);
  }
  const comprimentoSeta = clamp(0.55 + Math.sqrt(Math.abs(valor)) * 0.08, 0.55, 1.6);

  if (ent.tipo === "nodal") {
    const pos = vec3Valido(ent.posicao)
      ? ([ent.posicao[0], ent.posicao[1], ent.posicao[2]] as Vec3)
      : ([numero(ent.x, 0), numero(ent.y, 0), numero(ent.z, 0)] as Vec3);
    const setas = criarSeta3D(pos, dir, comprimentoSeta, 0.035, mCarga);
    for (const s of setas) f.push(s);
    return el("group", eventos(ent.id, ctx3d), ...f);
  }

  // Carga distribuída: fileira de setas ao longo da barra.
  let a: Vec3;
  let b: Vec3;
  if (vec3Valido(ent.de) && vec3Valido(ent.para)) {
    a = [ent.de[0], ent.de[1], ent.de[2]];
    b = [ent.para[0], ent.para[1], ent.para[2]];
  } else {
    const p: Vec3 = [numero(ent.x, 0), numero(ent.y, 0), numero(ent.z, 0)];
    a = p;
    b = p;
  }
  const compBarra = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const n = compBarra > EPS ? clamp(Math.round(compBarra / 0.9), 2, 8) : 1;

  if (compBarra > EPS) {
    const caudaA: Vec3 = [
      a[0] - dir[0] * comprimentoSeta,
      a[1] - dir[1] * comprimentoSeta,
      a[2] - dir[2] * comprimentoSeta,
    ];
    const caudaB: Vec3 = [
      b[0] - dir[0] * comprimentoSeta,
      b[1] - dir[1] * comprimentoSeta,
      b[2] - dir[2] * comprimentoSeta,
    ];
    const linhaCauda = criarCilindroEntre(caudaA, caudaB, 0.015, mCarga);
    if (linhaCauda) f.push(linhaCauda);
  }

  for (let i = 0; i < n; i++) {
    const t = n <= 1 ? 0.5 : i / (n - 1);
    const tip: Vec3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const setas = criarSeta3D(tip, dir, comprimentoSeta, 0.035, mCarga);
    for (const s of setas) f.push(s);
  }
  return el("group", eventos(ent.id, ctx3d), ...f);
}

function renderEntidadeMef3D(ent: EntidadeMef3D, ctx3d: ContextoMef3D): Elem {
  switch (ent.tipo) {
    case "no":
      return renderNo(ent, ctx3d);
    case "barra":
      return renderBarra(ent, ctx3d);
    case "shell":
      return renderShell(ent, ctx3d);
    case "nodal":
    case "distribuida":
      return renderCarga(ent, ctx3d);
  }
}

export interface CenaMef3DProps {
  entidades: EntidadeMef3D[];
  selecionadoId?: string | null;
  hoverId?: string | null;
  onSelecionar?: (id: string | null) => void;
  onHover?: (id: string | null) => void;
  /** Diagrama de esforços solicitante a exibir ("N", "V" ou "M"). */
  diagrama?: TipoDiagramaMef3D | null;
  /** Escala visual do diagrama: unidades de mundo por unidade de esforço. */
  escalaDiagrama?: number;
  /** Exibe a deformada amplificada das barras que possuem deslocamentos. */
  mostrarDeformada?: boolean;
  /** Fator de amplificação aplicado aos deslocamentos nodais. */
  fatorDeformada?: number;
}

export function CenaMef3D({
  entidades,
  selecionadoId = null,
  hoverId = null,
  onSelecionar,
  onHover,
  diagrama = null,
  escalaDiagrama = 0.02,
  mostrarDeformada = true,
  fatorDeformada = 1,
}: CenaMef3DProps): Elem {
  const escala =
    typeof escalaDiagrama === "number" && Number.isFinite(escalaDiagrama) ? escalaDiagrama : 0.02;
  const fator =
    typeof fatorDeformada === "number" && Number.isFinite(fatorDeformada) ? fatorDeformada : 1;
  const lista = Array.isArray(entidades) ? entidades : [];
  const filhos = lista.map((ent) =>
    renderEntidadeMef3D(ent, {
      selecionado: ent.id === selecionadoId,
      hover: ent.id === hoverId,
      onSelecionar,
      onHover,
      diagrama,
      escalaDiagrama: escala,
      mostrarDeformada,
      fatorDeformada: fator,
    }),
  );
  return el("group", { name: "cena-mef-3d" }, ...filhos);
}

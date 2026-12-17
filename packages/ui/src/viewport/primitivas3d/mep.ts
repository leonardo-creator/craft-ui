/**
 * Primitivas 3D de instalações MEP (R3F + PBR): prumadas verticais, condutos
 * alinhados por quaternion com conexões nos vértices, quadros em caixa
 * técnica com porta/identificação e pontos/equipamentos coloridos por sistema.
 */
import { createElement as h, type ReactElement } from "react";
import * as THREE from "three";
import type { Vec3 } from "../geometria";
import type { DirecaoPrumada, SistemaMep, TipoPontoMep, TipoQuadroMep } from "../renderers2d/mep";

export type { DirecaoPrumada, SistemaMep, TipoPontoMep, TipoQuadroMep };

export const CORES_SISTEMA_MEP_3D: Record<SistemaMep, string> = {
  agua_fria: "#0ea5e9",
  agua_quente: "#ef4444",
  esgoto: "#b45309",
  gas: "#eab308",
  incendio: "#dc2626",
  eletrica: "#f59e0b",
};

export function corSistemaMep3D(sistema: SistemaMep): string {
  return CORES_SISTEMA_MEP_3D[sistema] ?? CORES_SISTEMA_MEP_3D.agua_fria;
}

export interface BaseEntidadeMep3D {
  id: string;
  sistema: SistemaMep;
  nome?: string;
  etiqueta?: string;
}

export interface PrumadaMep3D extends BaseEntidadeMep3D {
  tipo: "prumada";
  /** Centro horizontal da prumada (m; aceita coordenadas UTM grandes). */
  x: number;
  y: number;
  /** Cota da base (m); padrão 0. */
  cotaBase?: number;
  /** Cota do topo (m); padrão cotaBase + 3. */
  cotaTopo?: number;
  dnMm?: number;
  sentido?: DirecaoPrumada;
}

export interface CondutoMep3D extends BaseEntidadeMep3D {
  tipo: "conduto";
  /** Extremos do eixo: [x, y, z] em metros. */
  de: Vec3;
  para: Vec3;
  dnMm: number;
  circuito?: string;
}

export interface QuadroMep3D extends BaseEntidadeMep3D {
  tipo: "quadro";
  /** Centro da base do quadro [x, y, z] (m). */
  posicao: Vec3;
  largura?: number;
  altura?: number;
  profundidade?: number;
  identificacao?: string;
  tipoQuadro?: TipoQuadroMep;
  circuitos?: number;
}

export interface PontoMep3D extends BaseEntidadeMep3D {
  tipo: "ponto";
  /** Ponto de implantação [x, y, z] (m). */
  posicao: Vec3;
  tipoPonto?: TipoPontoMep;
}

export type EntidadeMep3D = PrumadaMep3D | CondutoMep3D | QuadroMep3D | PontoMep3D;

export type TipoEntidadeMep3D = EntidadeMep3D["tipo"];

const EPS = 1e-9;
const LARGURA_QUADRO_3D = 1.6;
const ALTURA_QUADRO_3D = 1.0;
const PROFUNDIDADE_QUADRO_3D = 0.25;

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

export interface GeometriaPrumada3D {
  altura: number;
  raio: number;
  centro: Vec3;
  base: Vec3;
  topo: Vec3;
  cotaBase: number;
  cotaTopo: number;
  sentido: DirecaoPrumada;
}

export function geometriaPrumada3D(
  x: number,
  y: number,
  cotaBase = 0,
  cotaTopo?: number,
  dnMm = 25,
  sentido: DirecaoPrumada = "subindo",
): GeometriaPrumada3D {
  const xSeguro = Number.isFinite(x) ? x : 0;
  const ySeguro = Number.isFinite(y) ? y : 0;
  const baseZ = Number.isFinite(cotaBase) ? cotaBase : 0;
  const topoZ =
    typeof cotaTopo === "number" && Number.isFinite(cotaTopo) ? cotaTopo : baseZ + 3;
  const altura = Math.abs(topoZ - baseZ);
  const raio = clamp(numero(dnMm, 25) / 2000, 0.01, 1e6);
  const centro: Vec3 = [xSeguro, ySeguro, (baseZ + topoZ) / 2];
  return {
    altura,
    raio,
    centro,
    base: [xSeguro, ySeguro, baseZ],
    topo: [xSeguro, ySeguro, topoZ],
    cotaBase: baseZ,
    cotaTopo: topoZ,
    sentido: sentido === "descendo" ? "descendo" : "subindo",
  };
}

export interface GeometriaConduto3D {
  comprimento: number;
  raio: number;
  meio: Vec3;
  quaternion: [number, number, number, number];
  direcao: Vec3;
}

export function geometriaConduto3D(de: Vec3, para: Vec3, dnMm = 50): GeometriaConduto3D {
  const a = vec3Seguro(de);
  const b = vec3Seguro(para);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const comprimentoBruto = Math.hypot(dx, dy, dz);
  const comprimento = Number.isFinite(comprimentoBruto) ? comprimentoBruto : 0;
  const raio = clamp(numero(dnMm, 50) / 2000, 0.01, 1e6);
  const meio: Vec3 = [a[0] + dx / 2, a[1] + dy / 2, a[2] + dz / 2];
  let direcao: Vec3 = [0, 0, 0];
  let quaternion: [number, number, number, number] = [0, 0, 0, 1];

  if (comprimento > EPS) {
    const dir = new THREE.Vector3(dx / comprimento, dy / comprimento, dz / comprimento);
    if (Number.isFinite(dir.x) && Number.isFinite(dir.y) && Number.isFinite(dir.z)) {
      direcao = [dir.x, dir.y, dir.z];
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      if ([q.x, q.y, q.z, q.w].every(Number.isFinite)) {
        quaternion = [q.x, q.y, q.z, q.w];
      }
    }
  }

  return { comprimento, raio, meio, quaternion, direcao };
}

export interface DimensoesQuadro3D {
  largura: number;
  altura: number;
  profundidade: number;
}

export function dimensoesQuadro3D(
  largura?: number,
  altura?: number,
  profundidade?: number,
): DimensoesQuadro3D {
  const lPadrao = typeof largura === "number" && Number.isFinite(largura) && largura > 0 ? largura : LARGURA_QUADRO_3D;
  const aPadrao = typeof altura === "number" && Number.isFinite(altura) && altura > 0 ? altura : ALTURA_QUADRO_3D;
  const pPadrao =
    typeof profundidade === "number" && Number.isFinite(profundidade) && profundidade > 0
      ? profundidade
      : PROFUNDIDADE_QUADRO_3D;
  return {
    largura: clamp(lPadrao, 0.05, 1e6),
    altura: clamp(aPadrao, 0.05, 1e6),
    profundidade: clamp(pPadrao, 0.01, 1e6),
  };
}

export interface GeometriaQuadro3D extends DimensoesQuadro3D {
  posicao: Vec3;
  centro: Vec3;
}

export function geometriaQuadro3D(
  posicao: Vec3,
  largura?: number,
  altura?: number,
  profundidade?: number,
): GeometriaQuadro3D {
  const dims = dimensoesQuadro3D(largura, altura, profundidade);
  const p = vec3Seguro(posicao);
  return {
    ...dims,
    posicao: p,
    centro: [p[0], p[1], p[2] + dims.altura / 2],
  };
}

type Elem = ReactElement;
type Props = Record<string, unknown>;
const el = h as unknown as (tipo: string, props?: Props | null, ...filhos: Elem[]) => Elem;

function malha(geometria: Elem, material: Elem, props: Props = {}): Elem {
  return el("mesh", { castShadow: true, receiveShadow: true, ...props }, geometria, material);
}

const cilindro = (rTop: number, rBot: number, h: number, seg = 20, aberto = false) =>
  el("cylinderGeometry", { args: [rTop, rBot, h, seg, 1, aberto] });
const caixa = (w: number, h: number, d: number) => el("boxGeometry", { args: [w, h, d] });
const esfera = (r: number) => el("sphereGeometry", { args: [r, 20, 16] });
const toro = (r: number, tubo: number) => el("torusGeometry", { args: [r, tubo, 10, 32] });
const cone = (r: number, h: number, seg = 16) => el("coneGeometry", { args: [r, h, seg] });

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
  const p: Props = { color: o.cor, roughness: o.roughness ?? 0.55, metalness: o.metalness ?? 0.35 };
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

const ROT_Z = [Math.PI / 2, 0, 0] as [number, number, number];
const ROT_Z_DOWN = [-Math.PI / 2, 0, 0] as [number, number, number];
const ROT_X = [0, 0, Math.PI / 2] as [number, number, number];

function renderPrumada(ent: PrumadaMep3D, acoes: Acoes): Elem {
  const geo = geometriaPrumada3D(ent.x, ent.y, ent.cotaBase, ent.cotaTopo, ent.dnMm, ent.sentido);
  const cor = corSistemaMep3D(ent.sistema);
  const mCorpo = comRealce({ cor, roughness: 0.32, metalness: 0.78 }, acoes);
  const mAro = comRealce({ cor: "#cbd5e1", roughness: 0.25, metalness: 0.92 }, acoes);
  const f: Elem[] = [];

  if (geo.altura > 1e-6) {
    f.push(
      malha(cilindro(geo.raio, geo.raio, geo.altura, 20), mCorpo, {
        position: [0, 0, (geo.base[2] + geo.topo[2]) / 2],
        rotation: ROT_Z,
      }),
    );
    const espessuraAro = Math.max(0.012, geo.raio * 0.35);
    f.push(malha(toro(geo.raio * 1.35, espessuraAro), mAro, { position: [0, 0, geo.base[2]] }));
    f.push(malha(toro(geo.raio * 1.35, espessuraAro), mAro, { position: [0, 0, geo.topo[2]] }));

    const subindo = geo.sentido !== "descendo";
    const zSeta = subindo ? geo.topo[2] + 0.16 : geo.base[2] - 0.16;
    f.push(
      malha(cone(geo.raio * 1.15, 0.3, 14), mCorpo, {
        position: [0, 0, zSeta],
        rotation: subindo ? ROT_Z : ROT_Z_DOWN,
      }),
    );
  } else {
    f.push(malha(esfera(Math.max(geo.raio * 1.5, 0.05)), mCorpo, { position: [0, 0, geo.base[2]] }));
  }

  return el("group", { position: [geo.base[0], geo.base[1], 0], ...eventos(ent.id, acoes) }, ...f);
}

function renderConduto(ent: CondutoMep3D, acoes: Acoes): Elem {
  const geo = geometriaConduto3D(ent.de, ent.para, ent.dnMm);
  const cor = corSistemaMep3D(ent.sistema);
  const mTubo = comRealce({ cor, roughness: 0.35, metalness: 0.6 }, acoes);
  const mConexao = comRealce({ cor: "#cbd5e1", roughness: 0.28, metalness: 0.9 }, acoes);
  const f: Elem[] = [];

  if (geo.comprimento > 1e-6) {
    f.push(
      malha(cilindro(geo.raio, geo.raio, geo.comprimento, 20), mTubo, {
        position: geo.meio,
        quaternion: geo.quaternion,
      }),
    );
  }

  f.push(malha(esfera(geo.raio * 1.35), mConexao, { position: vec3Seguro(ent.de) }));
  f.push(malha(esfera(geo.raio * 1.35), mConexao, { position: vec3Seguro(ent.para) }));

  return el("group", eventos(ent.id, acoes), ...f);
}

function renderQuadro(ent: QuadroMep3D, acoes: Acoes): Elem {
  const geo = geometriaQuadro3D(ent.posicao, ent.largura, ent.altura, ent.profundidade);
  const cor = corSistemaMep3D(ent.sistema);
  const mCorpo = comRealce({ cor: "#334155", roughness: 0.55, metalness: 0.5 }, acoes);
  const mPorta = comRealce({ cor: "#64748b", roughness: 0.4, metalness: 0.68 }, acoes);
  const mPlaca = comRealce({ cor, roughness: 0.3, metalness: 0.35 }, acoes);
  const mAcab = comRealce({ cor: "#e2e8f0", roughness: 0.22, metalness: 0.94 }, acoes);
  const { largura: l, altura: a, profundidade: p } = geo;
  const f: Elem[] = [];

  f.push(malha(caixa(l, p, a), mCorpo, { position: [0, 0, a / 2] }));
  f.push(malha(caixa(l * 0.86, 0.035, a * 0.8), mPorta, { position: [0, p / 2 + 0.02, a * 0.5] }));
  f.push(
    malha(esfera(Math.max(0.015, Math.min(l, a) * 0.035)), mAcab, {
      position: [l * 0.34, p / 2 + 0.055, a * 0.5],
    }),
  );
  f.push(malha(caixa(l * 0.38, 0.02, a * 0.14), mPlaca, { position: [0, p / 2 + 0.045, a * 0.8] }));

  const tipo =
    ent.tipoQuadro ??
    (ent.sistema === "eletrica" ? "eletrico" : ent.sistema === "gas" ? "central_glp" : "barrilete");

  if (tipo === "eletrico") {
    for (let i = 0; i < 3; i++) {
      f.push(
        malha(caixa(l * 0.1, 0.03, a * 0.06), mAcab, {
          position: [-l * 0.2 + i * l * 0.2, p / 2 + 0.045, a * 0.32],
        }),
      );
    }
  } else if (tipo === "barrilete") {
    const rStub = Math.max(0.02, Math.min(l, a) * 0.06);
    for (const sx of [-0.25, 0.25]) {
      f.push(
        malha(cilindro(rStub, rStub, 0.18, 14), mPlaca, {
          position: [l * sx, p / 2 + 0.1, a * 0.3],
        }),
      );
    }
  } else {
    const rToro = Math.max(0.015, Math.min(l, a) * 0.09);
    for (const sx of [-0.25, 0.25]) {
      f.push(
        malha(toro(rToro, Math.max(0.008, rToro * 0.25)), mAcab, {
          position: [l * sx, p / 2 + 0.05, a * 0.32],
          rotation: ROT_Z,
        }),
      );
    }
  }

  return el("group", { position: geo.posicao, ...eventos(ent.id, acoes) }, ...f);
}

function renderPonto(ent: PontoMep3D, acoes: Acoes): Elem {
  const pos = vec3Seguro(ent.posicao);
  const cor = corSistemaMep3D(ent.sistema);
  const tipo =
    ent.tipoPonto ??
    (ent.sistema === "eletrica" ? "tomada" : ent.sistema === "incendio" ? "hidrante" : "ponto_hidraulico");
  const mCorpo = comRealce({ cor, roughness: 0.35, metalness: 0.65 }, acoes);
  const mAcab = comRealce({ cor: "#e2e8f0", roughness: 0.25, metalness: 0.92 }, acoes);
  const mLuz = comRealce({ cor, roughness: 0.25, metalness: 0.15, emissive: cor, emissiveIntensity: 0.65 }, acoes);
  const f: Elem[] = [];

  switch (tipo) {
    case "tomada": {
      f.push(malha(caixa(0.24, 0.16, 0.1), mCorpo, { position: [0, 0, 0.05] }));
      f.push(malha(caixa(0.035, 0.035, 0.08), mAcab, { position: [-0.06, 0, 0.14] }));
      f.push(malha(caixa(0.035, 0.035, 0.08), mAcab, { position: [0.06, 0, 0.14] }));
      break;
    }
    case "luminaria": {
      f.push(malha(cilindro(0.22, 0.26, 0.08, 24), mLuz, { position: [0, 0, 0.04], rotation: ROT_Z }));
      f.push(malha(toro(0.24, 0.025), mCorpo, { position: [0, 0, 0.085] }));
      break;
    }
    case "ponto_hidraulico": {
      f.push(malha(cilindro(0.09, 0.12, 0.22, 18), mCorpo, { position: [0, 0, 0.11], rotation: ROT_Z }));
      f.push(malha(toro(0.13, 0.03), mAcab, { position: [0, 0, 0.24] }));
      f.push(malha(esfera(0.09), mAcab, { position: [0, 0, 0.27] }));
      break;
    }
    case "hidrante": {
      f.push(malha(cilindro(0.12, 0.15, 0.5, 20), mCorpo, { position: [0, 0, 0.3], rotation: ROT_Z }));
      f.push(malha(esfera(0.14), mAcab, { position: [0, 0, 0.58] }));
      f.push(malha(cilindro(0.07, 0.07, 0.18, 14), mAcab, { position: [-0.18, 0, 0.38], rotation: ROT_X }));
      f.push(malha(cilindro(0.07, 0.07, 0.18, 14), mAcab, { position: [0.18, 0, 0.38], rotation: ROT_X }));
      break;
    }
    case "sprinkler": {
      f.push(malha(cilindro(0.07, 0.09, 0.16, 16), mCorpo, { position: [0, 0, 0.1], rotation: ROT_Z }));
      f.push(malha(cilindro(0.18, 0.2, 0.03, 18), mCorpo, { position: [0, 0, 0.21], rotation: ROT_Z }));
      f.push(malha(esfera(0.055), mAcab, { position: [0, 0, 0.16] }));
      break;
    }
  }

  return el("group", { position: pos, ...eventos(ent.id, acoes) }, ...f);
}

function renderEntidade(ent: EntidadeMep3D, acoes: Acoes): Elem {
  switch (ent.tipo) {
    case "prumada":
      return renderPrumada(ent, acoes);
    case "conduto":
      return renderConduto(ent, acoes);
    case "quadro":
      return renderQuadro(ent, acoes);
    case "ponto":
      return renderPonto(ent, acoes);
  }
}

export interface CenaMep3DProps {
  entidades: EntidadeMep3D[];
  selecionadoId?: string | null;
  hoverId?: string | null;
  onSelecionar?: (id: string | null) => void;
  onHover?: (id: string | null) => void;
}

export function CenaMep3D({
  entidades,
  selecionadoId = null,
  hoverId = null,
  onSelecionar,
  onHover,
}: CenaMep3DProps): Elem {
  const filhos = entidades.map((ent) =>
    renderEntidade(ent, {
      selecionado: ent.id === selecionadoId,
      hover: ent.id === hoverId,
      onSelecionar,
      onHover,
    }),
  );
  return el("group", { name: "cena-mep-3d" }, ...filhos);
}



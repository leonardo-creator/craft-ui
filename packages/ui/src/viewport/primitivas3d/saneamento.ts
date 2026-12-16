/**
 * Primitivas 3D de saneamento (R3F + PBR): poços de visita como cilindros
 * reais entre cotaFundo e cotaTampa (com tampão metálico e indicador de nível
 * d'água/extravasamento), coletores cilíndricos inclinados com caimento real
 * (quaternion), estações elevatórias de esgoto e lançamentos (outfalls).
 */
import { createElement as h, type ReactElement } from "react";
import * as THREE from "three";
import type { Vec3 } from "../geometria";

type Elem = ReactElement;
type Props = Record<string, unknown>;
const el = h as unknown as (tipo: string, props?: Props | null, ...filhos: Elem[]) => Elem;

export interface PvSaneamento3D {
  id: string;
  tipo: "pv";
  nome?: string;
  /** Posição horizontal (m; aceita coordenadas UTM grandes). */
  x: number;
  y: number;
  cotaTampa: number;
  cotaFundo: number;
  diametroMm: number;
  /** Nível d'água em % da altura útil do poço (0–100). */
  laminaPct?: number;
  alertaExtravasamento?: boolean;
}

export interface ColetorSaneamento3D {
  id: string;
  tipo: "coletor";
  nome?: string;
  /** Extremos do eixo do coletor: [x, y, cotaFundo] em metros. */
  de: Vec3;
  para: Vec3;
  dnMm: number;
  /** Declividade longitudinal em m/m (informativa; o caimento real vem das cotas). */
  declividade?: number;
  laminaPct?: number;
  vazaoLs?: number;
}

export interface ElevatoriaSaneamento3D {
  id: string;
  tipo: "elevatoria";
  nome?: string;
  x: number;
  y: number;
  /** Cota do fundo do poço de sucção (m). */
  cotaFundo?: number;
  /** Cota da tampa/laje superior (m); padrão cotaFundo + 3 m. */
  cotaTampa?: number;
  diametroMm?: number;
  vazaoLs?: number;
  potenciaKw?: number;
  laminaPct?: number;
  alertaExtravasamento?: boolean;
}

export interface OutfallSaneamento3D {
  id: string;
  tipo: "outfall";
  nome?: string;
  x: number;
  y: number;
  /** Cota de implantação do lançamento (m). */
  cota?: number;
  vazaoLs?: number;
  corpoReceptor?: string;
}

export type EntidadeSaneamento3D =
  | PvSaneamento3D
  | ColetorSaneamento3D
  | ElevatoriaSaneamento3D
  | OutfallSaneamento3D;

export type TipoEntidadeSaneamento3D = EntidadeSaneamento3D["tipo"];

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

/** Profundidade útil do poço (cotaTampa − cotaFundo), sempre finita e >= 0. */
export function profundidadePoco(cotaTampa: number, cotaFundo: number): number {
  if (!Number.isFinite(cotaTampa) || !Number.isFinite(cotaFundo)) return 0;
  return Math.max(0, cotaTampa - cotaFundo);
}

/** Nível d'água normalizado (0–1) do PV; extravasamento leva a 100%. */
export function nivelAguaPv(e: Pick<PvSaneamento3D, "laminaPct" | "alertaExtravasamento">): number {
  if (e.alertaExtravasamento === true) return 1;
  const pct = numero(e.laminaPct, 65);
  return clamp(pct / 100, 0, 1);
}

export function pvExtravasa(e: { alertaExtravasamento?: boolean; laminaPct?: number }): boolean {
  return (
    e.alertaExtravasamento === true ||
    (typeof e.laminaPct === "number" && Number.isFinite(e.laminaPct) && e.laminaPct > 85)
  );
}

/** Distância horizontal subtraindo primeiro as coordenadas (precisão em UTM). */
export function distanciaHorizontal3D(de: Vec3, para: Vec3): number {
  if (!vec3Valido(de) || !vec3Valido(para)) return 0;
  const d = Math.hypot(para[0] - de[0], para[1] - de[1]);
  return Number.isFinite(d) ? d : 0;
}

/**
 * Declividade entre dois pontos com cota em z: (z_de − z_para) / distância
 * horizontal, em m/m. Declividade zero ou negativa é preservada; trecho sem
 * projeção horizontal ou com valores inválidos retorna 0 (nunca NaN).
 */
export function declividadeEntrePontos(de: Vec3, para: Vec3): number {
  if (!vec3Valido(de) || !vec3Valido(para)) return 0;
  const horizontal = Math.hypot(para[0] - de[0], para[1] - de[1]);
  if (!(horizontal > EPS)) return 0;
  const declividade = (de[2] - para[2]) / horizontal;
  return Number.isFinite(declividade) ? declividade : 0;
}

export interface GeometriaPoco3D {
  altura: number;
  raio: number;
  centro: Vec3;
  cotaFundo: number;
  cotaTampa: number;
  nivelZ: number;
}

export function geometriaPoco3D(
  x: number,
  y: number,
  cotaFundo: number,
  cotaTampa: number,
  diametroMm = 600,
  nivel = 0.65,
): GeometriaPoco3D {
  const fundo = Number.isFinite(cotaFundo) ? cotaFundo : 0;
  const tampa = Number.isFinite(cotaTampa) ? cotaTampa : fundo;
  const altura = profundidadePoco(tampa, fundo);
  const raio = Math.max(0.02, numero(diametroMm, 600) / 2000);
  const nivelNorm = clamp(numero(nivel, 0.65), 0, 1);
  const xSeguro = Number.isFinite(x) ? x : 0;
  const ySeguro = Number.isFinite(y) ? y : 0;
  return {
    altura,
    raio,
    centro: [xSeguro, ySeguro, fundo + altura / 2],
    cotaFundo: fundo,
    cotaTampa: tampa,
    nivelZ: fundo + altura * nivelNorm,
  };
}

export interface GeometriaColetor3D {
  comprimento: number;
  horizontal: number;
  queda: number;
  declividade: number;
  raio: number;
  meio: Vec3;
  quaternion: [number, number, number, number];
}

export function geometriaColetor3D(de: Vec3, para: Vec3, dnMm = 200): GeometriaColetor3D {
  const declividade = declividadeEntrePontos(de, para);
  const a = vec3Seguro(de);
  const b = vec3Seguro(para);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const horizontalBruto = Math.hypot(dx, dy);
  const comprimentoBruto = Math.hypot(dx, dy, dz);
  const horizontal = Number.isFinite(horizontalBruto) ? horizontalBruto : 0;
  const comprimento = Number.isFinite(comprimentoBruto) ? comprimentoBruto : 0;
  const raio = Math.max(0.02, numero(dnMm, 200) / 2000);
  const meio: Vec3 = [a[0] + dx / 2, a[1] + dy / 2, a[2] + dz / 2];

  let quaternion: [number, number, number, number] = [0, 0, 0, 1];
  if (comprimento > EPS) {
    const dir = new THREE.Vector3(dx / comprimento, dy / comprimento, dz / comprimento);
    if (Number.isFinite(dir.x) && Number.isFinite(dir.y) && Number.isFinite(dir.z)) {
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      if ([q.x, q.y, q.z, q.w].every(Number.isFinite)) {
        quaternion = [q.x, q.y, q.z, q.w];
      }
    }
  }

  return {
    comprimento,
    horizontal,
    queda: dz,
    declividade,
    raio,
    meio,
    quaternion,
  };
}

function malha(geometria: Elem, material: Elem, props: Props = {}): Elem {
  return el("mesh", { castShadow: true, receiveShadow: true, ...props }, geometria, material);
}

const cilindro = (rTop: number, rBot: number, h: number, seg = 20, aberto = false) =>
  el("cylinderGeometry", { args: [rTop, rBot, h, seg, 1, aberto] });
const caixa = (w: number, h: number, d: number) => el("boxGeometry", { args: [w, h, d] });
const esfera = (r: number) => el("sphereGeometry", { args: [r, 20, 16] });
const toro = (r: number, tubo: number) => el("torusGeometry", { args: [r, tubo, 10, 32] });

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

// Mundo Z-up (como nas hidráulicas): cilindros nascem ao longo de Y.
const ROT_Z = [Math.PI / 2, 0, 0] as [number, number, number];
const ROT_X = [0, 0, Math.PI / 2] as [number, number, number];

function corLamina3D(laminaPct: number | undefined): {
  cor: string;
  emissive?: string;
  emissiveIntensity?: number;
} {
  if (typeof laminaPct !== "number" || !Number.isFinite(laminaPct)) return { cor: "#94a3b8" };
  if (laminaPct > 85) return { cor: "#dc2626", emissive: "#b91c1c", emissiveIntensity: 0.65 };
  if (laminaPct > 50) return { cor: "#d97706" };
  return { cor: "#0e8f66" };
}

function renderPv(ent: PvSaneamento3D, acoes: Acoes): Elem {
  const x = numero(ent.x, 0);
  const y = numero(ent.y, 0);
  const cotaFundo = numero(ent.cotaFundo, 0);
  const cotaTampa = Math.max(numero(ent.cotaTampa, cotaFundo), cotaFundo);
  const extravasando = pvExtravasa(ent);
  const geo = geometriaPoco3D(x, y, cotaFundo, cotaTampa, ent.diametroMm, nivelAguaPv(ent));
  const raio = geo.raio;

  const mConcreto = comRealce({ cor: "#9ca3af", roughness: 0.82, metalness: 0.06 }, acoes);
  const mTampao = comRealce({ cor: "#475569", roughness: 0.28, metalness: 0.92 }, acoes);
  const mAro = comRealce({ cor: "#334155", roughness: 0.36, metalness: 0.88 }, acoes);
  const mNivel = comRealce(
    extravasando
      ? { cor: "#ef4444", roughness: 0.24, metalness: 0.1, emissive: "#b91c1c", emissiveIntensity: 1 }
      : { cor: "#38bdf8", roughness: 0.24, metalness: 0.1, emissive: "#0284c7", emissiveIntensity: 0.55 },
    acoes,
  );
  const mAlerta = comRealce(
    { cor: "#dc2626", roughness: 0.3, metalness: 0.2, emissive: "#ef4444", emissiveIntensity: 1.1 },
    acoes,
  );

  const f: Elem[] = [];
  if (geo.altura > 1e-6) {
    f.push(
      malha(cilindro(raio, raio, geo.altura, 24), mConcreto, {
        position: [0, 0, geo.centro[2]],
        rotation: ROT_Z,
      }),
    );
    f.push(
      malha(toro(raio * 1.03, Math.max(0.015, raio * 0.055)), mNivel, {
        position: [0, 0, geo.nivelZ],
        castShadow: false,
      }),
    );
  }

  // Tampão metálico no topo.
  f.push(
    malha(cilindro(raio * 1.1, raio * 1.1, 0.06, 24), mTampao, {
      position: [0, 0, cotaTampa + 0.03],
      rotation: ROT_Z,
    }),
  );
  f.push(
    malha(toro(raio * 1.04, 0.022), mAro, {
      position: [0, 0, cotaTampa + 0.065],
      castShadow: false,
    }),
  );

  if (extravasando) {
    f.push(
      malha(toro(raio * 1.26, 0.035), mAlerta, {
        position: [0, 0, cotaTampa + 0.1],
        castShadow: false,
      }),
    );
  }

  return el("group", { position: [x, y, 0], ...eventos(ent.id, acoes) }, ...f);
}

function renderColetor(ent: ColetorSaneamento3D, acoes: Acoes): Elem {
  const geo = geometriaColetor3D(ent.de, ent.para, numero(ent.dnMm, 200));
  const cor = corLamina3D(ent.laminaPct);
  const mTubo = comRealce(
    {
      cor: cor.cor,
      roughness: 0.6,
      metalness: 0.18,
      emissive: cor.emissive,
      emissiveIntensity: cor.emissiveIntensity,
    },
    acoes,
  );
  const f: Elem[] = [];
  if (geo.comprimento > 1e-6) {
    f.push(
      malha(cilindro(geo.raio, geo.raio, geo.comprimento, 20), mTubo, {
        position: geo.meio,
        quaternion: geo.quaternion,
      }),
    );
  }
  return el("group", eventos(ent.id, acoes), ...f);
}

function renderElevatoria(ent: ElevatoriaSaneamento3D, acoes: Acoes): Elem {
  const x = numero(ent.x, 0);
  const y = numero(ent.y, 0);
  const cotaFundo = numero(ent.cotaFundo, 0);
  const cotaTampa = Math.max(numero(ent.cotaTampa, cotaFundo + 3), cotaFundo);
  const extravasando = pvExtravasa(ent);
  const nivel = extravasando ? 1 : clamp(numero(ent.laminaPct, 60) / 100, 0, 1);
  const geo = geometriaPoco3D(x, y, cotaFundo, cotaTampa, numero(ent.diametroMm, 1500), nivel);
  const raio = geo.raio;

  const mConcreto = comRealce({ cor: "#9ca3af", roughness: 0.82, metalness: 0.06 }, acoes);
  const mConcretoEscuro = comRealce({ cor: "#6b7280", roughness: 0.8, metalness: 0.08 }, acoes);
  const mTampao = comRealce({ cor: "#475569", roughness: 0.3, metalness: 0.9 }, acoes);
  const mCarcaca = comRealce({ cor: "#94a3b8", roughness: 0.28, metalness: 0.9 }, acoes);
  const mMotor = comRealce({ cor: "#2b4c6f", roughness: 0.38, metalness: 0.72 }, acoes);
  const mFlange = comRealce({ cor: "#cbd5e1", roughness: 0.22, metalness: 0.94 }, acoes);
  const mNivel = comRealce(
    extravasando
      ? { cor: "#ef4444", roughness: 0.24, metalness: 0.1, emissive: "#b91c1c", emissiveIntensity: 1 }
      : { cor: "#38bdf8", roughness: 0.24, metalness: 0.1, emissive: "#0284c7", emissiveIntensity: 0.55 },
    acoes,
  );
  const mAlerta = comRealce(
    { cor: "#dc2626", roughness: 0.3, metalness: 0.2, emissive: "#ef4444", emissiveIntensity: 1.1 },
    acoes,
  );

  const topo = cotaTampa;
  const f: Elem[] = [];

  if (geo.altura > 1e-6) {
    f.push(
      malha(cilindro(raio, raio, geo.altura, 24), mConcreto, {
        position: [0, 0, geo.centro[2]],
        rotation: ROT_Z,
      }),
    );
    f.push(
      malha(toro(raio * 1.03, Math.max(0.015, raio * 0.055)), mNivel, {
        position: [0, 0, geo.nivelZ],
        castShadow: false,
      }),
    );
  }

  f.push(
    malha(cilindro(raio * 1.08, raio * 1.08, 0.07, 24), mTampao, {
      position: [0, 0, topo + 0.035],
      rotation: ROT_Z,
    }),
  );

  // Conjunto motobomba sobre a laje de cobertura.
  f.push(malha(caixa(1.9, 1.3, 0.12), mConcretoEscuro, { position: [0, 0, topo + 0.13] }));
  f.push(malha(cilindro(0.34, 0.34, 0.42, 22), mCarcaca, { position: [0.32, 0, topo + 0.4], rotation: ROT_Z }));
  f.push(malha(cilindro(0.16, 0.16, 0.34, 18), mFlange, { position: [0.32, 0, topo + 0.78], rotation: ROT_Z }));
  f.push(malha(cilindro(0.24, 0.24, 0.06, 20), mFlange, { position: [0.32, 0, topo + 0.96], rotation: ROT_Z }));
  f.push(malha(cilindro(0.27, 0.27, 0.72, 20), mMotor, { position: [-0.42, 0, topo + 0.4], rotation: ROT_X }));
  for (const mx of [-0.62, -0.44, -0.26]) {
    f.push(malha(cilindro(0.295, 0.295, 0.03, 18), mMotor, { position: [mx, 0, topo + 0.4], rotation: ROT_X }));
  }
  f.push(malha(cilindro(0.08, 0.08, 0.26, 14), mFlange, { position: [-0.04, 0, topo + 0.4], rotation: ROT_X }));
  f.push(malha(esfera(0.1), mFlange, { position: [0.32, 0, topo + 1.02] }));

  if (extravasando) {
    f.push(
      malha(toro(raio * 1.26, 0.035), mAlerta, {
        position: [0, 0, topo + 0.11],
        castShadow: false,
      }),
    );
  }

  return el("group", { position: [x, y, 0], ...eventos(ent.id, acoes) }, ...f);
}

function renderOutfall(ent: OutfallSaneamento3D, acoes: Acoes): Elem {
  const x = numero(ent.x, 0);
  const y = numero(ent.y, 0);
  const cota = numero(ent.cota, 0);

  const mConcreto = comRealce({ cor: "#9ca3af", roughness: 0.85, metalness: 0.05 }, acoes);
  const mConcretoEscuro = comRealce({ cor: "#6b7280", roughness: 0.8, metalness: 0.08 }, acoes);
  const mTubo = comRealce({ cor: "#64748b", roughness: 0.34, metalness: 0.82 }, acoes);
  const mFlange = comRealce({ cor: "#cbd5e1", roughness: 0.24, metalness: 0.92 }, acoes);
  const mAgua = comRealce(
    { cor: "#38bdf8", roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.55, depthWrite: false },
    acoes,
  );
  const mOnda = comRealce(
    { cor: "#7dd3fc", roughness: 0.2, metalness: 0.05, emissive: "#0284c7", emissiveIntensity: 0.35 },
    acoes,
  );

  const f: Elem[] = [
    malha(caixa(0.36, 2.2, 1.5), mConcreto, { position: [0, 0, 0.75] }),
    malha(caixa(0.9, 2.4, 0.14), mConcretoEscuro, { position: [0.05, 0, 0.07] }),
    malha(cilindro(0.28, 0.28, 1.25, 22), mTubo, { position: [0.72, 0, 0.62], rotation: ROT_X }),
    malha(toro(0.32, 0.045), mFlange, { position: [1.34, 0, 0.62], rotation: [0, Math.PI / 2, 0] }),
    malha(caixa(0.95, 1.7, 0.1), mConcretoEscuro, { position: [0.95, 0, 0.38], rotation: [0, 0.34, 0] }),
    malha(cilindro(0.95, 0.95, 0.1, 3), mConcreto, { position: [1.6, 0, 0.06], rotation: ROT_Z }),
    malha(caixa(3.2, 3.4, 0.06), mAgua, { position: [2.3, 0, -0.01], castShadow: false }),
    malha(toro(0.52, 0.028), mOnda, { position: [1.85, 0, 0.045], castShadow: false }),
    malha(toro(0.86, 0.024), mOnda, { position: [2.05, 0, 0.048], castShadow: false }),
  ];

  return el("group", { position: [x, y, cota], ...eventos(ent.id, acoes) }, ...f);
}

function renderEntidade(ent: EntidadeSaneamento3D, acoes: Acoes): Elem {
  switch (ent.tipo) {
    case "pv":
      return renderPv(ent, acoes);
    case "coletor":
      return renderColetor(ent, acoes);
    case "elevatoria":
      return renderElevatoria(ent, acoes);
    case "outfall":
      return renderOutfall(ent, acoes);
  }
}

export interface CenaSaneamento3DProps {
  entidades: EntidadeSaneamento3D[];
  selecionadoId?: string | null;
  hoverId?: string | null;
  onSelecionar?: (id: string | null) => void;
  onHover?: (id: string | null) => void;
}

export function CenaSaneamento3D({
  entidades,
  selecionadoId = null,
  hoverId = null,
  onSelecionar,
  onHover,
}: CenaSaneamento3DProps): Elem {
  const filhos = entidades.map((ent) =>
    renderEntidade(ent, {
      selecionado: ent.id === selecionadoId,
      hover: ent.id === hoverId,
      onSelecionar,
      onHover,
    }),
  );
  return el("group", { name: "cena-saneamento-3d" }, ...filhos);
}

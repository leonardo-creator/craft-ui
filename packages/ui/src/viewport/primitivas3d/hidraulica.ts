import { createElement as h, type ReactElement } from "react";
import * as THREE from "three";
import type {
  BombaHidraulica,
  Entidade3DHidraulica,
  NoHidraulico,
  ReservatorioHidraulico,
  TanqueHidraulico,
  TubulacaoHidraulica,
  ValvulaHidraulica,
} from "./tipos";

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
const ROT_X = [0, 0, Math.PI / 2] as [number, number, number];

function renderTubo(ent: TubulacaoHidraulica, accoes: Acoes): Elem {
  const p1 = new THREE.Vector3(...ent.de);
  const p2 = new THREE.Vector3(...ent.para);
  const dir = p2.clone().sub(p1);
  const len = dir.length();
  const meio = p1.clone().add(p2).multiplyScalar(0.5);
  const raio = Math.max(0.02, (ent.diametro ?? 0.18) / 2);
  const quat =
    len > 1e-9
      ? new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
      : new THREE.Quaternion();
  const q: [number, number, number, number] = [quat.x, quat.y, quat.z, quat.w];
  const mTubo = comRealce({ cor: ent.cor ?? "#94a3b8", roughness: 0.28, metalness: 0.9 }, accoes);
  const mNo = comRealce({ cor: "#cbd5e1", roughness: 0.3, metalness: 0.85 }, accoes);
  const filhos: Elem[] = [];
  if (len > 1e-9) {
    filhos.push(malha(cilindro(raio, raio, len, 20), mTubo, { position: [meio.x, meio.y, meio.z], quaternion: q }));
  }
  filhos.push(malha(esfera(raio * 1.35), mNo, { position: ent.de }));
  filhos.push(malha(esfera(raio * 1.35), mNo, { position: ent.para }));
  return el("group", eventos(ent.id, accoes), ...filhos);
}

function renderRecipiente(ent: ReservatorioHidraulico | TanqueHidraulico, accoes: Acoes): Elem {
  const forma = ent.tipo === "reservatorio" ? "cilindrico" : (ent.forma ?? "retangular");
  const altura = Math.max(0.1, ent.altura ?? 2.8);
  const nivel = Math.min(1, Math.max(0, ent.nivelAgua ?? 0.65));
  const hAgua = altura * nivel;
  const baseH = 0.16;
  const mBase = comRealce({ cor: "#cbd5e1", roughness: 0.85, metalness: 0.08 }, accoes);
  const mCasco = comRealce(
    { cor: "#dbeafe", roughness: 0.18, metalness: 0.25, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide },
    accoes,
  );
  const mAgua = comRealce({ cor: "#38bdf8", roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.58 }, accoes);
  const mAro = comRealce({ cor: "#64748b", roughness: 0.3, metalness: 0.85 }, accoes);
  const filhos: Elem[] = [];
  if (forma === "cilindrico") {
    const r = Math.max(0.2, ent.raio ?? 1.2);
    filhos.push(malha(cilindro(r * 1.08, r * 1.08, baseH, 28), mBase, { position: [0, 0, baseH / 2], rotation: ROT_Z }));
    filhos.push(
      malha(cilindro(r, r, altura, 32, true), mCasco, { position: [0, 0, baseH + altura / 2], rotation: ROT_Z, castShadow: false }),
    );
    if (hAgua > 0.001) {
      filhos.push(
        malha(cilindro(r * 0.93, r * 0.93, hAgua, 32), mAgua, {
          position: [0, 0, baseH + hAgua / 2],
          rotation: ROT_Z,
          castShadow: false,
        }),
      );
    }
    filhos.push(malha(toro(r, 0.04), mAro, { position: [0, 0, baseH + altura] }));
  } else {
    const larg = Math.max(0.3, (ent.tipo === "tanque" ? ent.largura : undefined) ?? 2.4);
    const prof = Math.max(0.3, (ent.tipo === "tanque" ? ent.profundidade : undefined) ?? 1.8);
    filhos.push(malha(caixa(larg * 1.08, prof * 1.08, baseH), mBase, { position: [0, 0, baseH / 2] }));
    filhos.push(
      malha(caixa(larg, prof, altura), mCasco, { position: [0, 0, baseH + altura / 2], castShadow: false }),
    );
    if (hAgua > 0.001) {
      filhos.push(
        malha(caixa(larg * 0.95, prof * 0.95, hAgua), mAgua, {
          position: [0, 0, baseH + hAgua / 2],
          castShadow: false,
        }),
      );
    }
  }
  return el("group", { position: ent.posicao, ...eventos(ent.id, accoes) }, ...filhos);
}

function renderBomba(ent: BombaHidraulica, accoes: Acoes): Elem {
  const mBase = comRealce({ cor: "#1f2937", roughness: 0.6, metalness: 0.5 }, accoes);
  const mCarc = comRealce({ cor: "#94a3b8", roughness: 0.26, metalness: 0.9 }, accoes);
  const mMotor = comRealce({ cor: "#2b4c6f", roughness: 0.38, metalness: 0.72 }, accoes);
  const mFlange = comRealce({ cor: "#cbd5e1", roughness: 0.2, metalness: 0.95 }, accoes);
  const mEixo = comRealce({ cor: "#e2e8f0", roughness: 0.18, metalness: 1 }, accoes);
  const mEscuro = comRealce({ cor: "#334155", roughness: 0.42, metalness: 0.7 }, accoes);
  const f: Elem[] = [
    malha(caixa(1.7, 1.1, 0.12), mBase, { position: [0, 0, 0.06] }),
    malha(caixa(0.55, 0.6, 0.35), mCarc, { position: [0.25, 0, 0.3] }),
    malha(cilindro(0.38, 0.38, 0.42, 24), mCarc, { position: [0.25, 0, 0.62], rotation: ROT_X }),
    malha(cilindro(0.28, 0.28, 0.08, 20), mEscuro, { position: [0.49, 0, 0.62], rotation: ROT_X }),
    malha(toro(0.33, 0.04), mEscuro, { position: [0.46, 0, 0.62], rotation: [0, Math.PI / 2, 0] }),
    malha(caixa(0.55, 0.35, 0.28), mMotor, { position: [-0.42, 0, 0.27] }),
    malha(cilindro(0.25, 0.25, 0.68, 22), mMotor, { position: [-0.42, 0, 0.62], rotation: ROT_X }),
  ];
  for (const x of [-0.62, -0.42, -0.22]) {
    f.push(malha(cilindro(0.275, 0.275, 0.025, 20), mEscuro, { position: [x, 0, 0.62], rotation: ROT_X }));
  }
  f.push(malha(cilindro(0.22, 0.22, 0.08, 20), mEscuro, { position: [-0.78, 0, 0.62], rotation: ROT_X }));
  f.push(malha(cilindro(0.11, 0.11, 0.22, 16), mEixo, { position: [-0.03, 0, 0.62], rotation: ROT_X }));
  f.push(malha(cilindro(0.13, 0.13, 0.34, 18), mFlange, { position: [0.25, 0, 1.1], rotation: ROT_Z }));
  f.push(malha(cilindro(0.21, 0.21, 0.07, 22), mFlange, { position: [0.25, 0, 1.275], rotation: ROT_Z }));
  f.push(malha(cilindro(0.2, 0.2, 0.07, 22), mFlange, { position: [0.62, 0, 0.62], rotation: ROT_X }));
  for (const bx of [-0.72, 0.72]) {
    for (const by of [-0.42, 0.42]) {
      f.push(malha(cilindro(0.045, 0.045, 0.05, 10), mEixo, { position: [bx, by, 0.14] }));
    }
  }
  const extra: Props = { position: ent.posicao, scale: ent.escala ?? 1 };
  if (ent.rotacao) extra.rotation = ent.rotacao;
  return el("group", { ...extra, ...eventos(ent.id, accoes) }, ...f);
}

function renderValvula(ent: ValvulaHidraulica, accoes: Acoes): Elem {
  const mCorpo = comRealce({ cor: "#94a3b8", roughness: 0.3, metalness: 0.88 }, accoes);
  const mFlange = comRealce({ cor: "#64748b", roughness: 0.35, metalness: 0.85 }, accoes);
  const mVolante = comRealce({ cor: "#dc2626", roughness: 0.42, metalness: 0.35 }, accoes);
  const mHaste = comRealce({ cor: "#e2e8f0", roughness: 0.18, metalness: 1 }, accoes);
  const f: Elem[] = [
    malha(esfera(0.26), mCorpo, { scale: [1.25, 0.85, 0.85] }),
    malha(cilindro(0.31, 0.31, 0.075, 22), mFlange, { position: [-0.3, 0, 0], rotation: ROT_X }),
    malha(cilindro(0.31, 0.31, 0.075, 22), mFlange, { position: [0.3, 0, 0], rotation: ROT_X }),
    malha(cilindro(0.15, 0.15, 0.09, 18), mFlange, { position: [0, 0, 0.22], rotation: ROT_Z }),
    malha(cilindro(0.07, 0.07, 0.36, 14), mHaste, { position: [0, 0, 0.39], rotation: ROT_Z }),
    malha(toro(0.26, 0.045), mVolante, { position: [0, 0, 0.6] }),
    malha(cilindro(0.022, 0.022, 0.42, 10), mVolante, { position: [0, 0, 0.6], rotation: ROT_X }),
    malha(cilindro(0.022, 0.022, 0.42, 10), mVolante, { position: [0, 0, 0.6] }),
    malha(cilindro(0.06, 0.06, 0.08, 14), mVolante, { position: [0, 0, 0.6], rotation: ROT_Z }),
  ];
  const extra: Props = { position: ent.posicao, scale: ent.escala ?? 1 };
  if (ent.rotacao) extra.rotation = ent.rotacao;
  return el("group", { ...extra, ...eventos(ent.id, accoes) }, ...f);
}

function renderNo(ent: NoHidraulico, accoes: Acoes): Elem {
  const m = comRealce({ cor: "#cbd5e1", roughness: 0.28, metalness: 0.9 }, accoes);
  const g = eventos(ent.id, accoes);
  return el("group", { position: ent.posicao, ...g }, malha(esfera(ent.raio ?? 0.14), m));
}

function renderEntidade(ent: Entidade3DHidraulica, accoes: Acoes): Elem {
  switch (ent.tipo) {
    case "no":
      return renderNo(ent, accoes);
    case "tubulacao":
      return renderTubo(ent, accoes);
    case "reservatorio":
    case "tanque":
      return renderRecipiente(ent, accoes);
    case "bomba":
      return renderBomba(ent, accoes);
    case "valvula":
      return renderValvula(ent, accoes);
  }
}

export interface CenaHidraulica3DProps {
  entidades: Entidade3DHidraulica[];
  selecionadoId?: string | null;
  hoverId?: string | null;
  onSelecionar?: (id: string | null) => void;
  onHover?: (id: string | null) => void;
}

export function CenaHidraulica3D({
  entidades,
  selecionadoId = null,
  hoverId = null,
  onSelecionar,
  onHover,
}: CenaHidraulica3DProps): Elem {
  const filhos = entidades.map((ent) =>
    renderEntidade(ent, {
      selecionado: ent.id === selecionadoId,
      hover: ent.id === hoverId,
      onSelecionar,
      onHover,
    }),
  );
  return el("group", { name: "cena-hidraulica-3d" }, ...filhos);
}

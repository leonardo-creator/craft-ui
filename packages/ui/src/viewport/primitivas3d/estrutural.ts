/**
 * Primitivas 3D estruturais (R3F + PBR): pilares com seção real (retangular ou
 * circular) do nível base ao topo, vigas com seção retangular ou T alinhadas
 * por quaternion, lajes extrudadas pela espessura real e sapatas escalonadas
 * ou tronco-piramidais com pedestal opcional. Concreto fosco (roughness 0.85)
 * com `castShadow`/`receiveShadow` em todas as malhas.
 */
import { createElement as h, type ReactElement } from "react";
import * as THREE from "three";
import type { Vec3 } from "../geometria";

type Elem = ReactElement;
type Props = Record<string, unknown>;
const el = h as unknown as (tipo: string, props?: Props | null, ...filhos: Elem[]) => Elem;

export interface PontoPlano {
  x: number;
  y: number;
}

export interface PilarEstrutural3D {
  id: string;
  tipo: "pilar";
  nome?: string;
  x: number;
  y: number;
  /** Cota da base do pilar (m). */
  base: number;
  /** Cota do topo do pilar (m). */
  topo: number;
  /** Seção na direção local x (cm). Padrão 20. */
  larguraCm?: number;
  /** Seção na direção local y (cm). Padrão 40. */
  profundidadeCm?: number;
  forma?: "retangular" | "circular";
  /** Diâmetro da seção circular (cm). Padrão 60. */
  diametroCm?: number;
  /** Rotação da seção em torno do eixo vertical (graus). */
  rotacao?: number;
}

export interface VigaEstrutural3D {
  id: string;
  tipo: "viga";
  nome?: string;
  de: Vec3;
  para: Vec3;
  /** Largura da alma (cm). Padrão 15. */
  larguraCm?: number;
  /** Altura da seção (cm). Padrão 45. */
  alturaCm?: number;
  /** Seção retangular cheia ou T (mesa + alma). Padrão "retangular". */
  secao?: "retangular" | "T";
}

export interface LajeEstrutural3D {
  id: string;
  tipo: "laje";
  nome?: string;
  /** Contorno no plano XY (m). */
  poligono: PontoPlano[];
  /** Cota do topo da laje (m). Padrão 0. */
  cota?: number;
  /** Espessura real (cm). Padrão 12. */
  espessuraCm?: number;
  direcaoArmadura?: "x" | "y" | "duas";
}

export interface SapataEstrutural3D {
  id: string;
  tipo: "sapata";
  nome?: string;
  x: number;
  y: number;
  /** Cota de assentamento da sapata (m). Padrão 0. */
  cota?: number;
  larguraCm?: number;
  comprimentoCm?: number;
  alturaCm?: number;
  /** Altura do pedestal acima da sapata (cm; 0 ou omitido desliga). */
  alturaPedestalCm?: number;
  pedestalLarguraCm?: number;
  pedestalComprimentoCm?: number;
  rotacao?: number;
  forma?: "escalonada" | "tronco-piramidal";
}

export type EntidadeEstrutural3D =
  | PilarEstrutural3D
  | VigaEstrutural3D
  | LajeEstrutural3D
  | SapataEstrutural3D;

export type TipoEntidadeEstrutural3D = EntidadeEstrutural3D["tipo"];

const EPS = 1e-9;
const CM = 0.01;

function numero(valor: number | undefined, padrao: number): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : padrao;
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

export interface GeometriaPilar3D {
  forma: "retangular" | "circular";
  base: number;
  topo: number;
  altura: number;
  largura: number;
  profundidade: number;
  raio: number;
  rotacaoRad: number;
  centro: Vec3;
}

export function geometriaPilar3D(e: PilarEstrutural3D): GeometriaPilar3D {
  const base = numero(e.base, 0);
  const topoBruto = numero(e.topo, base);
  const topo = Math.max(topoBruto, base);
  const altura = Math.max(0, topo - base);
  const forma = e.forma === "circular" ? "circular" : "retangular";
  const largura = Math.max(0.02, numero(e.larguraCm, 20) * CM);
  const profundidade = Math.max(0.02, numero(e.profundidadeCm, 40) * CM);
  const raio = Math.max(0.02, (numero(e.diametroCm, 60) * CM) / 2);
  const x = numero(e.x, 0);
  const y = numero(e.y, 0);
  return {
    forma,
    base,
    topo,
    altura,
    largura,
    profundidade,
    raio,
    rotacaoRad: (numero(e.rotacao, 0) * Math.PI) / 180,
    centro: [x, y, base + altura / 2],
  };
}

export interface GeometriaViga3D {
  comprimento: number;
  meio: Vec3;
  quaternion: [number, number, number, number];
  /** Eixo local Y em coordenadas de mundo (largura da seção). */
  eixoY: Vec3;
  /** Eixo local Z em coordenadas de mundo (altura da seção, para cima). */
  eixoZ: Vec3;
  largura: number;
  altura: number;
  secao: "retangular" | "T";
}

/**
 * Alinha uma caixa de seção real ao eixo da viga: local X = comprimento,
 * local Y = largura, local Z = altura. Quaternion ortogonal e sempre válido.
 */
export function geometriaViga3D(
  de: Vec3,
  para: Vec3,
  larguraCm = 15,
  alturaCm = 45,
  secao: "retangular" | "T" = "retangular",
): GeometriaViga3D {
  const a = vec3Seguro(de);
  const b = vec3Seguro(para);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const bruto = Math.hypot(dx, dy, dz);
  const comprimento = Number.isFinite(bruto) ? bruto : 0;
  const meio: Vec3 = [a[0] + dx / 2, a[1] + dy / 2, a[2] + dz / 2];
  const largura = Math.max(0.02, numero(larguraCm, 15) * CM);
  const altura = Math.max(0.02, numero(alturaCm, 45) * CM);

  let quaternion: [number, number, number, number] = [0, 0, 0, 1];
  let eixoY: Vec3 = [0, 1, 0];
  let eixoZ: Vec3 = [0, 0, 1];

  if (comprimento > EPS) {
    const dir = new THREE.Vector3(dx / comprimento, dy / comprimento, dz / comprimento);
    const cima = new THREE.Vector3(0, 0, 1);
    let zLocal = cima.clone().addScaledVector(dir, -dir.dot(cima));
    if (zLocal.lengthSq() <= 1e-8) {
      const alternativa = new THREE.Vector3(0, 1, 0);
      zLocal = alternativa.addScaledVector(dir, -dir.dot(alternativa));
    }
    if (zLocal.lengthSq() > EPS) {
      zLocal.normalize();
      const yLocal = new THREE.Vector3().crossVectors(zLocal, dir).normalize();
      const matriz = new THREE.Matrix4().makeBasis(dir, yLocal, zLocal);
      const q = new THREE.Quaternion().setFromRotationMatrix(matriz);
      const valores: [number, number, number, number] = [q.x, q.y, q.z, q.w];
      if (valores.every(Number.isFinite)) {
        quaternion = valores;
        eixoY = [yLocal.x, yLocal.y, yLocal.z];
        eixoZ = [zLocal.x, zLocal.y, zLocal.z];
      }
    }
  }

  return { comprimento, meio, quaternion, eixoY, eixoZ, largura, altura, secao };
}

export interface GeometriaLaje3D {
  pontos: PontoPlano[];
  centro: PontoPlano;
  /** Contorno relativo ao centro, no plano local XY (z = 0). */
  contornoLocal: Vec3[];
  area: number;
  perimetro: number;
  espessura: number;
  cotaTopo: number;
  cotaBase: number;
}

function areaAnel(pontos: PontoPlano[]): number {
  let soma = 0;
  for (let i = 0; i < pontos.length; i++) {
    const a = pontos[i];
    const b = pontos[(i + 1) % pontos.length];
    soma += a.x * b.y - b.x * a.y;
  }
  return soma / 2;
}

function centroPoligono(pontos: PontoPlano[]): PontoPlano {
  if (pontos.length === 0) return { x: 0, y: 0 };
  let a2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pontos.length; i++) {
    const a = pontos[i];
    const b = pontos[(i + 1) % pontos.length];
    const cruz = a.x * b.y - b.x * a.y;
    a2 += cruz;
    cx += (a.x + b.x) * cruz;
    cy += (a.y + b.y) * cruz;
  }
  if (Math.abs(a2) > EPS) {
    const fator = 1 / (3 * a2);
    const x = cx * fator;
    const y = cy * fator;
    if (Number.isFinite(x) && Number.isFinite(y)) return { x, y };
  }
  let sx = 0;
  let sy = 0;
  for (const p of pontos) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / pontos.length, y: sy / pontos.length };
}

export function geometriaLaje3D(
  poligono: PontoPlano[] | undefined | null,
  cota = 0,
  espessuraCm = 12,
): GeometriaLaje3D {
  const pontos = Array.isArray(poligono)
    ? poligono.filter((p) => p != null && Number.isFinite(p.x) && Number.isFinite(p.y))
    : [];
  const centro = centroPoligono(pontos);

  let perimetro = 0;
  for (let i = 0; i < pontos.length; i++) {
    const a = pontos[i];
    const b = pontos[(i + 1) % pontos.length];
    const lado = Math.hypot(b.x - a.x, b.y - a.y);
    if (Number.isFinite(lado)) perimetro += lado;
  }
  const areaBruta = pontos.length >= 3 ? Math.abs(areaAnel(pontos)) : 0;

  const cotaTopo = numero(cota, 0);
  const espessura = Math.max(0.02, numero(espessuraCm, 12) * CM);
  return {
    pontos,
    centro,
    contornoLocal: pontos.map((p) => [p.x - centro.x, p.y - centro.y, 0] as Vec3),
    area: Number.isFinite(areaBruta) ? areaBruta : 0,
    perimetro: Number.isFinite(perimetro) ? perimetro : 0,
    espessura,
    cotaTopo,
    cotaBase: cotaTopo - espessura,
  };
}

export interface DegrauSapata3D {
  largura: number;
  comprimento: number;
  altura: number;
  /** Cota local da base do degrau, a partir da base da sapata. */
  z: number;
}

export interface GeometriaSapata3D {
  largura: number;
  comprimento: number;
  altura: number;
  base: number;
  topo: number;
  centro: Vec3;
  rotacaoRad: number;
  forma: "escalonada" | "tronco-piramidal";
  degraus: DegrauSapata3D[];
  pedestal: DegrauSapata3D | null;
  /** 8 vértices do tronco de pirâmide (locais); vazio no modo escalonado. */
  vertices: Vec3[];
}

/** 8 vértices de um tronco de pirâmide apoiado em z = 0 (mundo Z-up). */
export function verticesTroncoPiramidal(
  larguraBase: number,
  comprimentoBase: number,
  larguraTopo: number,
  comprimentoTopo: number,
  altura: number,
): Vec3[] {
  const lb = Math.max(0.01, numero(larguraBase, 1));
  const cb = Math.max(0.01, numero(comprimentoBase, 1));
  const lt = Math.max(0.01, numero(larguraTopo, lb));
  const ct = Math.max(0.01, numero(comprimentoTopo, cb));
  const h = Math.max(0.01, numero(altura, 1));
  const xb = lb / 2;
  const yb = cb / 2;
  const xt = lt / 2;
  const yt = ct / 2;
  return [
    [-xb, -yb, 0],
    [xb, -yb, 0],
    [xb, yb, 0],
    [-xb, yb, 0],
    [-xt, -yt, h],
    [xt, -yt, h],
    [xt, yt, h],
    [-xt, yt, h],
  ];
}

export function geometriaSapata3D(e: SapataEstrutural3D): GeometriaSapata3D {
  const largura = Math.max(0.1, numero(e.larguraCm, 120) * CM);
  const comprimento = Math.max(0.1, numero(e.comprimentoCm, 120) * CM);
  const altura = Math.max(0.05, numero(e.alturaCm, 40) * CM);
  const base = numero(e.cota, 0);
  const forma = e.forma === "tronco-piramidal" ? "tronco-piramidal" : "escalonada";
  const alturaPrimeiro = altura * 0.58;
  const alturaSegundo = altura - alturaPrimeiro;

  const degraus: DegrauSapata3D[] = [
    { largura, comprimento, altura: alturaPrimeiro, z: 0 },
    { largura: largura * 0.74, comprimento: comprimento * 0.74, altura: alturaSegundo, z: alturaPrimeiro },
  ];

  const alturaPedestal = numero(e.alturaPedestalCm, 0) * CM;
  const pedestal: DegrauSapata3D | null =
    alturaPedestal > EPS
      ? {
          largura: Math.max(0.1, numero(e.pedestalLarguraCm, 30) * CM),
          comprimento: Math.max(0.1, numero(e.pedestalComprimentoCm, 30) * CM),
          altura: alturaPedestal,
          z: altura,
        }
      : null;

  const vertices =
    forma === "tronco-piramidal"
      ? verticesTroncoPiramidal(largura, comprimento, largura * 0.62, comprimento * 0.62, altura)
      : [];

  const x = numero(e.x, 0);
  const y = numero(e.y, 0);
  return {
    largura,
    comprimento,
    altura,
    base,
    topo: base + altura,
    centro: [x, y, base + altura / 2],
    rotacaoRad: (numero(e.rotacao, 0) * Math.PI) / 180,
    forma,
    degraus,
    pedestal,
    vertices,
  };
}

function malha(geometria: Elem, material: Elem, props: Props = {}): Elem {
  return el("mesh", { castShadow: true, receiveShadow: true, ...props }, geometria, material);
}

const cilindro = (rTop: number, rBot: number, h: number, seg = 20, aberto = false) =>
  el("cylinderGeometry", { args: [rTop, rBot, h, seg, 1, aberto] });
const caixa = (w: number, h: number, d: number) => el("boxGeometry", { args: [w, h, d] });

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
  const p: Props = { color: o.cor, roughness: o.roughness ?? 0.85, metalness: o.metalness ?? 0.04 };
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

const INDICES_TRONCO = [
  0, 2, 1, 0, 3, 2,
  4, 5, 6, 4, 6, 7,
  0, 1, 5, 0, 5, 4,
  1, 2, 6, 1, 6, 5,
  2, 3, 7, 2, 7, 6,
  3, 0, 4, 3, 4, 7,
];

function deslocar(p: Vec3, direcao: Vec3, distancia: number): [number, number, number] {
  return [p[0] + direcao[0] * distancia, p[1] + direcao[1] * distancia, p[2] + direcao[2] * distancia];
}

function renderPilar(ent: PilarEstrutural3D, acoes: Acoes): Elem {
  const geo = geometriaPilar3D(ent);
  const mConcreto = comRealce({ cor: "#d1d5db", roughness: 0.85, metalness: 0.04 }, acoes);
  const filhos: Elem[] = [];

  if (geo.altura > 1e-6) {
    if (geo.forma === "circular") {
      filhos.push(
        malha(cilindro(geo.raio, geo.raio, geo.altura, 28), mConcreto, {
          position: [0, 0, geo.altura / 2],
          rotation: ROT_Z,
        }),
      );
    } else {
      filhos.push(
        malha(caixa(geo.largura, geo.profundidade, geo.altura), mConcreto, {
          position: [0, 0, geo.altura / 2],
          rotation: [0, 0, geo.rotacaoRad],
        }),
      );
    }
  }

  return el(
    "group",
    { position: [numero(ent.x, 0), numero(ent.y, 0), geo.base], ...eventos(ent.id, acoes) },
    ...filhos,
  );
}

function renderViga(ent: VigaEstrutural3D, acoes: Acoes): Elem {
  const geo = geometriaViga3D(ent.de, ent.para, ent.larguraCm, ent.alturaCm, ent.secao);
  const mConcreto = comRealce({ cor: "#d6d9dd", roughness: 0.85, metalness: 0.04 }, acoes);
  const filhos: Elem[] = [];

  if (geo.comprimento > 1e-6) {
    if (geo.secao === "T") {
      const alturaMesa = Math.max(0.04, geo.altura * 0.28);
      const alturaAlma = geo.altura - alturaMesa;
      const larguraAlma = Math.max(0.06, geo.largura * 0.4);
      const deslocamentoMesa = geo.altura / 2 - alturaMesa / 2;
      const deslocamentoAlma = -geo.altura / 2 + alturaAlma / 2;
      filhos.push(
        malha(caixa(geo.comprimento, geo.largura, alturaMesa), mConcreto, {
          position: deslocar(geo.meio, geo.eixoZ, deslocamentoMesa),
          quaternion: geo.quaternion,
        }),
      );
      filhos.push(
        malha(caixa(geo.comprimento, larguraAlma, alturaAlma), mConcreto, {
          position: deslocar(geo.meio, geo.eixoZ, deslocamentoAlma),
          quaternion: geo.quaternion,
        }),
      );
    } else {
      filhos.push(
        malha(caixa(geo.comprimento, geo.largura, geo.altura), mConcreto, {
          position: geo.meio,
          quaternion: geo.quaternion,
        }),
      );
    }
  }

  return el("group", eventos(ent.id, acoes), ...filhos);
}

function renderLaje(ent: LajeEstrutural3D, acoes: Acoes): Elem {
  const geo = geometriaLaje3D(ent.poligono, ent.cota, ent.espessuraCm);
  const mConcreto = comRealce({ cor: "#c9cdd2", roughness: 0.85, metalness: 0.03 }, acoes);
  const filhos: Elem[] = [];

  if (geo.pontos.length >= 3) {
    const contorno = geo.contornoLocal;
    const forma = new THREE.Shape();
    forma.moveTo(contorno[0][0], contorno[0][1]);
    for (let i = 1; i < contorno.length; i++) forma.lineTo(contorno[i][0], contorno[i][1]);
    forma.closePath();
    const geometria = el("extrudeGeometry", {
      args: [forma, { depth: geo.espessura, bevelEnabled: false, steps: 1 }],
    });
    filhos.push(
      malha(geometria, mConcreto, {
        position: [geo.centro.x, geo.centro.y, geo.cotaBase],
      }),
    );
  }

  return el("group", eventos(ent.id, acoes), ...filhos);
}

function renderSapata(ent: SapataEstrutural3D, acoes: Acoes): Elem {
  const geo = geometriaSapata3D(ent);
  const mConcreto = comRealce({ cor: "#b4b9bf", roughness: 0.85, metalness: 0.04 }, acoes);
  const mPedestal = comRealce({ cor: "#c3c8ce", roughness: 0.85, metalness: 0.04 }, acoes);
  const filhos: Elem[] = [];

  if (geo.forma === "tronco-piramidal" && geo.vertices.length === 8) {
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(geo.vertices.flat()), 3),
    );
    geometria.setIndex(INDICES_TRONCO);
    geometria.computeVertexNormals();
    filhos.push(el("mesh", { geometry: geometria, castShadow: true, receiveShadow: true }, mConcreto));
  } else {
    for (const degrau of geo.degraus) {
      filhos.push(
        malha(caixa(degrau.largura, degrau.comprimento, degrau.altura), mConcreto, {
          position: [0, 0, degrau.z + degrau.altura / 2],
        }),
      );
    }
  }

  if (geo.pedestal) {
    filhos.push(
      malha(caixa(geo.pedestal.largura, geo.pedestal.comprimento, geo.pedestal.altura), mPedestal, {
        position: [0, 0, geo.pedestal.z + geo.pedestal.altura / 2],
      }),
    );
  }

  return el(
    "group",
    {
      position: [numero(ent.x, 0), numero(ent.y, 0), geo.base],
      rotation: [0, 0, geo.rotacaoRad],
      ...eventos(ent.id, acoes),
    },
    ...filhos,
  );
}

function renderEntidade(ent: EntidadeEstrutural3D, acoes: Acoes): Elem {
  switch (ent.tipo) {
    case "pilar":
      return renderPilar(ent, acoes);
    case "viga":
      return renderViga(ent, acoes);
    case "laje":
      return renderLaje(ent, acoes);
    case "sapata":
      return renderSapata(ent, acoes);
  }
}

export interface CenaEstrutural3DProps {
  entidades: EntidadeEstrutural3D[];
  selecionadoId?: string | null;
  hoverId?: string | null;
  onSelecionar?: (id: string | null) => void;
  onHover?: (id: string | null) => void;
}

export function CenaEstrutural3D({
  entidades,
  selecionadoId = null,
  hoverId = null,
  onSelecionar,
  onHover,
}: CenaEstrutural3DProps): Elem {
  const filhos = entidades.map((ent) =>
    renderEntidade(ent, {
      selecionado: ent.id === selecionadoId,
      hover: ent.id === hoverId,
      onSelecionar,
      onHover,
    }),
  );
  return el("group", { name: "cena-estrutural-3d" }, ...filhos);
}

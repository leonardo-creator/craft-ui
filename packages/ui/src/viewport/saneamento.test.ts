import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import type { Vec3 } from "./geometria";
import type { EstadoRender2D, Vista2D } from "./renderers2d/tipos";
import {
  centroEntidadeSaneamento2D,
  emExtravasamento,
  rendererSaneamento2D,
  type BaciaSaneamento2D,
  type ColetorSaneamento2D,
  type ElevatoriaSaneamento2D,
  type EntidadeSaneamento2D,
  type OutfallSaneamento2D,
  type PvSaneamento2D,
} from "./renderers2d/saneamento";
import {
  CenaSaneamento3D,
  declividadeEntrePontos,
  distanciaHorizontal3D,
  geometriaColetor3D,
  geometriaPoco3D,
  nivelAguaPv,
  profundidadePoco,
  pvExtravasa,
  type ColetorSaneamento3D,
  type ElevatoriaSaneamento3D,
  type EntidadeSaneamento3D,
  type OutfallSaneamento3D,
  type PvSaneamento3D,
} from "./primitivas3d/saneamento";

const vistaBase: Vista2D = { cx: 500040, cy: 7500030, escala: 0.5, largura: 800, altura: 600 };

function estado(overrides: Partial<EstadoRender2D> = {}): EstadoRender2D {
  return {
    zoom: vistaBase.escala,
    tema: "claro",
    selecionado: false,
    hover: false,
    arrastando: false,
    vista: vistaBase,
    ...overrides,
  };
}

interface Chamada {
  metodo: string;
  args: number[];
}

interface CtxFalso {
  ctx: CanvasRenderingContext2D;
  chamadas: Chamada[];
  estilos: { stroke: string[]; fill: string[] };
}

function criarCtxFalso(): CtxFalso {
  const chamadas: Chamada[] = [];
  const estilos = { stroke: [] as string[], fill: [] as string[] };
  const registrar =
    (metodo: string) =>
    (...args: number[]) => {
      chamadas.push({ metodo, args });
    };
  let strokeStyle = "";
  let fillStyle = "";
  const ctx: Record<string, unknown> = {
    lineWidth: 1,
    font: "",
    textAlign: "left",
    textBaseline: "middle",
    lineCap: "butt",
    lineJoin: "miter",
    save: registrar("save"),
    restore: registrar("restore"),
    beginPath: registrar("beginPath"),
    closePath: registrar("closePath"),
    moveTo: registrar("moveTo"),
    lineTo: registrar("lineTo"),
    quadraticCurveTo: registrar("quadraticCurveTo"),
    arc: registrar("arc"),
    fill: registrar("fill"),
    stroke: registrar("stroke"),
    fillRect: registrar("fillRect"),
    clip: registrar("clip"),
    translate: registrar("translate"),
    rotate: registrar("rotate"),
    setLineDash: () => {},
    fillText: (_texto: string, x: number, y: number) => {
      chamadas.push({ metodo: "fillText", args: [x, y] });
    },
    measureText: (texto: string) => ({ width: texto.length * 6 }),
  };
  Object.defineProperty(ctx, "strokeStyle", {
    get: () => strokeStyle,
    set: (valor: string) => {
      strokeStyle = String(valor);
      estilos.stroke.push(strokeStyle);
    },
  });
  Object.defineProperty(ctx, "fillStyle", {
    get: () => fillStyle,
    set: (valor: string) => {
      fillStyle = String(valor);
      estilos.fill.push(fillStyle);
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, chamadas, estilos };
}

const pv: PvSaneamento2D = {
  id: "pv-1",
  tipo: "pv",
  nome: "PV 01",
  x: 500010,
  y: 7500020,
  cotaTampa: 720.5,
  cotaFundo: 716.2,
  diametroMm: 1000,
};

const coletor: ColetorSaneamento2D = {
  id: "c-1",
  tipo: "coletor",
  de: { x: 500010, y: 7500020 },
  para: { x: 500060, y: 7500040 },
  dnMm: 200,
  declividade: 0.005,
  laminaPct: 60,
  vazaoLs: 12.4,
};

const elevatoria: ElevatoriaSaneamento2D = {
  id: "ee-1",
  tipo: "elevatoria",
  x: 500100,
  y: 7500060,
  vazaoLs: 15,
  potenciaKw: 7.5,
};

const outfall: OutfallSaneamento2D = {
  id: "of-1",
  tipo: "outfall",
  x: 500150,
  y: 7500080,
  corpoReceptor: "Córrego",
  vazaoLs: 18,
  cota: 705.2,
};

const baciaPoligono: BaciaSaneamento2D = {
  id: "b-1",
  tipo: "bacia",
  nome: "Bacia 01",
  x: 500040,
  y: 7500030,
  poligono: [
    { x: 500000, y: 7500000 },
    { x: 500080, y: 7500000 },
    { x: 500080, y: 7500060 },
    { x: 500000, y: 7500060 },
  ],
  areaHa: 4.8,
};

const baciaSemPoligono: BaciaSaneamento2D = {
  id: "b-2",
  tipo: "bacia",
  x: 500200,
  y: 7500100,
};

const todas2D: EntidadeSaneamento2D[] = [pv, coletor, elevatoria, outfall, baciaPoligono];

const bboxDe = (e: EntidadeSaneamento2D) => rendererSaneamento2D.bbox(e);
const snapDe = (e: EntidadeSaneamento2D) => rendererSaneamento2D.pontosSnap(e);
const segsDe = (e: EntidadeSaneamento2D) => (rendererSaneamento2D.segmentos ? rendererSaneamento2D.segmentos(e) : []);

describe("rendererSaneamento2D — bbox, snap e segmentos", () => {
  it("identifica pelo id e calcula centro", () => {
    expect(rendererSaneamento2D.id(pv)).toBe("pv-1");
    expect(rendererSaneamento2D.id(coletor)).toBe("c-1");
    expect(centroEntidadeSaneamento2D(pv)).toEqual({ x: 500010, y: 7500020 });
    expect(centroEntidadeSaneamento2D(coletor)).toEqual({ x: 500035, y: 7500030 });
  });

  it("bbox de PV, coletor, elevatória, outfall e bacia (com e sem polígono)", () => {
    const bPv = bboxDe(pv);
    expect(bPv.minX).toBeCloseTo(500009.5, 6);
    expect(bPv.minY).toBeCloseTo(7500019.5, 6);
    expect(bPv.maxX).toBeCloseTo(500010.5, 6);
    expect(bPv.maxY).toBeCloseTo(7500020.5, 6);

    const bCol = bboxDe(coletor);
    expect(bCol.minX).toBeCloseTo(500009.75, 6);
    expect(bCol.minY).toBeCloseTo(7500019.75, 6);
    expect(bCol.maxX).toBeCloseTo(500060.25, 6);
    expect(bCol.maxY).toBeCloseTo(7500040.25, 6);

    const bEe = bboxDe(elevatoria);
    expect(bEe.minX).toBeCloseTo(500098.5, 6);
    expect(bEe.maxY).toBeCloseTo(7500061.5, 6);

    const bOf = bboxDe(outfall);
    expect(bOf.minX).toBeCloseTo(500148.8, 6);
    expect(bOf.maxY).toBeCloseTo(7500081.2, 6);

    const bBacia = bboxDe(baciaPoligono);
    expect(bBacia).toEqual({ minX: 500000, minY: 7500000, maxX: 500080, maxY: 7500060 });

    const bBaciaSemPol = bboxDe(baciaSemPoligono);
    expect(bBaciaSemPol.minX).toBeCloseTo(500196, 6);
    expect(bBaciaSemPol.maxY).toBeCloseTo(7500104, 6);

    for (const ent of [...todas2D, baciaSemPoligono]) {
      const b = bboxDe(ent);
      expect([b.minX, b.minY, b.maxX, b.maxY].every(Number.isFinite)).toBe(true);
      expect(b.maxX).toBeGreaterThanOrEqual(b.minX);
      expect(b.maxY).toBeGreaterThanOrEqual(b.minY);
    }
  });

  it("pontos de snap para todos os tipos", () => {
    const sPv = snapDe(pv);
    expect(sPv).toHaveLength(5);
    expect(sPv[0]).toEqual({ ponto: { x: 500010, y: 7500020 }, tipo: "no" });
    expect(sPv[1].ponto.x).toBeCloseTo(500010.5, 6);
    expect(sPv[3].ponto.y).toBeCloseTo(7500020.5, 6);

    const sCol = snapDe(coletor);
    expect(sCol).toHaveLength(3);
    expect(sCol[0]).toEqual({ ponto: coletor.de, tipo: "no" });
    expect(sCol[1]).toEqual({ ponto: coletor.para, tipo: "no" });
    expect(sCol[2]).toEqual({ ponto: { x: 500035, y: 7500030 }, tipo: "meio" });

    const sEe = snapDe(elevatoria);
    expect(sEe).toHaveLength(5);
    expect(sEe[0]).toEqual({ ponto: { x: 500100, y: 7500060 }, tipo: "no" });
    expect(sEe[1].ponto.x).toBeCloseTo(500101.5, 6);
    expect(sEe[2].ponto.x).toBeCloseTo(500098.5, 6);
    expect(sEe[3].ponto.y).toBeCloseTo(7500061.5, 6);
    expect(sEe[4].ponto.y).toBeCloseTo(7500058.5, 6);

    const sOf = snapDe(outfall);
    expect(sOf).toHaveLength(5);
    expect(sOf[1].ponto.x).toBeCloseTo(500151.2, 6);
    expect(sOf[2].ponto.x).toBeCloseTo(500148.8, 6);

    const sBacia = snapDe(baciaPoligono);
    expect(sBacia).toHaveLength(5);
    expect(sBacia[0]).toEqual({ ponto: { x: 500040, y: 7500030 }, tipo: "no" });
    expect(sBacia[1]).toEqual({ ponto: { x: 500000, y: 7500000 }, tipo: "no" });
    expect(sBacia[4]).toEqual({ ponto: { x: 500000, y: 7500060 }, tipo: "no" });

    const sBaciaSemPol = snapDe(baciaSemPoligono);
    expect(sBaciaSemPol).toHaveLength(5);
    expect(sBaciaSemPol[1].ponto.x).toBeCloseTo(500204, 6);
    expect(sBaciaSemPol[3].ponto.y).toBeCloseTo(7500104, 6);
  });

  it("segmentos para coletor, bacia e símbolos pontuais", () => {
    expect(segsDe(coletor)).toEqual([[coletor.de, coletor.para]]);
    expect(segsDe(pv)).toEqual([]);
    expect(segsDe(elevatoria)).toEqual([]);
    expect(segsDe(outfall)).toEqual([]);
    expect(segsDe(baciaSemPoligono)).toEqual([]);

    const segsBacia = segsDe(baciaPoligono);
    expect(segsBacia).toHaveLength(4);
    expect(segsBacia[0]).toEqual([baciaPoligono.poligono![0], baciaPoligono.poligono![1]]);
    expect(segsBacia[3]).toEqual([baciaPoligono.poligono![3], baciaPoligono.poligono![0]]);
  });
});

describe("rendererSaneamento2D — desenho", () => {
  it("desenha todos os tipos em coordenadas UTM sem NaN", () => {
    for (const ent of [...todas2D, baciaSemPoligono]) {
      const { ctx, chamadas } = criarCtxFalso();
      expect(() => rendererSaneamento2D.desenhar(ctx, ent, estado())).not.toThrow();
      expect(chamadas.length).toBeGreaterThan(3);
      for (const chamada of chamadas) {
        for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
      }
    }
  });

  it("desenha preview sem NaN", () => {
    const preview = rendererSaneamento2D.desenharPreview;
    expect(preview).toBeDefined();
    const { ctx, chamadas } = criarCtxFalso();
    preview?.(ctx, coletor.de, coletor.para, estado({ selecionado: true }));
    expect(chamadas.length).toBeGreaterThan(5);
    for (const chamada of chamadas) {
      for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
    }
  });

  it("realça PV em extravasamento com a cor de erro (--cr-erro) do tema", () => {
    expect(emExtravasamento({ alertaExtravasamento: true })).toBe(true);
    expect(emExtravasamento({ laminaPct: 85.1 })).toBe(true);
    expect(emExtravasamento({ laminaPct: 85 })).toBe(false);

    const pvExtravasando: PvSaneamento2D = { ...pv, laminaPct: 92 };
    const claro = criarCtxFalso();
    rendererSaneamento2D.desenhar(claro.ctx, pvExtravasando, estado({ tema: "claro" }));
    expect(claro.estilos.stroke).toContain("#dc2626");
    expect(claro.estilos.fill).toContain("#fef2f2");

    const escuro = criarCtxFalso();
    rendererSaneamento2D.desenhar(escuro.ctx, pvExtravasando, estado({ tema: "escuro" }));
    expect(escuro.estilos.stroke).toContain("#d63737");

    const normal = criarCtxFalso();
    rendererSaneamento2D.desenhar(normal.ctx, pv, estado({ tema: "claro" }));
    expect(normal.estilos.stroke).not.toContain("#dc2626");
  });

  it("aplica cor semântica de lâmina nos coletores", () => {
    const casos: Array<[number, string]> = [
      [20, "#15803d"],
      [65, "#b45309"],
      [92, "#dc2626"],
    ];
    for (const [laminaPct, cor] of casos) {
      const { ctx, estilos } = criarCtxFalso();
      rendererSaneamento2D.desenhar(ctx, { ...coletor, laminaPct }, estado());
      expect(estilos.stroke).toContain(cor);
    }
  });
});

describe("primitivas 3D — helpers puros de profundidade e caimento", () => {
  it("profundidadePoco é finita e nunca negativa", () => {
    expect(profundidadePoco(720.5, 716.2)).toBeCloseTo(4.3, 9);
    expect(profundidadePoco(716.2, 720.5)).toBe(0);
    expect(profundidadePoco(10, 10)).toBe(0);
    expect(profundidadePoco(Number.NaN, 100)).toBe(0);
    expect(profundidadePoco(100, Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("geometriaPoco3D posiciona o cilindro real em UTM grande", () => {
    const geo = geometriaPoco3D(500000, 7500000, 716.2, 720.5, 1000, 0.5);
    expect(geo.altura).toBeCloseTo(4.3, 9);
    expect(geo.raio).toBeCloseTo(0.5, 9);
    expect(geo.centro[0]).toBe(500000);
    expect(geo.centro[1]).toBe(7500000);
    expect(geo.centro[2]).toBeCloseTo(718.35, 9);
    expect(geo.nivelZ).toBeCloseTo(718.35, 9);

    const invertido = geometriaPoco3D(500000, 7500000, 720.5, 716.2, 1000, 0.8);
    expect(invertido.altura).toBe(0);
    expect(invertido.centro.every(Number.isFinite)).toBe(true);
    expect(invertido.nivelZ).toBeCloseTo(720.5, 9);
  });

  it("distância horizontal e declividade em UTM, zero e negativa sem NaN", () => {
    const a: Vec3 = [500000, 7500000, 720];
    const b: Vec3 = [500100, 7500000, 719];
    expect(distanciaHorizontal3D(a, b)).toBeCloseTo(100, 9);
    expect(declividadeEntrePontos(a, b)).toBeCloseTo(0.01, 9);

    const plano: Vec3 = [500100, 7500000, 720];
    const zero = declividadeEntrePontos(a, plano);
    expect(zero).toBe(0);
    expect(Number.isFinite(zero)).toBe(true);

    const subindo: Vec3 = [500100, 7500000, 720.5];
    const negativa = declividadeEntrePontos(a, subindo);
    expect(negativa).toBeCloseTo(-0.005, 9);
    expect(Number.isFinite(negativa)).toBe(true);

    expect(declividadeEntrePontos(a, a)).toBe(0);
    expect(declividadeEntrePontos([Number.NaN, 0, 0], b)).toBe(0);
    expect(declividadeEntrePontos(a, [500100, Number.POSITIVE_INFINITY, 719])).toBe(0);
    expect(distanciaHorizontal3D([Number.NaN, 0, 0], b)).toBe(0);

    // Deslocamentos submétricos em UTM preservam precisão.
    const c: Vec3 = [500000.5, 7500000.5, 700.5];
    const d: Vec3 = [500001, 7500001, 700];
    expect(distanciaHorizontal3D(c, d)).toBeCloseTo(Math.hypot(0.5, 0.5), 9);
    expect(declividadeEntrePontos(c, d)).toBeCloseTo(0.5 / Math.hypot(0.5, 0.5), 9);
  });

  it("geometriaColetor3D inclina o cilindro por quaternion (zero/negativa/UTM)", () => {
    const de: Vec3 = [500000, 7500000, 720];
    const para: Vec3 = [500100, 7500000, 719];
    const geo = geometriaColetor3D(de, para, 200);
    const comprimento = Math.hypot(100, 1);
    expect(geo.comprimento).toBeCloseTo(comprimento, 9);
    expect(geo.horizontal).toBeCloseTo(100, 9);
    expect(geo.declividade).toBeCloseTo(0.01, 9);
    expect(geo.raio).toBeCloseTo(0.1, 9);
    expect(geo.meio[0]).toBeCloseTo(500050, 9);
    expect(geo.meio[1]).toBeCloseTo(7500000, 9);
    expect(geo.meio[2]).toBeCloseTo(719.5, 9);
    expect(geo.quaternion.every(Number.isFinite)).toBe(true);
    expect(Math.hypot(...geo.quaternion)).toBeCloseTo(1, 6);

    const [qx, qy, qz, qw] = geo.quaternion;
    const direcao = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(qx, qy, qz, qw));
    expect(direcao.x).toBeCloseTo(100 / comprimento, 6);
    expect(direcao.y).toBeCloseTo(0, 6);
    expect(direcao.z).toBeCloseTo(-1 / comprimento, 6);

    const plano = geometriaColetor3D([500000, 7500000, 720], [500080, 7500060, 720], 400);
    expect(plano.declividade).toBe(0);
    expect(plano.quaternion.every(Number.isFinite)).toBe(true);
    expect(Math.hypot(...plano.quaternion)).toBeCloseTo(1, 6);

    const negativo = geometriaColetor3D([500000, 7500000, 719], [500080, 7500060, 720], 400);
    expect(negativo.declividade).toBeLessThan(0);
    expect(Number.isFinite(negativo.declividade)).toBe(true);
    expect(negativo.quaternion.every(Number.isFinite)).toBe(true);

    const nulo = geometriaColetor3D([500000, 7500000, 720], [500000, 7500000, 720], 300);
    expect(nulo.comprimento).toBe(0);
    expect(nulo.horizontal).toBe(0);
    expect(nulo.declividade).toBe(0);
    expect(nulo.quaternion).toEqual([0, 0, 0, 1]);
    expect(nulo.meio).toEqual([500000, 7500000, 720]);
    expect(nulo.raio).toBeCloseTo(0.15, 9);

    const invalido = geometriaColetor3D([Number.NaN, 0, 0], [Number.POSITIVE_INFINITY, 0, 0], 200);
    expect(invalido.comprimento).toBe(0);
    expect(invalido.quaternion.every(Number.isFinite)).toBe(true);
  });

  it("indicador de nível e extravasamento do PV", () => {
    expect(nivelAguaPv({ laminaPct: 40 })).toBeCloseTo(0.4, 9);
    expect(nivelAguaPv({ laminaPct: 140 })).toBe(1);
    expect(nivelAguaPv({ alertaExtravasamento: true })).toBe(1);
    expect(nivelAguaPv({})).toBeCloseTo(0.65, 9);

    expect(pvExtravasa({ laminaPct: 86 })).toBe(true);
    expect(pvExtravasa({ laminaPct: 85 })).toBe(false);
    expect(pvExtravasa({ alertaExtravasamento: true })).toBe(true);
  });
});

type ElemR3F = { type: string; props: Record<string, unknown> };

function coletarElementos(no: unknown, saida: ElemR3F[] = []): ElemR3F[] {
  if (Array.isArray(no)) {
    for (const item of no) coletarElementos(item, saida);
    return saida;
  }
  if (no && typeof no === "object" && "type" in no && "props" in no) {
    const elemento = no as ElemR3F;
    saida.push(elemento);
    const filhos = elemento.props.children;
    if (filhos !== undefined) coletarElementos(filhos, saida);
  }
  return saida;
}

function valorFinito(valor: unknown): boolean {
  if (typeof valor === "number") return Number.isFinite(valor);
  if (typeof valor === "function") return true;
  if (Array.isArray(valor)) return valor.every(valorFinito);
  if (valor && typeof valor === "object") {
    return Object.values(valor as Record<string, unknown>).every(valorFinito);
  }
  return true;
}

function propsNumericosFinitos(props: Record<string, unknown>): boolean {
  return Object.entries(props).every(([chave, valor]) => chave === "children" || valorFinito(valor));
}

const pv3: PvSaneamento3D = {
  id: "pv-3d",
  tipo: "pv",
  nome: "PV 3D",
  x: 500000,
  y: 7500000,
  cotaTampa: 720.5,
  cotaFundo: 716.2,
  diametroMm: 1000,
  laminaPct: 50,
};

const coletor3: ColetorSaneamento3D = {
  id: "col-3d",
  tipo: "coletor",
  de: [500000, 7500000, 716.2],
  para: [500050, 7500010, 716.0],
  dnMm: 200,
  declividade: 0.0037,
  laminaPct: 65,
};

const elevatoria3: ElevatoriaSaneamento3D = {
  id: "ee-3d",
  tipo: "elevatoria",
  x: 500100,
  y: 7500050,
  cotaFundo: 710,
  cotaTampa: 713,
  diametroMm: 1500,
  laminaPct: 55,
};

const outfall3: OutfallSaneamento3D = {
  id: "out-3d",
  tipo: "outfall",
  x: 500180,
  y: 7500070,
  cota: 708.5,
  corpoReceptor: "Rio",
};

const entidades3D: EntidadeSaneamento3D[] = [pv3, coletor3, elevatoria3, outfall3];

describe("CenaSaneamento3D", () => {
  it("renderiza todos os tipos com PBR, geometria real e props finitas", () => {
    const cena = CenaSaneamento3D({ entidades: entidades3D });
    const els = coletarElementos(cena);
    expect(els[0].type).toBe("group");
    expect(els[0].props.name).toBe("cena-saneamento-3d");
    expect(els.some((e) => e.type === "cylinderGeometry")).toBe(true);
    expect(els.some((e) => e.type === "torusGeometry")).toBe(true);
    expect(els.some((e) => e.type === "boxGeometry")).toBe(true);

    const materiais = els.filter((e) => e.type === "meshStandardMaterial");
    expect(materiais.length).toBeGreaterThan(10);
    for (const material of materiais) {
      expect(typeof material.props.roughness).toBe("number");
      expect(typeof material.props.metalness).toBe("number");
      expect(Number.isFinite(material.props.roughness as number)).toBe(true);
      expect(Number.isFinite(material.props.metalness as number)).toBe(true);
    }

    for (const el of els) expect(propsNumericosFinitos(el.props)).toBe(true);

    const alturas = els
      .filter((e) => e.type === "cylinderGeometry")
      .map((e) => (e.props.args as number[])[2]);
    // Cilindro do PV: cotaTampa − cotaFundo.
    expect(alturas.some((h) => Math.abs(h - 4.3) < 1e-6)).toBe(true);
    // Coletor: comprimento 3D real entre as cotas de fundo.
    const compComprimento = Math.hypot(50, 10, -0.2);
    expect(alturas.some((h) => Math.abs(h - compComprimento) < 1e-5)).toBe(true);
  });

  it("aplica realce de seleção/hover e emite onSelecionar", () => {
    const onSelecionar = vi.fn();
    const cena = CenaSaneamento3D({
      entidades: entidades3D,
      selecionadoId: pv3.id,
      hoverId: coletor3.id,
      onSelecionar,
    });
    const els = coletarElementos(cena);
    const emissivos = els
      .filter((e) => e.type === "meshStandardMaterial")
      .map((e) => e.props.emissive);
    expect(emissivos).toContain("#7c3aed");
    expect(emissivos).toContain("#38bdf8");

    const grupos = els.filter(
      (e) =>
        typeof e.props.onClick === "function" &&
        (e.props.userData as { id?: string } | undefined)?.id === pv3.id,
    );
    expect(grupos).toHaveLength(1);
    const onClick = grupos[0].props.onClick as (e: { stopPropagation: () => void; delta?: number }) => void;
    const parar = vi.fn();
    onClick({ stopPropagation: parar, delta: 0 });
    expect(parar).toHaveBeenCalledTimes(1);
    expect(onSelecionar).toHaveBeenCalledWith(pv3.id);
    onClick({ stopPropagation: parar, delta: 12 });
    expect(onSelecionar).toHaveBeenCalledTimes(1);
  });

  it("marca extravasamento no PV com emissivo de alerta", () => {
    const cena = CenaSaneamento3D({ entidades: [{ ...pv3, laminaPct: 95 }] });
    const els = coletarElementos(cena);
    const emissivos = els
      .filter((e) => e.type === "meshStandardMaterial")
      .map((e) => e.props.emissive);
    expect(emissivos).toContain("#b91c1c");
    expect(emissivos).toContain("#ef4444");
  });
});

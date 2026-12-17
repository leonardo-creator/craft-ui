import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import type { Vec3 } from "./geometria";
import type { EstadoRender2D, Vista2D } from "./renderers2d/tipos";
import {
  centroEntidadeEstrutural2D,
  rendererEstrutural2D,
  type EixoEstrutural2D,
  type EntidadeEstrutural2D,
  type LajeEstrutural2D,
  type PilarEstrutural2D,
  type SapataEstrutural2D,
  type VigaEstrutural2D,
} from "./renderers2d/estrutural";
import {
  CenaEstrutural3D,
  geometriaLaje3D,
  geometriaPilar3D,
  geometriaSapata3D,
  geometriaViga3D,
  verticesTroncoPiramidal,
  type LajeEstrutural3D,
  type PilarEstrutural3D,
  type SapataEstrutural3D,
  type VigaEstrutural3D,
} from "./primitivas3d/estrutural";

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
  textos: string[];
}

function criarCtxFalso(): CtxFalso {
  const chamadas: Chamada[] = [];
  const estilos = { stroke: [] as string[], fill: [] as string[] };
  const textos: string[] = [];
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
    rect: registrar("rect"),
    arc: registrar("arc"),
    fill: registrar("fill"),
    stroke: registrar("stroke"),
    fillRect: registrar("fillRect"),
    clip: registrar("clip"),
    translate: registrar("translate"),
    rotate: registrar("rotate"),
    setLineDash: () => {},
    fillText: (texto: string, x: number, y: number) => {
      textos.push(texto);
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
  return { ctx: ctx as unknown as CanvasRenderingContext2D, chamadas, estilos, textos };
}

const pilar: PilarEstrutural2D = {
  id: "pil-1",
  tipo: "pilar",
  nome: "P1",
  x: 500010,
  y: 7500020,
  larguraCm: 20,
  profundidadeCm: 40,
};

const pilarCircular: PilarEstrutural2D = {
  id: "pil-2",
  tipo: "pilar",
  nome: "P2",
  x: 500200,
  y: 7500100,
  forma: "circular",
  diametroCm: 80,
};

const viga: VigaEstrutural2D = {
  id: "vig-1",
  tipo: "viga",
  nome: "V1",
  de: { x: 500010, y: 7500020 },
  para: { x: 500060, y: 7500020 },
  larguraCm: 15,
  alturaCm: 45,
};

const laje: LajeEstrutural2D = {
  id: "laj-1",
  tipo: "laje",
  nome: "L1",
  x: 500040,
  y: 7500030,
  poligono: [
    { x: 500000, y: 7500000 },
    { x: 500080, y: 7500000 },
    { x: 500080, y: 7500060 },
    { x: 500000, y: 7500060 },
  ],
  espessuraCm: 12,
  direcaoArmadura: "x",
};

const sapata: SapataEstrutural2D = {
  id: "sap-1",
  tipo: "sapata",
  nome: "S1",
  x: 500040,
  y: 7500030,
  larguraCm: 120,
  comprimentoCm: 120,
};

const eixo: EixoEstrutural2D = {
  id: "eix-1",
  tipo: "eixo",
  de: { x: 500000, y: 7500000 },
  para: { x: 500080, y: 7500000 },
  rotulo: "A",
};

const todas2D: EntidadeEstrutural2D[] = [pilar, pilarCircular, viga, laje, sapata, eixo];

const bboxDe = (e: EntidadeEstrutural2D) => rendererEstrutural2D.bbox(e);
const snapDe = (e: EntidadeEstrutural2D) => rendererEstrutural2D.pontosSnap(e);
const segsDe = (e: EntidadeEstrutural2D) =>
  rendererEstrutural2D.segmentos ? rendererEstrutural2D.segmentos(e) : [];

describe("rendererEstrutural2D — bbox, snap e segmentos", () => {
  it("identifica pelo id e calcula o centro de cada tipo", () => {
    expect(rendererEstrutural2D.id(pilar)).toBe("pil-1");
    expect(rendererEstrutural2D.id(viga)).toBe("vig-1");
    expect(centroEntidadeEstrutural2D(pilar)).toEqual({ x: 500010, y: 7500020 });
    expect(centroEntidadeEstrutural2D(viga)).toEqual({ x: 500035, y: 7500020 });
    expect(centroEntidadeEstrutural2D(laje)).toEqual({ x: 500040, y: 7500030 });
    expect(centroEntidadeEstrutural2D(sapata)).toEqual({ x: 500040, y: 7500030 });
    expect(centroEntidadeEstrutural2D(eixo)).toEqual({ x: 500040, y: 7500000 });
  });

  it("bbox de pilar (retangular, circular e rotacionado), viga, laje, sapata e eixo", () => {
    const bPilar = bboxDe(pilar);
    expect(bPilar.minX).toBeCloseTo(500009.9, 6);
    expect(bPilar.minY).toBeCloseTo(7500019.8, 6);
    expect(bPilar.maxX).toBeCloseTo(500010.1, 6);
    expect(bPilar.maxY).toBeCloseTo(7500020.2, 6);

    const bCircular = bboxDe(pilarCircular);
    expect(bCircular.minX).toBeCloseTo(500199.6, 6);
    expect(bCircular.maxX).toBeCloseTo(500200.4, 6);
    expect(bCircular.minY).toBeCloseTo(7500099.6, 6);
    expect(bCircular.maxY).toBeCloseTo(7500100.4, 6);

    const bRotacionado = bboxDe({ ...pilar, rotacao: 90 });
    expect(bRotacionado.minX).toBeCloseTo(500009.8, 6);
    expect(bRotacionado.maxX).toBeCloseTo(500010.2, 6);
    expect(bRotacionado.minY).toBeCloseTo(7500019.9, 6);
    expect(bRotacionado.maxY).toBeCloseTo(7500020.1, 6);

    const bViga = bboxDe(viga);
    expect(bViga.minX).toBeCloseTo(500009.925, 6);
    expect(bViga.minY).toBeCloseTo(7500019.925, 6);
    expect(bViga.maxX).toBeCloseTo(500060.075, 6);
    expect(bViga.maxY).toBeCloseTo(7500020.075, 6);

    expect(bboxDe(laje)).toEqual({ minX: 500000, minY: 7500000, maxX: 500080, maxY: 7500060 });

    const bSapata = bboxDe(sapata);
    expect(bSapata.minX).toBeCloseTo(500039.4, 6);
    expect(bSapata.maxX).toBeCloseTo(500040.6, 6);
    expect(bSapata.minY).toBeCloseTo(7500029.4, 6);
    expect(bSapata.maxY).toBeCloseTo(7500030.6, 6);

    const bEixo = bboxDe(eixo);
    expect(bEixo.minX).toBeCloseTo(499999.85, 6);
    expect(bEixo.maxX).toBeCloseTo(500080.15, 6);
    expect(bEixo.minY).toBeCloseTo(7499999.85, 6);
    expect(bEixo.maxY).toBeCloseTo(7500000.15, 6);

    for (const ent of [...todas2D, { ...laje, poligono: [] } as LajeEstrutural2D]) {
      const b = bboxDe(ent);
      expect([b.minX, b.minY, b.maxX, b.maxY].every(Number.isFinite)).toBe(true);
      expect(b.maxX).toBeGreaterThanOrEqual(b.minX);
      expect(b.maxY).toBeGreaterThanOrEqual(b.minY);
    }
  });

  it("pontos de snap para todos os tipos", () => {
    const sPilar = snapDe(pilar);
    expect(sPilar).toHaveLength(5);
    expect(sPilar[0]).toEqual({ ponto: { x: 500010, y: 7500020 }, tipo: "no" });
    expect(sPilar[1].ponto.x).toBeCloseTo(500009.9, 6);
    expect(sPilar[1].ponto.y).toBeCloseTo(7500019.8, 6);
    expect(sPilar[3].ponto.x).toBeCloseTo(500010.1, 6);
    expect(sPilar[3].ponto.y).toBeCloseTo(7500020.2, 6);

    const sCircular = snapDe(pilarCircular);
    expect(sCircular).toHaveLength(5);
    expect(sCircular[1].ponto.x).toBeCloseTo(500200.4, 6);
    expect(sCircular[2].ponto.x).toBeCloseTo(500199.6, 6);
    expect(sCircular[3].ponto.y).toBeCloseTo(7500100.4, 6);

    const sViga = snapDe(viga);
    expect(sViga).toHaveLength(3);
    expect(sViga[0]).toEqual({ ponto: viga.de, tipo: "no" });
    expect(sViga[1]).toEqual({ ponto: viga.para, tipo: "no" });
    expect(sViga[2]).toEqual({ ponto: { x: 500035, y: 7500020 }, tipo: "meio" });

    const sLaje = snapDe(laje);
    expect(sLaje).toHaveLength(9);
    expect(sLaje[0]).toEqual({ ponto: { x: 500040, y: 7500030 }, tipo: "no" });
    expect(sLaje[1]).toEqual({ ponto: { x: 500000, y: 7500000 }, tipo: "no" });
    expect(sLaje[5]).toEqual({ ponto: { x: 500040, y: 7500000 }, tipo: "meio" });
    expect(sLaje[6]).toEqual({ ponto: { x: 500080, y: 7500030 }, tipo: "meio" });

    const sSapata = snapDe(sapata);
    expect(sSapata).toHaveLength(5);
    expect(sSapata[0]).toEqual({ ponto: { x: 500040, y: 7500030 }, tipo: "no" });
    expect(sSapata[1].ponto.x).toBeCloseTo(500039.4, 6);
    expect(sSapata[3].ponto.x).toBeCloseTo(500040.6, 6);
    expect(sSapata[3].ponto.y).toBeCloseTo(7500030.6, 6);

    const sEixo = snapDe(eixo);
    expect(sEixo).toHaveLength(3);
    expect(sEixo[0]).toEqual({ ponto: eixo.de, tipo: "no" });
    expect(sEixo[1]).toEqual({ ponto: eixo.para, tipo: "no" });
    expect(sEixo[2]).toEqual({ ponto: { x: 500040, y: 7500000 }, tipo: "meio" });

    const sLajeSemPoligono = snapDe({ ...laje, poligono: [] });
    expect(sLajeSemPoligono).toHaveLength(5);
    expect(sLajeSemPoligono[0]).toEqual({ ponto: { x: 500040, y: 7500030 }, tipo: "no" });
  });

  it("segmentos para pilar, viga, laje, sapata e eixo", () => {
    const segsPilar = segsDe(pilar);
    expect(segsPilar).toHaveLength(4);
    expect(segsPilar[0][0].x).toBeCloseTo(500009.9, 6);
    expect(segsPilar[0][1].x).toBeCloseTo(500010.1, 6);
    expect(segsPilar[3][1].x).toBeCloseTo(500009.9, 6);
    expect(segsDe(pilarCircular)).toEqual([]);

    expect(segsDe(viga)).toEqual([[viga.de, viga.para]]);
    expect(segsDe(eixo)).toEqual([[eixo.de, eixo.para]]);

    const segsLaje = segsDe(laje);
    expect(segsLaje).toHaveLength(4);
    expect(segsLaje[0]).toEqual([laje.poligono![0], laje.poligono![1]]);
    expect(segsLaje[3]).toEqual([laje.poligono![3], laje.poligono![0]]);

    const segsSapata = segsDe(sapata);
    expect(segsSapata).toHaveLength(4);
    expect(segsSapata[0][0].x).toBeCloseTo(500039.4, 6);
    expect(segsSapata[2][0].y).toBeCloseTo(7500030.6, 6);
  });
});

describe("rendererEstrutural2D — desenho", () => {
  it("desenha todos os tipos em coordenadas UTM sem NaN", () => {
    for (const ent of todas2D) {
      const { ctx, chamadas } = criarCtxFalso();
      expect(() => rendererEstrutural2D.desenhar(ctx, ent, estado())).not.toThrow();
      expect(chamadas.length).toBeGreaterThan(4);
      for (const chamada of chamadas) {
        for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
      }
    }
  });

  it("desenha variantes rotacionadas, circulares e sem polígono sem NaN", () => {
    const variantes: EntidadeEstrutural2D[] = [
      { ...pilar, rotacao: 37 },
      { ...pilarCircular, rotacao: 20 },
      { ...sapata, rotacao: 15 },
      { ...laje, poligono: [], direcaoArmadura: "duas" },
      { ...viga, de: { x: 500010, y: 7500020 }, para: { x: 500010, y: 7500020 } },
    ];
    for (const ent of variantes) {
      const { ctx, chamadas } = criarCtxFalso();
      expect(() => rendererEstrutural2D.desenhar(ctx, ent, estado({ selecionado: true }))).not.toThrow();
      for (const chamada of chamadas) {
        for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
      }
    }
  });

  it("escreve rótulos de seção, espessura e bolha de eixo", () => {
    const casos: Array<[EntidadeEstrutural2D, string]> = [
      [pilar, "P1 (20×40)"],
      [pilarCircular, "P2 (Ø80)"],
      [viga, "V1 (15×45)"],
      [laje, "L1 (h=12cm)"],
      [sapata, "S1 (120×120)"],
    ];
    for (const [ent, rotulo] of casos) {
      const { ctx, textos } = criarCtxFalso();
      rendererEstrutural2D.desenhar(ctx, ent, estado());
      expect(textos).toContain(rotulo);
    }

    const eixoCtx = criarCtxFalso();
    rendererEstrutural2D.desenhar(eixoCtx.ctx, eixo, estado());
    expect(eixoCtx.textos).toEqual(["A", "A"]);
  });

  it("realça seleção com a cor de destaque do tema", () => {
    const claro = criarCtxFalso();
    rendererEstrutural2D.desenhar(claro.ctx, pilar, estado({ selecionado: true, tema: "claro" }));
    expect(claro.estilos.stroke).toContain("#2563eb");

    const escuro = criarCtxFalso();
    rendererEstrutural2D.desenhar(escuro.ctx, pilar, estado({ selecionado: true, tema: "escuro" }));
    expect(escuro.estilos.stroke).toContain("#c4b5fd");
  });

  it("desenha preview sem NaN", () => {
    const preview = rendererEstrutural2D.desenharPreview;
    expect(preview).toBeDefined();
    const { ctx, chamadas } = criarCtxFalso();
    preview?.(ctx, viga.de, viga.para, estado({ selecionado: true }));
    expect(chamadas.length).toBeGreaterThan(5);
    for (const chamada of chamadas) {
      for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
    }
  });
});

describe("primitivas 3D — helpers puros de pilares", () => {
  it("geometriaPilar3D usa seção real do nível base ao topo", () => {
    const geo = geometriaPilar3D({
      id: "p",
      tipo: "pilar",
      x: 500000,
      y: 7500000,
      base: 0,
      topo: 3,
      larguraCm: 20,
      profundidadeCm: 40,
    });
    expect(geo.altura).toBeCloseTo(3, 9);
    expect(geo.largura).toBeCloseTo(0.2, 9);
    expect(geo.profundidade).toBeCloseTo(0.4, 9);
    expect(geo.centro).toEqual([500000, 7500000, 1.5]);
    expect(geo.raio).toBeCloseTo(0.3, 9);
    expect(geo.rotacaoRad).toBe(0);

    const circular = geometriaPilar3D({
      id: "pc",
      tipo: "pilar",
      x: 10,
      y: 20,
      base: 2,
      topo: 5,
      forma: "circular",
      diametroCm: 80,
      rotacao: 45,
    });
    expect(circular.forma).toBe("circular");
    expect(circular.raio).toBeCloseTo(0.4, 9);
    expect(circular.rotacaoRad).toBeCloseTo(Math.PI / 4, 9);
    expect(circular.centro[2]).toBeCloseTo(3.5, 9);
  });

  it("geometriaPilar3D com dimensões inválidas nunca produz NaN", () => {
    const invalido = geometriaPilar3D({
      id: "pi",
      tipo: "pilar",
      x: Number.NaN,
      y: Number.POSITIVE_INFINITY,
      base: Number.NaN,
      topo: Number.NaN,
      larguraCm: Number.NaN,
      profundidadeCm: Number.NEGATIVE_INFINITY,
      diametroCm: Number.NaN,
      rotacao: Number.NaN,
    });
    expect(invalido.altura).toBe(0);
    expect(invalido.largura).toBeCloseTo(0.2, 9);
    expect(invalido.profundidade).toBeCloseTo(0.4, 9);
    expect(invalido.raio).toBeCloseTo(0.3, 9);
    expect(invalido.rotacaoRad).toBe(0);
    expect(invalido.centro).toEqual([0, 0, 0]);

    const invertido = geometriaPilar3D({
      id: "pinv",
      tipo: "pilar",
      x: 0,
      y: 0,
      base: 6,
      topo: 2,
      larguraCm: -30,
      profundidadeCm: 0,
    });
    expect(invertido.altura).toBe(0);
    expect(invertido.topo).toBe(6);
    expect(invertido.largura).toBeCloseTo(0.02, 9);
    expect(invertido.profundidade).toBeCloseTo(0.02, 9);
    expect([invertido.centro[0], invertido.centro[1], invertido.centro[2]].every(Number.isFinite)).toBe(true);
  });
});

describe("primitivas 3D — helpers puros de vigas", () => {
  it("geometriaViga3D alinha a seção real ao eixo com quaternion", () => {
    const geo = geometriaViga3D([500000, 7500000, 3], [500050, 7500000, 3], 15, 45);
    expect(geo.comprimento).toBeCloseTo(50, 9);
    expect(geo.meio).toEqual([500025, 7500000, 3]);
    expect(geo.largura).toBeCloseTo(0.15, 9);
    expect(geo.altura).toBeCloseTo(0.45, 9);
    expect(geo.secao).toBe("retangular");
    expect(geo.quaternion.every(Number.isFinite)).toBe(true);
    expect(Math.hypot(...geo.quaternion)).toBeCloseTo(1, 6);
    expect(geo.eixoY[1]).toBeCloseTo(1, 6);
    expect(geo.eixoZ[2]).toBeCloseTo(1, 6);

    const [qx, qy, qz, qw] = geo.quaternion;
    const q = new THREE.Quaternion(qx, qy, qz, qw);
    const comprimentoLocal = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    expect(comprimentoLocal.x).toBeCloseTo(1, 6);
    expect(comprimentoLocal.y).toBeCloseTo(0, 6);
    expect(comprimentoLocal.z).toBeCloseTo(0, 6);
    const alturaLocal = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    expect(alturaLocal.z).toBeCloseTo(1, 6);

    const t = geometriaViga3D([0, 0, 0], [10, 0, 0], 20, 60, "T");
    expect(t.secao).toBe("T");
    expect(t.largura).toBeCloseTo(0.2, 9);
    expect(t.altura).toBeCloseTo(0.6, 9);
  });

  it("geometriaViga3D inclinada mantém base ortonormal e eixo vertical", () => {
    const de: Vec3 = [500000, 7500000, 3];
    const para: Vec3 = [500030, 7500040, 6];
    const geo = geometriaViga3D(de, para, 15, 45);
    expect(geo.comprimento).toBeCloseTo(Math.hypot(30, 40, 3), 9);
    expect(geo.quaternion.every(Number.isFinite)).toBe(true);
    expect(Math.hypot(...geo.quaternion)).toBeCloseTo(1, 6);
    expect(Math.hypot(...geo.eixoY)).toBeCloseTo(1, 6);
    expect(Math.hypot(...geo.eixoZ)).toBeCloseTo(1, 6);
    const dir: Vec3 = [30 / geo.comprimento, 40 / geo.comprimento, 3 / geo.comprimento];
    const produtoEscalar =
      geo.eixoZ[0] * dir[0] + geo.eixoZ[1] * dir[1] + geo.eixoZ[2] * dir[2];
    expect(produtoEscalar).toBeCloseTo(0, 6);
    expect(geo.eixoZ[2]).toBeGreaterThan(0.99);
  });

  it("geometriaViga3D degenerada ou inválida não produz NaN", () => {
    const nulo = geometriaViga3D([500000, 7500000, 720], [500000, 7500000, 720], 15, 45);
    expect(nulo.comprimento).toBe(0);
    expect(nulo.quaternion).toEqual([0, 0, 0, 1]);
    expect(nulo.meio).toEqual([500000, 7500000, 720]);
    expect(nulo.eixoY).toEqual([0, 1, 0]);
    expect(nulo.eixoZ).toEqual([0, 0, 1]);

    const invalida = geometriaViga3D(
      [Number.NaN, 0, 0],
      [Number.POSITIVE_INFINITY, 0, 0],
      Number.NaN,
      Number.NaN,
    );
    expect(invalida.comprimento).toBe(0);
    expect(invalida.largura).toBeCloseTo(0.15, 9);
    expect(invalida.altura).toBeCloseTo(0.45, 9);
    expect(invalida.quaternion.every(Number.isFinite)).toBe(true);

    const vertical = geometriaViga3D([0, 0, 0], [0, 0, 4], 20, 40);
    expect(vertical.comprimento).toBeCloseTo(4, 9);
    expect(vertical.quaternion.every(Number.isFinite)).toBe(true);
    expect(Math.hypot(...vertical.quaternion)).toBeCloseTo(1, 6);
    expect(Math.hypot(...vertical.eixoY)).toBeCloseTo(1, 6);
  });
});

describe("primitivas 3D — helpers puros de lajes", () => {
  it("geometriaLaje3D calcula área, centro, perímetro e espessura real", () => {
    const poligono = [
      { x: 0, y: 0 },
      { x: 8, y: 0 },
      { x: 8, y: 6 },
      { x: 0, y: 6 },
    ];
    const geo = geometriaLaje3D(poligono, 3.2, 12);
    expect(geo.area).toBeCloseTo(48, 9);
    expect(geo.perimetro).toBeCloseTo(28, 9);
    expect(geo.centro.x).toBeCloseTo(4, 9);
    expect(geo.centro.y).toBeCloseTo(3, 9);
    expect(geo.espessura).toBeCloseTo(0.12, 9);
    expect(geo.cotaTopo).toBeCloseTo(3.2, 9);
    expect(geo.cotaBase).toBeCloseTo(3.08, 9);
    expect(geo.contornoLocal).toHaveLength(4);
    expect(geo.contornoLocal[0][0]).toBeCloseTo(-4, 9);
    expect(geo.contornoLocal[0][1]).toBeCloseTo(-3, 9);
    expect(geo.contornoLocal[2][0]).toBeCloseTo(4, 9);
    expect(geo.contornoLocal[2][1]).toBeCloseTo(3, 9);
    expect(geo.contornoLocal.every((p) => p.every(Number.isFinite))).toBe(true);
  });

  it("geometriaLaje3D com espessura/cota inválidas e polígono vazio não produz NaN", () => {
    const geo = geometriaLaje3D(
      [
        { x: Number.NaN, y: 0 },
        { x: 5, y: 0 },
        { x: 5, y: 5 },
      ],
      Number.NaN,
      Number.NaN,
    );
    expect(geo.pontos).toHaveLength(2);
    expect(geo.area).toBe(0);
    expect(geo.espessura).toBeCloseTo(0.12, 9);
    expect(geo.cotaTopo).toBe(0);
    expect(geo.cotaBase).toBeCloseTo(-0.12, 9);
    expect([geo.centro.x, geo.centro.y, geo.area, geo.perimetro].every(Number.isFinite)).toBe(true);

    const vazio = geometriaLaje3D([], 5, 15);
    expect(vazio.pontos).toEqual([]);
    expect(vazio.contornoLocal).toEqual([]);
    expect(vazio.area).toBe(0);
    expect(vazio.centro).toEqual({ x: 0, y: 0 });
    expect(vazio.espessura).toBeCloseTo(0.15, 9);

    const indefinido = geometriaLaje3D(null, 2, 0);
    expect(indefinido.pontos).toEqual([]);
    expect(indefinido.espessura).toBeCloseTo(0.02, 9);
    expect(Number.isFinite(indefinido.cotaBase)).toBe(true);
  });
});

describe("primitivas 3D — helpers puros de sapatas", () => {
  it("geometriaSapata3D escalonada usa dimensões reais e pedestal", () => {
    const geo = geometriaSapata3D({
      id: "s",
      tipo: "sapata",
      x: 500040,
      y: 7500030,
      cota: 1,
      larguraCm: 120,
      comprimentoCm: 120,
      alturaCm: 40,
      alturaPedestalCm: 60,
      pedestalLarguraCm: 30,
      pedestalComprimentoCm: 30,
    });
    expect(geo.largura).toBeCloseTo(1.2, 9);
    expect(geo.comprimento).toBeCloseTo(1.2, 9);
    expect(geo.altura).toBeCloseTo(0.4, 9);
    expect(geo.base).toBe(1);
    expect(geo.topo).toBeCloseTo(1.4, 9);
    expect(geo.centro).toEqual([500040, 7500030, 1.2]);
    expect(geo.forma).toBe("escalonada");
    expect(geo.vertices).toEqual([]);
    expect(geo.degraus).toHaveLength(2);
    expect(geo.degraus[0].largura).toBeCloseTo(1.2, 9);
    expect(geo.degraus[1].largura).toBeCloseTo(1.2 * 0.74, 9);
    expect(geo.degraus[0].altura + geo.degraus[1].altura).toBeCloseTo(0.4, 9);
    expect(geo.degraus[1].z).toBeCloseTo(geo.degraus[0].altura, 9);
    expect(geo.pedestal).not.toBeNull();
    expect(geo.pedestal!.largura).toBeCloseTo(0.3, 9);
    expect(geo.pedestal!.altura).toBeCloseTo(0.6, 9);
    expect(geo.pedestal!.z).toBeCloseTo(0.4, 9);
  });

  it("geometriaSapata3D tronco-piramidal gera 8 vértices válidos", () => {
    const geo = geometriaSapata3D({
      id: "st",
      tipo: "sapata",
      x: 0,
      y: 0,
      larguraCm: 200,
      comprimentoCm: 100,
      alturaCm: 50,
      forma: "tronco-piramidal",
    });
    expect(geo.forma).toBe("tronco-piramidal");
    expect(geo.vertices).toHaveLength(8);
    expect(geo.vertices.every((v) => v.every(Number.isFinite))).toBe(true);
    expect(geo.vertices[0][2]).toBe(0);
    expect(geo.vertices[4][2]).toBeCloseTo(0.5, 9);
    expect(geo.vertices[0][0]).toBeCloseTo(-1, 9);
    expect(geo.vertices[4][0]).toBeCloseTo(-0.62, 9);
    expect(geo.pedestal).toBeNull();
  });

  it("geometriaSapata3D e verticesTroncoPiramidal com dimensões inválidas não produzem NaN", () => {
    const invalida = geometriaSapata3D({
      id: "si",
      tipo: "sapata",
      x: Number.NaN,
      y: Number.NaN,
      cota: Number.NaN,
      larguraCm: Number.NaN,
      comprimentoCm: Number.POSITIVE_INFINITY,
      alturaCm: Number.NaN,
      alturaPedestalCm: Number.NaN,
      rotacao: Number.NaN,
    });
    expect(invalida.largura).toBeCloseTo(1.2, 9);
    expect(invalida.comprimento).toBeCloseTo(1.2, 9);
    expect(invalida.altura).toBeCloseTo(0.4, 9);
    expect(invalida.centro).toEqual([0, 0, 0.2]);
    expect(invalida.rotacaoRad).toBe(0);
    expect(invalida.degraus.every((d) => [d.largura, d.comprimento, d.altura, d.z].every(Number.isFinite))).toBe(true);

    const negativa = geometriaSapata3D({
      id: "sn",
      tipo: "sapata",
      x: 0,
      y: 0,
      larguraCm: -100,
      comprimentoCm: 0,
      alturaCm: -20,
      forma: "tronco-piramidal",
    });
    expect(negativa.largura).toBeCloseTo(0.1, 9);
    expect(negativa.comprimento).toBeCloseTo(0.1, 9);
    expect(negativa.altura).toBeCloseTo(0.05, 9);
    expect(negativa.vertices.every((v) => v.every(Number.isFinite))).toBe(true);

    const vertices = verticesTroncoPiramidal(Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN);
    expect(vertices).toHaveLength(8);
    expect(vertices.every((v) => v.length === 3 && v.every(Number.isFinite))).toBe(true);
    expect(vertices[0][2]).toBe(0);
    expect(vertices[4][2]).toBeGreaterThan(0);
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

function valorNumericoFinito(valor: unknown): boolean {
  if (typeof valor === "number") return Number.isFinite(valor);
  if (typeof valor === "function") return true;
  if (Array.isArray(valor)) return valor.every(valorNumericoFinito);
  if (valor && typeof valor === "object") {
    const proto = Object.getPrototypeOf(valor);
    if (proto !== Object.prototype && proto !== null) return true;
    return Object.values(valor as Record<string, unknown>).every(valorNumericoFinito);
  }
  return true;
}

function propsFinitos(props: Record<string, unknown>): boolean {
  return Object.entries(props).every(([chave, valor]) => chave === "children" || valorNumericoFinito(valor));
}

const pilar3: PilarEstrutural3D = {
  id: "p3",
  tipo: "pilar",
  nome: "P3",
  x: 500000,
  y: 7500000,
  base: 0,
  topo: 3,
  larguraCm: 30,
  profundidadeCm: 30,
};

const pilarCircular3: PilarEstrutural3D = {
  id: "pc3",
  tipo: "pilar",
  nome: "P4",
  x: 500020,
  y: 7500000,
  base: 0,
  topo: 3,
  forma: "circular",
  diametroCm: 60,
};

const viga3: VigaEstrutural3D = {
  id: "v3",
  tipo: "viga",
  nome: "V3",
  de: [500000, 7500000, 3],
  para: [500050, 7500000, 3],
  larguraCm: 15,
  alturaCm: 45,
};

const vigaT3: VigaEstrutural3D = {
  id: "vt3",
  tipo: "viga",
  nome: "V5",
  de: [500000, 7500050, 3],
  para: [500040, 7500050, 3],
  larguraCm: 15,
  alturaCm: 45,
  secao: "T",
};

const laje3: LajeEstrutural3D = {
  id: "l3",
  tipo: "laje",
  nome: "L3",
  poligono: [
    { x: 500000, y: 7500000 },
    { x: 500080, y: 7500000 },
    { x: 500080, y: 7500060 },
    { x: 500000, y: 7500060 },
  ],
  cota: 3,
  espessuraCm: 12,
};

const sapata3: SapataEstrutural3D = {
  id: "s3",
  tipo: "sapata",
  nome: "S3",
  x: 500040,
  y: 7500030,
  larguraCm: 120,
  comprimentoCm: 120,
  alturaCm: 40,
  forma: "tronco-piramidal",
};

const sapataEscalonada3: SapataEstrutural3D = {
  id: "se3",
  tipo: "sapata",
  nome: "S4",
  x: 500060,
  y: 7500030,
  larguraCm: 100,
  comprimentoCm: 140,
  alturaCm: 35,
  alturaPedestalCm: 50,
};

const entidades3D: Array<PilarEstrutural3D | VigaEstrutural3D | LajeEstrutural3D | SapataEstrutural3D> = [
  pilar3,
  pilarCircular3,
  viga3,
  vigaT3,
  laje3,
  sapata3,
  sapataEscalonada3,
];

describe("CenaEstrutural3D", () => {
  it("renderiza todos os tipos com PBR, geometria real e props finitas", () => {
    const cena = CenaEstrutural3D({ entidades: entidades3D });
    const els = coletarElementos(cena);
    expect(els[0].type).toBe("group");
    expect(els[0].props.name).toBe("cena-estrutural-3d");
    expect(els.some((e) => e.type === "boxGeometry")).toBe(true);
    expect(els.some((e) => e.type === "cylinderGeometry")).toBe(true);
    expect(els.some((e) => e.type === "extrudeGeometry")).toBe(true);

    const materiais = els.filter((e) => e.type === "meshStandardMaterial");
    expect(materiais.length).toBeGreaterThan(6);
    for (const material of materiais) {
      expect(material.props.roughness).toBe(0.85);
      expect(typeof material.props.metalness).toBe("number");
      expect(Number.isFinite(material.props.metalness as number)).toBe(true);
    }

    for (const elem of els) expect(propsFinitos(elem.props)).toBe(true);

    const caixas = els.filter((e) => e.type === "boxGeometry").map((e) => e.props.args as number[]);
    expect(caixas.some((a) => a[0] === 0.3 && a[1] === 0.3 && a[2] === 3)).toBe(true);
    expect(caixas.some((a) => Math.abs(a[0] - 50) < 1e-9 && a[1] === 0.15 && a[2] === 0.45)).toBe(true);

    const cilindros = els
      .filter((e) => e.type === "cylinderGeometry")
      .map((e) => e.props.args as number[]);
    expect(cilindros.some((a) => a[0] === 0.3 && a[2] === 3)).toBe(true);

    const extrusoes = els.filter((e) => e.type === "extrudeGeometry");
    expect(extrusoes).toHaveLength(1);
    const opcoes = (extrusoes[0].props.args as unknown[])[1] as { depth: number };
    expect(opcoes.depth).toBeCloseTo(0.12, 9);
  });

  it("aplica realce de seleção/hover e emite onSelecionar", () => {
    const onSelecionar = vi.fn();
    const onHover = vi.fn();
    const cena = CenaEstrutural3D({
      entidades: entidades3D,
      selecionadoId: pilar3.id,
      hoverId: viga3.id,
      onSelecionar,
      onHover,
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
        (e.props.userData as { id?: string } | undefined)?.id === pilar3.id,
    );
    expect(grupos).toHaveLength(1);
    const onClick = grupos[0].props.onClick as (e: { stopPropagation: () => void; delta?: number }) => void;
    const parar = vi.fn();
    onClick({ stopPropagation: parar, delta: 0 });
    expect(parar).toHaveBeenCalledTimes(1);
    expect(onSelecionar).toHaveBeenCalledWith(pilar3.id);
    onClick({ stopPropagation: parar, delta: 12 });
    expect(onSelecionar).toHaveBeenCalledTimes(1);

    const onPointerOver = grupos[0].props.onPointerOver as (e: { stopPropagation: () => void }) => void;
    onPointerOver({ stopPropagation: parar });
    expect(onHover).toHaveBeenCalledWith(pilar3.id);
  });

  it("viga em T usa mesa e alma com seção real; sapata escalonada empilha degraus", () => {
    const cena = CenaEstrutural3D({ entidades: [vigaT3, sapataEscalonada3] });
    const els = coletarElementos(cena);
    const caixas = els.filter((e) => e.type === "boxGeometry").map((e) => e.props.args as number[]);

    // Mesa: largura cheia; alma: 40% da largura, abaixo da mesa.
    expect(caixas.some((a) => a[0] === 40 && a[1] === 0.15)).toBe(true);
    expect(caixas.some((a) => a[0] === 40 && a[1] === 0.06)).toBe(true);

    // Sapata: dois degraus + pedestal.
    expect(caixas.some((a) => Math.abs(a[0] - 1) < 1e-9 && Math.abs(a[1] - 1.4) < 1e-9)).toBe(true);
    expect(caixas.some((a) => Math.abs(a[0] - 0.74) < 1e-9 && Math.abs(a[1] - 1.036) < 1e-9)).toBe(true);
    expect(
      caixas.some(
        (a) => Math.abs(a[0] - 0.3) < 1e-9 && Math.abs(a[1] - 0.3) < 1e-9 && Math.abs(a[2] - 0.5) < 1e-9,
      ),
    ).toBe(true);

    const quaternions = els
      .filter((e) => Array.isArray(e.props.quaternion))
      .map((e) => e.props.quaternion as number[]);
    expect(quaternions.length).toBeGreaterThanOrEqual(2);
    for (const q of quaternions) {
      expect(q.every(Number.isFinite)).toBe(true);
      expect(Math.hypot(...q)).toBeCloseTo(1, 6);
    }
  });
});

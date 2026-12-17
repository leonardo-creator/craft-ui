import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import type { EstadoRender2D, Vista2D } from "./renderers2d/tipos";
import {
  centroEntidadeMef2D,
  corMapaCalor,
  rendererMef2D,
  rgbMapaCalor,
  type BarraMef2D,
  type CargaMef2D,
  type EntidadeMef2D,
  type NoMef2D,
  type ShellMef2D,
} from "./renderers2d/mef";
import {
  CenaMef3D,
  corMapaCalor as corMapaCalor3D,
  criarFormaPerfilMetalico,
  geometriaDeformadaBarra3D,
  geometriaDiagrama3D,
  gerarContornoPerfilMetalico,
  pontoDeformada3D,
  posicaoNoMef3D,
  resolverPerfilMetalico,
  type BarraMef3D,
  type CargaMef3D as CargaMef3D3D,
  type EntidadeMef3D,
  type NoMef3D as NoMef3D3D,
  type ShellMef3D as ShellMef3D3D,
  type TipoPerfilMetalico,
} from "./primitivas3d/mef";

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
    globalAlpha: 1,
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

const noFixo: NoMef2D = {
  id: "n-1",
  tipo: "no",
  nome: "N1",
  x: 500010,
  y: 7500020,
  apoio: "fixo",
  deslocamento: { dx: 0.002, dy: -0.001 },
};

const noMovel: NoMef2D = {
  id: "n-2",
  tipo: "no",
  nome: "N2",
  x: 500060,
  y: 7500040,
  apoio: "movel",
  deslocamento: { x: 0.001, y: 0.002 },
};

const noEngaste: NoMef2D = {
  id: "n-3",
  tipo: "no",
  nome: "N3",
  x: 500000,
  y: 7500000,
  apoio: "engaste",
};

const barra: BarraMef2D = {
  id: "b-1",
  tipo: "barra",
  nome: "B1",
  de: { x: 500010, y: 7500020 },
  para: { x: 500060, y: 7500040 },
  perfil: "HEA 200",
  esforco: { n: 120, v: 35, m: 48.5 },
  taxaUtilizacao: 0.82,
};

const casca: ShellMef2D = {
  id: "s-1",
  tipo: "shell",
  nome: "L1",
  nos: [
    { x: 500000, y: 7500000 },
    { x: 500020, y: 7500000 },
    { x: 500020, y: 7500020 },
    { x: 500000, y: 7500020 },
  ],
  valorMapa: 0.67,
};

const cascaTri: ShellMef2D = {
  id: "s-2",
  tipo: "shell",
  nos: [
    { x: 500030, y: 7500030 },
    { x: 500040, y: 7500030 },
    { x: 500035, y: 7500040 },
  ],
};

const cargaNodal: CargaMef2D = {
  id: "c-1",
  tipo: "nodal",
  nome: "F1",
  x: 500010,
  y: 7500020,
  fx: 0,
  fy: -10,
  valor: 10,
};

const cargaDistribuida: CargaMef2D = {
  id: "c-2",
  tipo: "distribuida",
  nome: "q1",
  de: { x: 500010, y: 7500020 },
  para: { x: 500060, y: 7500040 },
  fx: 0,
  fy: -5,
  valor: 5,
};

const todas2D: EntidadeMef2D[] = [noFixo, noMovel, noEngaste, barra, casca, cascaTri, cargaNodal, cargaDistribuida];

const bboxDe = (e: EntidadeMef2D) => rendererMef2D.bbox(e);
const snapDe = (e: EntidadeMef2D) => rendererMef2D.pontosSnap(e);
const segsDe = (e: EntidadeMef2D) => (rendererMef2D.segmentos ? rendererMef2D.segmentos(e) : []);

describe("rendererMef2D — bbox, snap, segmentos e centro", () => {
  it("identifica pelo id e calcula centro de todos os tipos", () => {
    expect(rendererMef2D.id(noFixo)).toBe("n-1");
    expect(rendererMef2D.id(barra)).toBe("b-1");
    expect(centroEntidadeMef2D(noFixo)).toEqual({ x: 500010, y: 7500020 });
    expect(centroEntidadeMef2D(barra)).toEqual({ x: 500035, y: 7500030 });
    expect(centroEntidadeMef2D(casca)).toEqual({ x: 500010, y: 7500010 });
    expect(centroEntidadeMef2D(cargaNodal)).toEqual({ x: 500010, y: 7500020 });
    expect(centroEntidadeMef2D(cargaDistribuida)).toEqual({ x: 500035, y: 7500030 });
  });

  it("bbox de todos os tipos é finita e cobre a geometria", () => {
    const bNo = bboxDe(noFixo);
    expect(bNo.minX).toBeCloseTo(500009.8, 6);
    expect(bNo.maxX).toBeCloseTo(500010.2, 6);
    expect(bNo.minY).toBeCloseTo(7500019.8, 6);
    expect(bNo.maxY).toBeCloseTo(7500020.2, 6);

    const bBarra = bboxDe(barra);
    expect(bBarra.minX).toBeCloseTo(500009.95, 6);
    expect(bBarra.maxX).toBeCloseTo(500060.05, 6);
    expect(bBarra.minY).toBeCloseTo(7500019.95, 6);
    expect(bBarra.maxY).toBeCloseTo(7500040.05, 6);

    const bCasca = bboxDe(casca);
    expect(bCasca).toEqual({ minX: 500000, minY: 7500000, maxX: 500020, maxY: 7500020 });
    const bTri = bboxDe(cascaTri);
    expect(bTri.minX).toBe(500030);
    expect(bTri.maxY).toBe(7500040);

    const bCN = bboxDe(cargaNodal);
    expect(bCN.minX).toBeCloseTo(500009.85, 6);
    expect(bCN.maxY).toBeCloseTo(7500020.15, 6);

    const bCD = bboxDe(cargaDistribuida);
    expect(bCD.minX).toBeCloseTo(500009.85, 6);
    expect(bCD.maxX).toBeCloseTo(500060.15, 6);
    expect(bCD.minY).toBeCloseTo(7500019.85, 6);
    expect(bCD.maxY).toBeCloseTo(7500040.15, 6);

    for (const ent of todas2D) {
      const b = bboxDe(ent);
      expect([b.minX, b.minY, b.maxX, b.maxY].every(Number.isFinite)).toBe(true);
      expect(b.maxX).toBeGreaterThanOrEqual(b.minX);
      expect(b.maxY).toBeGreaterThanOrEqual(b.minY);
    }

    const vazia: ShellMef2D = { id: "s-0", tipo: "shell", nos: [] };
    expect(bboxDe(vazia)).toEqual({ minX: 0, minY: 0, maxX: 0, maxY: 0 });
  });

  it("pontos de snap para nós, barras, cascas e cargas", () => {
    expect(snapDe(noFixo)).toEqual([{ ponto: { x: 500010, y: 7500020 }, tipo: "no" }]);

    const sBarra = snapDe(barra);
    expect(sBarra).toHaveLength(3);
    expect(sBarra[0]).toEqual({ ponto: barra.de, tipo: "no" });
    expect(sBarra[1]).toEqual({ ponto: barra.para, tipo: "no" });
    expect(sBarra[2]).toEqual({ ponto: { x: 500035, y: 7500030 }, tipo: "meio" });

    const sCasca = snapDe(casca);
    expect(sCasca).toHaveLength(5);
    expect(sCasca[0]).toEqual({ ponto: casca.nos[0], tipo: "no" });
    expect(sCasca[4]).toEqual({ ponto: { x: 500010, y: 7500010 }, tipo: "meio" });
    expect(snapDe(cascaTri)).toHaveLength(4);

    expect(snapDe(cargaNodal)).toEqual([{ ponto: { x: 500010, y: 7500020 }, tipo: "no" }]);
    const sCD = snapDe(cargaDistribuida);
    expect(sCD).toHaveLength(3);
    expect(sCD[2]).toEqual({ ponto: { x: 500035, y: 7500030 }, tipo: "meio" });
  });

  it("segmentos para barra, casca fechada e carga distribuída", () => {
    expect(segsDe(barra)).toEqual([[barra.de, barra.para]]);
    expect(segsDe(noFixo)).toEqual([]);
    expect(segsDe(cargaNodal)).toEqual([]);
    expect(segsDe(cargaDistribuida)).toEqual([[cargaDistribuida.de, cargaDistribuida.para]]);

    const segsCasca = segsDe(casca);
    expect(segsCasca).toHaveLength(4);
    expect(segsCasca[0]).toEqual([casca.nos[0], casca.nos[1]]);
    expect(segsCasca[3]).toEqual([casca.nos[3], casca.nos[0]]);

    const segsTri = segsDe(cascaTri);
    expect(segsTri).toHaveLength(3);
    expect(segsTri[2]).toEqual([cascaTri.nos[2], cascaTri.nos[0]]);
  });
});

describe("escala de cor térmica", () => {
  it("mapeia 0, 0.5, 0.75 e 1 para azul, verde, amarelo e vermelho", () => {
    expect(corMapaCalor(0)).toBe("#2563eb");
    expect(corMapaCalor(0.5)).toBe("#16a34a");
    expect(corMapaCalor(0.75)).toBe("#eab308");
    expect(corMapaCalor(1)).toBe("#dc2626");
    expect(corMapaCalor3D(0.5)).toBe(corMapaCalor(0.5));

    expect(rgbMapaCalor(0)).toEqual([37, 99, 235]);
    expect(rgbMapaCalor(0.5)).toEqual([22, 163, 74]);
    expect(rgbMapaCalor(0.75)).toEqual([234, 179, 8]);
    expect(rgbMapaCalor(1)).toEqual([220, 38, 38]);
  });

  it("é contínua entre paradas e não produz NaN fora da faixa", () => {
    const hex = /^#[0-9a-f]{6}$/;
    for (let i = 0; i <= 20; i++) {
      const cor = corMapaCalor(i / 20);
      expect(cor).toMatch(hex);
      expect(cor).not.toContain("NaN");
      const rgb = rgbMapaCalor(i / 20);
      expect(rgb).toHaveLength(3);
      for (const canal of rgb) {
        expect(Number.isFinite(canal)).toBe(true);
        expect(canal).toBeGreaterThanOrEqual(0);
        expect(canal).toBeLessThanOrEqual(255);
      }
    }
    expect(corMapaCalor(0.25)).not.toBe(corMapaCalor(0));
    expect(corMapaCalor(0.2)).not.toBe(corMapaCalor(0.8));

    expect(corMapaCalor(-2)).toBe(corMapaCalor(0));
    expect(corMapaCalor(4)).toBe(corMapaCalor(1));
    expect(corMapaCalor(Number.NaN)).toMatch(hex);
    expect(corMapaCalor(Number.NaN)).not.toContain("NaN");
    expect(corMapaCalor(Number.POSITIVE_INFINITY)).toBe(corMapaCalor(1));
    expect(corMapaCalor(Number.NEGATIVE_INFINITY)).toBe(corMapaCalor(0));
    const rgbNaN = rgbMapaCalor(Number.NaN);
    expect(rgbNaN.every((v) => Number.isFinite(v))).toBe(true);
  });
});

describe("rendererMef2D — desenho", () => {
  it("desenha todos os tipos em coordenadas UTM sem NaN", () => {
    for (const ent of todas2D) {
      const { ctx, chamadas } = criarCtxFalso();
      expect(() => rendererMef2D.desenhar(ctx, ent, estado())).not.toThrow();
      expect(chamadas.length).toBeGreaterThan(3);
      for (const chamada of chamadas) {
        for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
      }
    }
  });

  it("desenha com tema escuro, seleção, hover e arraste", () => {
    for (const ent of todas2D) {
      const { ctx, chamadas } = criarCtxFalso();
      rendererMef2D.desenhar(
        ctx,
        ent,
        estado({ tema: "escuro", selecionado: true, hover: true, arrastando: true }),
      );
      expect(chamadas.length).toBeGreaterThan(3);
      for (const chamada of chamadas) {
        for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
      }
    }
  });

  it("símbolos de apoio desenham mais traços que um nó livre", () => {
    const livre: NoMef2D = { ...noFixo, apoio: "livre" };
    const semApoio = criarCtxFalso();
    rendererMef2D.desenhar(semApoio.ctx, { ...livre, deslocamento: undefined }, estado());
    for (const apoio of ["fixo", "movel", "engaste"] as const) {
      const comApoio = criarCtxFalso();
      rendererMef2D.desenhar(
        comApoio.ctx,
        { ...noFixo, apoio, deslocamento: undefined },
        estado({ selecionado: true }),
      );
      expect(comApoio.chamadas.length).toBeGreaterThan(semApoio.chamadas.length);
      expect(comApoio.estilos.stroke.length).toBeGreaterThan(0);
    }
  });

  it("barra usa a cor térmica da taxa de utilização e rótulos técnicos", () => {
    const { ctx, estilos, textos } = criarCtxFalso();
    rendererMef2D.desenhar(ctx, barra, estado({ selecionado: true }));
    expect(estilos.stroke).toContain(corMapaCalor(0.82));
    const texto = textos.join(" | ");
    expect(texto).toContain("HEA 200");
    expect(texto).toContain("82%");
    expect(texto).toContain("N 120,0 kN");
    expect(texto).toContain("M 48,5 kNm");

    const critica = criarCtxFalso();
    rendererMef2D.desenhar(critica.ctx, { ...barra, taxaUtilizacao: 1.12 }, estado({ selecionado: true }));
    expect(critica.estilos.stroke).toContain(corMapaCalor(1.12));
    expect(critica.textos.join(" | ")).toContain("112%");
  });

  it("casca colorida pelo mapa de calor e com rótulo de valor quando ativa", () => {
    const { ctx, estilos, textos } = criarCtxFalso();
    rendererMef2D.desenhar(ctx, casca, estado({ selecionado: true }));
    expect(estilos.fill).toContain(corMapaCalor(0.67));
    expect(estilos.stroke).toContain("#2563eb");
    expect(textos.join(" | ")).toContain("L1");
    expect(textos.join(" | ")).toContain("0,67");
  });

  it("setas de carga com rótulo em kN e kN/m", () => {
    const nodal = criarCtxFalso();
    rendererMef2D.desenhar(nodal.ctx, cargaNodal, estado());
    expect(nodal.chamadas.length).toBeGreaterThan(8);
    expect(nodal.textos.join(" | ")).toContain("F1");
    expect(nodal.textos.join(" | ")).toContain("10,0 kN");

    const dist = criarCtxFalso();
    rendererMef2D.desenhar(dist.ctx, cargaDistribuida, estado());
    expect(dist.textos.join(" | ")).toContain("q1");
    expect(dist.textos.join(" | ")).toContain("5,0 kN/m");
     for (const chamada of [...nodal.chamadas, ...dist.chamadas]) {
       for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
     }

     const semVetor = criarCtxFalso();
    expect(() =>
      rendererMef2D.desenhar(
        semVetor.ctx,
        { ...cargaNodal, fx: 0, fy: 0, valor: 3 },
        estado(),
      ),
    ).not.toThrow();
    expect(semVetor.textos.join(" | ")).toContain("3,0 kN");
  });

  it("desenha preview sem NaN", () => {
    const preview = rendererMef2D.desenharPreview;
    expect(preview).toBeDefined();
    const { ctx, chamadas } = criarCtxFalso();
    preview?.(ctx, barra.de, barra.para, estado({ selecionado: true }));
    expect(chamadas.length).toBeGreaterThan(5);
    for (const chamada of chamadas) {
      for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
    }
  });
});

describe("gerarContornoPerfilMetalico — 6 perfis", () => {
  const perfis: Array<[TipoPerfilMetalico, number, number, number, number, number]> = [
    ["I", 200, 100, 6, 10, 12],
    ["H", 300, 300, 10, 15, 12],
    ["U", 300, 100, 9, 13.5, 8],
    ["L", 200, 200, 16, 16, 6],
    ["tubular", 200, 200, 8, 8, 32],
    ["retangular", 200, 100, 8, 8, 4],
  ];

  it("gera contorno fechado, finito, anti-horário e com dimensões reais para todos os perfis", () => {
    for (const [tipo, h, b, tw, tf, pontosEsperados] of perfis) {
      const pontos = gerarContornoPerfilMetalico(tipo, h, b, tw, tf);
      expect(pontos).toHaveLength(pontosEsperados);
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      let area2 = 0;
      for (let i = 0; i < pontos.length; i++) {
        const p = pontos[i];
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        const prox = pontos[(i + 1) % pontos.length];
        area2 += p.x * prox.y - prox.x * p.y;
      }
      expect(minX).toBeCloseTo(-b / 2, 9);
      expect(maxX).toBeCloseTo(b / 2, 9);
      expect(minY).toBeCloseTo(-h / 2, 9);
      expect(maxY).toBeCloseTo(h / 2, 9);
      expect(area2).toBeGreaterThan(0);
      // O último vértice não repete o primeiro (fechamento é implícito).
      expect(
        pontos[0].x === pontos[pontos.length - 1].x && pontos[0].y === pontos[pontos.length - 1].y,
      ).toBe(false);
    }
  });

  it("mantém geometria válida com dimensões inválidas (sem NaN)", () => {
    for (const tipo of ["I", "H", "U", "L", "tubular", "retangular"] as TipoPerfilMetalico[]) {
      const pontos = gerarContornoPerfilMetalico(tipo, Number.NaN, -10, 0, Infinity);
      expect(pontos.length).toBeGreaterThanOrEqual(4);
      for (const p of pontos) {
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
      }
    }
  });

  it("cria THREE.Shape com furo apenas no perfil tubular", () => {
    const formaI = criarFormaPerfilMetalico({ tipo: "I", h: 0.3, b: 0.15, tw: 0.0075, tf: 0.012 });
    expect(formaI).toBeInstanceOf(THREE.Shape);
    expect(formaI.holes).toHaveLength(0);

    const formaTub = criarFormaPerfilMetalico({
      tipo: "tubular",
      h: 0.2,
      b: 0.2,
      tw: 0.008,
      tf: 0.008,
    });
    expect(formaTub).toBeInstanceOf(THREE.Shape);
    expect(formaTub.holes).toHaveLength(1);
  });

  it("resolverPerfilMetalico interpreta nomes e objetos sem NaN", () => {
    const i = resolverPerfilMetalico("I 200x100x6x10");
    expect(i.tipo).toBe("I");
    expect(i.h).toBeCloseTo(0.2, 9);
    expect(i.b).toBeCloseTo(0.1, 9);
    expect(i.tw).toBeCloseTo(0.006, 9);
    expect(i.tf).toBeCloseTo(0.01, 9);

    const h = resolverPerfilMetalico("HEA 200");
    expect(h.tipo).toBe("H");
    expect(h.h).toBeCloseTo(0.2, 9);
    expect(h.b).toBeGreaterThan(0);

    const u = resolverPerfilMetalico("UPN 150");
    expect(u.tipo).toBe("U");
    expect(u.h).toBeCloseTo(0.15, 9);

    const l = resolverPerfilMetalico("L 100x100x10");
    expect(l.tipo).toBe("L");
    expect(l.b).toBeCloseTo(0.1, 9);

    const tub = resolverPerfilMetalico("TUB 219x8");
    expect(tub.tipo).toBe("tubular");
    expect(tub.h).toBeCloseTo(0.219, 9);
    expect(tub.tw).toBeCloseTo(0.008, 9);
    expect(tub.b).toBeCloseTo(0.219, 9);

    const ret = resolverPerfilMetalico("retangular 200x100");
    expect(ret.tipo).toBe("retangular");
    expect(ret.h).toBeCloseTo(0.2, 9);
    expect(ret.b).toBeCloseTo(0.1, 9);

    const vazio = resolverPerfilMetalico("");
    expect(vazio.h).toBeGreaterThan(0);

    const objeto = resolverPerfilMetalico({
      tipo: "H",
      h: 0.4,
      b: 0.4,
      tw: 0.01,
      tf: 0.02,
    });
    expect(objeto).toEqual({ tipo: "H", h: 0.4, b: 0.4, tw: 0.01, tf: 0.02 });

    const invalido = resolverPerfilMetalico({ tipo: "H", h: Number.NaN, b: -1, tw: 0, tf: Infinity });
    expect([invalido.h, invalido.b, invalido.tw, invalido.tf].every((v) => Number.isFinite(v) && v > 0)).toBe(
      true,
    );
  });
});

describe("primitivas 3D — helpers de deformada e diagrama", () => {
  it("pontoDeformada3D amplifica o deslocamento e tolera entradas inválidas", () => {
    const p = pontoDeformada3D([1, 2, 3], [0.1, 0.2, -0.2], 5);
    expect(p[0]).toBeCloseTo(1.5, 9);
    expect(p[1]).toBeCloseTo(3, 9);
    expect(p[2]).toBeCloseTo(2, 9);

    expect(pontoDeformada3D([1, 2, 3], undefined, 10)).toEqual([1, 2, 3]);
    expect(pontoDeformada3D([1, 2, 3], [Number.NaN, 0, 0], 10)).toEqual([1, 2, 3]);
    const invalido = pontoDeformada3D([Number.NaN, 0, 0], [1, 1, 1], Number.NaN);
    expect(invalido.every(Number.isFinite)).toBe(true);
  });

  it("geometriaDeformadaBarra3D devolve extremos, meio e comprimento coerentes", () => {
    const geo = geometriaDeformadaBarra3D(
      [0, 0, 0],
      [4, 0, 0],
      [0, 0, 0.5],
      [0, 0, 1],
      10,
    );
    expect(geo.de).toEqual([0, 0, 5]);
    expect(geo.para).toEqual([4, 0, 10]);
    expect(geo.meio[0]).toBeCloseTo(2, 9);
    expect(geo.meio[2]).toBeCloseTo(7.5, 9);
    expect(geo.comprimento).toBeCloseTo(Math.hypot(4, 0, 5), 9);

    const semDesloc = geometriaDeformadaBarra3D([0, 0, 0], [3, 4, 0]);
    expect(semDesloc.de).toEqual([0, 0, 0]);
    expect(semDesloc.para).toEqual([3, 4, 0]);
    expect(semDesloc.comprimento).toBeCloseTo(5, 9);

    const invalido = geometriaDeformadaBarra3D([Number.NaN, 0, 0], [0, Infinity, 0]);
    expect(invalido.de.every(Number.isFinite)).toBe(true);
    expect(invalido.para.every(Number.isFinite)).toBe(true);
    expect(Number.isFinite(invalido.comprimento)).toBe(true);
  });

  it("geometriaDiagrama3D desloca perpendicularmente pela escala, sem NaN", () => {
    const de: [number, number, number] = [0, 0, 0];
    const para: [number, number, number] = [4, 0, 0];
    const pontos = geometriaDiagrama3D(de, para, [0, 10, 0], { escala: 0.1 });
    expect(pontos).toHaveLength(3);
    expect(pontos[0]).toEqual([0, 0, 0]);
    expect(pontos[1][0]).toBeCloseTo(2, 9);
    expect(pontos[1][2]).toBeCloseTo(1, 9);
    expect(pontos[2]).toEqual([4, 0, 0]);

    const emY = geometriaDiagrama3D(de, para, [-5, 5], { escala: 0.2, direcao: [0, 1, 0] });
    expect(emY).toHaveLength(2);
    expect(emY[0][1]).toBeCloseTo(-1, 9);
    expect(emY[1][1]).toBeCloseTo(1, 9);
    expect(emY[0][2]).toBeCloseTo(0, 9);

    // Direção paralela à barra é projetada para uma perpendicular.
    const paralela = geometriaDiagrama3D(de, para, [10], { escala: 1, direcao: [1, 0, 0] });
    expect(paralela).toHaveLength(1);
    expect(paralela[0][0]).toBeCloseTo(2, 9);
    expect(Math.hypot(paralela[0][1], paralela[0][2])).toBeCloseTo(10, 9);

    // Barra vertical usa fallback perpendicular em X.
    const vertical = geometriaDiagrama3D([0, 0, 0], [0, 0, 4], [0, 10], { escala: 0.1 });
    expect(vertical[1][0]).toBeCloseTo(1, 9);
    expect(vertical[1][2]).toBeCloseTo(4, 9);

    expect(geometriaDiagrama3D(de, para, [])).toEqual([]);
    const sujo = geometriaDiagrama3D(de, para, [Number.NaN, Infinity, -10], {
      escala: 0.1,
    });
    for (const p of sujo) expect(p.every(Number.isFinite)).toBe(true);
    const invalido = geometriaDiagrama3D([Number.NaN, 0, 0], [1, 0, 0], [10], { escala: Number.NaN });
    expect(invalido[0].every(Number.isFinite)).toBe(true);
  });

  it("posicaoNoMef3D aceita posicao ou x/y/z e nunca retorna NaN", () => {
    const porPosicao: NoMef3D3D = { id: "n", tipo: "no", posicao: [1, 2, 3] };
    expect(posicaoNoMef3D(porPosicao)).toEqual([1, 2, 3]);
    const porEixos: NoMef3D3D = { id: "n", tipo: "no", x: 4, y: 5, z: 6 };
    expect(posicaoNoMef3D(porEixos)).toEqual([4, 5, 6]);
    const vazio: NoMef3D3D = { id: "n", tipo: "no", x: Number.NaN };
    expect(posicaoNoMef3D(vazio)).toEqual([0, 0, 0]);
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

function colecaoMeshStandard(els: ElemR3F[]): ElemR3F[] {
  return els.filter((e) => e.type === "meshStandardMaterial");
}

function filhosDe(el: ElemR3F): ElemR3F[] {
  const filhos = el.props.children;
  if (filhos === undefined) return [];
  if (Array.isArray(filhos)) return filhos as ElemR3F[];
  return [filhos as ElemR3F];
}

const no3Fixo: NoMef3D3D = { id: "n3-fixo", tipo: "no", posicao: [0, 0, 0], apoio: "fixo" };
const no3Movel: NoMef3D3D = { id: "n3-movel", tipo: "no", x: 5, y: 0, z: 0, apoio: "movel" };
const no3Engaste: NoMef3D3D = { id: "n3-engaste", tipo: "no", posicao: [0, 5, 0], apoio: "engaste" };

const barra3I: BarraMef3D = {
  id: "b3-i",
  tipo: "barra",
  nome: "P1",
  de: [0, 0, 0],
  para: [0, 0, 4],
  perfil: { tipo: "I", h: 0.3, b: 0.15, tw: 0.0075, tf: 0.012 },
  esforcos: { n: [0, 10, 0], v: [0, 5, 0], m: [0, 20, 0] },
  deslocamentoDe: [0, 0, 0.5],
  deslocamentoPara: [0, 0, 1],
};

const casca3: ShellMef3D3D = {
  id: "s3-1",
  tipo: "shell",
  nome: "L3",
  nos: [
    [0, 0, 4],
    [2, 0, 4],
    [2, 2, 4],
    [0, 2, 4],
  ],
  valorMapa: 0.67,
};

const barraHorizontal: BarraMef3D = {
  id: "b3-h",
  tipo: "barra",
  de: [0, 0, 0],
  para: [4, 0, 0],
  perfil: "HEA 200",
  esforcos: { m: [0, 10, 0] },
  deslocamentoDe: [0, 0, 0.5],
  deslocamentoPara: [0, 0, 1],
};

const carga3Nodal: CargaMef3D3D = {
  id: "c3-n",
  tipo: "nodal",
  nome: "F3",
  posicao: [0, 0, 4],
  fx: 0,
  fy: 0,
  fz: -10,
  valor: 10,
};

const carga3Distribuida: CargaMef3D3D = {
  id: "c3-d",
  tipo: "distribuida",
  nome: "q3",
  de: [0, 0, 4],
  para: [4, 0, 4],
  fx: 0,
  fy: 0,
  fz: -5,
  valor: 5,
};

describe("CenaMef3D — PBR, perfis extrudados, cascas, apoios, cargas, diagramas", () => {
  it("renderiza seções extrudadas reais para todos os perfis, com aço PBR e sombras", () => {
    const tipos: TipoPerfilMetalico[] = ["I", "H", "U", "L", "tubular", "retangular"];
    // Barras com comprimento real, cada uma em uma direção.
    const entidades: EntidadeMef3D[] = [
      ...tipos.map((tipo, i) => ({
        id: `b-${tipo}`,
        tipo: "barra" as const,
        de: [i * 2, 0, 0] as [number, number, number],
        para: [i * 2 + 1.5, 0, 0] as [number, number, number],
        perfil: { tipo, h: 0.2, b: 0.1, tw: 0.006, tf: 0.01 },
      })),
      barra3I,
      casca3,
    ];
    const cena = CenaMef3D({ entidades });
    const els = coletarElementos(cena);
    expect(els[0].type).toBe("group");
    expect(els[0].props.name).toBe("cena-mef-3d");

    const extrusoes = els.filter((e) => e.type === "extrudeGeometry");
    expect(extrusoes.length).toBe(tipos.length + 2);
    for (const ext of extrusoes) {
      const args = ext.props.args as [THREE.Shape, { depth: number }];
      expect(args[0]).toBeInstanceOf(THREE.Shape);
      expect(args[1].depth).toBeGreaterThan(0);
      expect(Number.isFinite(args[1].depth)).toBe(true);
    }
    const tubular = extrusoes.find(
      (e) => (e.props.args as [THREE.Shape])[0].holes.length > 0,
    );
    expect(tubular).toBeDefined();
    expect((tubular!.props.args as [THREE.Shape])[0].holes[0]).toBeInstanceOf(THREE.Path);

    const materiais = colecaoMeshStandard(els);
    expect(materiais.length).toBeGreaterThanOrEqual(8);
    for (const material of materiais) {
      expect(typeof material.props.roughness).toBe("number");
      expect(typeof material.props.metalness).toBe("number");
      expect(Number.isFinite(material.props.roughness as number)).toBe(true);
      expect(Number.isFinite(material.props.metalness as number)).toBe(true);
    }
    expect(
      materiais.some(
        (m) => m.props.roughness === 0.35 && m.props.metalness === 0.45,
      ),
    ).toBe(true);

    const meshes = els.filter((e) => e.type === "mesh");
    expect(meshes.length).toBeGreaterThan(0);
    for (const mesh of meshes) {
      const filhos = filhosDe(mesh);
      const temMaterialPbr = filhos.some((c) => c.type === "meshStandardMaterial");
      if (temMaterialPbr) {
        expect(mesh.props.castShadow).toBe(true);
        expect(mesh.props.receiveShadow).toBe(true);
      }
    }
  });

  it("placas/cascas usam a cor do mapa de tensão", () => {
    const cena = CenaMef3D({ entidades: [casca3] });
    const els = coletarElementos(cena);
    const materiais = colecaoMeshStandard(els);
    const cores = materiais.map((m) => m.props.color);
    expect(cores).toContain(corMapaCalor(0.67));
  });

  it("renderiza apoios 3D (pirâmide e bloco de engaste) e nós", () => {
    const cena = CenaMef3D({ entidades: [no3Fixo, no3Movel, no3Engaste] });
    const els = coletarElementos(cena);
    expect(els.some((e) => e.type === "coneGeometry")).toBe(true);
    expect(els.some((e) => e.type === "boxGeometry")).toBe(true);
    expect(els.some((e) => e.type === "sphereGeometry")).toBe(true);
    for (const el of els) {
      for (const [chave, valor] of Object.entries(el.props)) {
        if (chave === "children" || chave === "userData" || typeof valor === "function") continue;
        if (typeof valor === "number") expect(Number.isFinite(valor)).toBe(true);
        if (Array.isArray(valor)) {
          for (const v of valor) {
            if (typeof v === "number") expect(Number.isFinite(v)).toBe(true);
          }
        }
      }
    }
  });

  it("renderiza setas de carga 3D para cargas nodais e distribuídas", () => {
    const nodal = coletarElementos(CenaMef3D({ entidades: [carga3Nodal] }));
    expect(nodal.filter((e) => e.type === "cylinderGeometry")).toHaveLength(1);
    expect(nodal.filter((e) => e.type === "coneGeometry")).toHaveLength(1);

    const dist = coletarElementos(CenaMef3D({ entidades: [carga3Distribuida] }));
    const cilindros = dist.filter((e) => e.type === "cylinderGeometry");
    const cones = dist.filter((e) => e.type === "coneGeometry");
    expect(cones.length).toBeGreaterThanOrEqual(2);
    expect(cilindros.length).toBeGreaterThan(cones.length);

    const semVetor = coletarElementos(
      CenaMef3D({ entidades: [{ ...carga3Nodal, fx: 0, fy: 0, fz: 0, valor: 0 }] }),
    );
    expect(semVetor.some((e) => e.type === "coneGeometry")).toBe(false);
  });

  it("renderiza diagramas N/V/M 3D com geometria de fita amplificada pela escala", () => {
    const cena = CenaMef3D({
      entidades: [barraHorizontal],
      diagrama: "M",
      escalaDiagrama: 0.1,
    });
    const els = coletarElementos(cena);
    const malhaDiagrama = els.find(
      (e) => e.type === "mesh" && e.props.geometry instanceof THREE.BufferGeometry,
    );
    expect(malhaDiagrama).toBeDefined();
    const geo = malhaDiagrama!.props.geometry as THREE.BufferGeometry;
    const atributo = geo.getAttribute("position") as THREE.BufferAttribute;
    expect(atributo.count).toBe(6 * (3 - 1));
    const posicoes = Array.from(atributo.array as ArrayLike<number>);
    expect(posicoes.every(Number.isFinite)).toBe(true);
    geo.computeBoundingBox();
    expect(geo.boundingBox!.max.z).toBeCloseTo(1, 6);

    const material = filhosDe(malhaDiagrama!).find((e) => e.type === "meshStandardMaterial");
    expect(material?.props.color).toBe("#dc2626");

    for (const [chave, cor] of [
      ["N", "#2563eb"],
      ["V", "#16a34a"],
      ["M", "#dc2626"],
    ] as const) {
      const valores = [0, 10, 0];
      const ent: BarraMef3D = {
        ...barraHorizontal,
        esforcos: {
          n: chave === "N" ? valores : undefined,
          v: chave === "V" ? valores : undefined,
          m: chave === "M" ? valores : undefined,
        },
      };
      const elementos = coletarElementos(
        CenaMef3D({ entidades: [ent], diagrama: chave, escalaDiagrama: 0.1 }),
      );
      const mat3d = elementos
        .filter((e) => e.type === "meshStandardMaterial")
        .map((e) => e.props.color);
      expect(mat3d).toContain(cor);
    }
  });

  it("renderiza a deformada amplificada e respeita fator e visibilidade", () => {
    const cena = CenaMef3D({
      entidades: [barraHorizontal],
      fatorDeformada: 10,
    });
    const els = coletarElementos(cena);
    const linha = els.find(
      (e) =>
        e.type === "lineSegments" &&
        filhosDe(e).some(
          (c) => c.type === "lineBasicMaterial" && c.props.color === "#f43f5e",
        ),
    );
    expect(linha).toBeDefined();
    const geo = linha!.props.geometry as THREE.BufferGeometry;
    const atributo = geo.getAttribute("position") as THREE.BufferAttribute;
    const arr = Array.from(atributo.array as ArrayLike<number>);
    expect(arr[0]).toBeCloseTo(0, 6);
    expect(arr[2]).toBeCloseTo(5, 6);
    expect(arr[3]).toBeCloseTo(4, 6);
    expect(arr[5]).toBeCloseTo(10, 6);

    const semDeformada = coletarElementos(
      CenaMef3D({ entidades: [barraHorizontal], mostrarDeformada: false, fatorDeformada: 10 }),
    );
    expect(
      semDeformada.some(
        (e) =>
          e.type === "lineSegments" &&
          filhosDe(e).some(
            (c) => c.type === "lineBasicMaterial" && c.props.color === "#f43f5e",
          ),
      ),
    ).toBe(false);

    const semDeslocamento = coletarElementos(
      CenaMef3D({
        entidades: [{ ...barraHorizontal, deslocamentoDe: undefined, deslocamentoPara: undefined }],
      }),
    );
    expect(
      semDeslocamento.some(
        (e) =>
          e.type === "lineSegments" &&
          filhosDe(e).some(
            (c) => c.type === "lineBasicMaterial" && c.props.color === "#f43f5e",
          ),
      ),
    ).toBe(false);
  });

  it("aplica realce de seleção/hover e emite onSelecionar apenas em clique curto", () => {
    const entidades: EntidadeMef3D[] = [no3Fixo, barra3I, casca3, carga3Nodal];
    const onSelecionar = vi.fn();
    const onHover = vi.fn();
    const cena = CenaMef3D({
      entidades,
      selecionadoId: barra3I.id,
      hoverId: casca3.id,
      onSelecionar,
      onHover,
    });
    const els = coletarElementos(cena);
    const emissivos = colecaoMeshStandard(els).map((e) => e.props.emissive);
    expect(emissivos).toContain("#7c3aed");
    expect(emissivos).toContain("#38bdf8");

    const grupos = els.filter(
      (e) =>
        typeof e.props.onClick === "function" &&
        (e.props.userData as { id?: string } | undefined)?.id === barra3I.id,
    );
    expect(grupos).toHaveLength(1);
    const onClick = grupos[0].props.onClick as (e: {
      stopPropagation: () => void;
      delta?: number;
    }) => void;
    const parar = vi.fn();
    onClick({ stopPropagation: parar, delta: 0 });
    expect(parar).toHaveBeenCalledTimes(1);
    expect(onSelecionar).toHaveBeenCalledWith(barra3I.id);
    onClick({ stopPropagation: parar, delta: 12 });
    expect(onSelecionar).toHaveBeenCalledTimes(1);

    const onOver = grupos[0].props.onPointerOver as (e: {
      stopPropagation: () => void;
    }) => void;
    const onOut = grupos[0].props.onPointerOut as (e: { stopPropagation: () => void }) => void;
    onOver({ stopPropagation: () => {} });
    expect(onHover).toHaveBeenCalledWith(barra3I.id);
    onOut({ stopPropagation: () => {} });
    expect(onHover).toHaveBeenCalledWith(null);
  });

  it("tolera entidades inválidas sem produzir NaN", () => {
    const entidades: EntidadeMef3D[] = [
      { id: "n", tipo: "no", x: Number.NaN },
      { id: "b", tipo: "barra", de: [Number.NaN, 0, 0], para: [0, 0, 0], perfil: "???" },
      { id: "s", tipo: "shell", nos: [] },
      {
        id: "s2",
        tipo: "shell",
        nos: [
          [0, 0, 0],
          [1, 0, 0],
          [2, 0, 0],
        ],
      },
      { id: "c", tipo: "nodal", fx: Number.NaN, fy: 0 },
    ];
    const els = coletarElementos(CenaMef3D({ entidades, diagrama: "N", escalaDiagrama: Number.NaN }));
    for (const el of els) {
      for (const [chave, valor] of Object.entries(el.props)) {
        if (chave === "children" || chave === "userData" || typeof valor === "function") continue;
        if (typeof valor === "number") expect(Number.isFinite(valor)).toBe(true);
        if (Array.isArray(valor)) {
          for (const v of valor) {
            if (typeof v === "number") expect(Number.isFinite(v)).toBe(true);
          }
        }
        if (typeof valor === "string") expect(valor).not.toContain("NaN");
      }
    }
  });
});

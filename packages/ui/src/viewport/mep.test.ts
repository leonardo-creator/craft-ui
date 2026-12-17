import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import type { Vec3 } from "./geometria";
import type { EstadoRender2D, Vista2D } from "./renderers2d/tipos";
import {
  CORES_SISTEMA_MEP,
  centroEntidadeMep2D,
  coresSistemaMep,
  dimensoesQuadroMep,
  etiquetaCondutoMep,
  etiquetaPrumadaMep,
  etiquetaPontoMep,
  etiquetaQuadroMep,
  prefixoSistemaMep,
  rendererMep2D,
  tipoPontoEfetivo,
  tipoQuadroEfetivo,
  type CondutoMep2D,
  type EntidadeMep2D,
  type PontoMep2D,
  type PrumadaMep2D,
  type QuadroMep2D,
  type SistemaMep,
  type TipoPontoMep,
  type TipoQuadroMep,
} from "./renderers2d/mep";
import {
  CORES_SISTEMA_MEP_3D,
  CenaMep3D,
  corSistemaMep3D,
  dimensoesQuadro3D,
  geometriaConduto3D,
  geometriaPrumada3D,
  geometriaQuadro3D,
  type CondutoMep3D,
  type EntidadeMep3D,
  type PontoMep3D,
  type PrumadaMep3D,
  type QuadroMep3D,
} from "./primitivas3d/mep";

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

const SISTEMAS: SistemaMep[] = ["agua_fria", "agua_quente", "esgoto", "gas", "incendio", "eletrica"];

const prumada: PrumadaMep2D = {
  id: "pr-1",
  tipo: "prumada",
  sistema: "agua_fria",
  nome: "Prumada AF",
  etiqueta: "AF-1",
  x: 500010,
  y: 7500020,
  sentido: "subindo",
};

const conduto: CondutoMep2D = {
  id: "cd-1",
  tipo: "conduto",
  sistema: "agua_quente",
  de: { x: 500000, y: 7500000 },
  para: { x: 500040, y: 7500010 },
  dnMm: 25,
  circuito: "TQ-1",
};

const quadro: QuadroMep2D = {
  id: "qd-1",
  tipo: "quadro",
  sistema: "eletrica",
  x: 500100,
  y: 7500060,
  largura: 1.6,
  altura: 1.0,
  identificacao: "QG-01",
  tipoQuadro: "eletrico",
  circuitos: 12,
};

const ponto: PontoMep2D = {
  id: "pt-1",
  tipo: "ponto",
  sistema: "eletrica",
  x: 500150,
  y: 7500080,
  tipoPonto: "tomada",
  etiqueta: "T-01",
};

const todas2D: EntidadeMep2D[] = [prumada, conduto, quadro, ponto];

const bboxDe = (e: EntidadeMep2D) => rendererMep2D.bbox(e);
const snapDe = (e: EntidadeMep2D) => rendererMep2D.pontosSnap(e);
const segsDe = (e: EntidadeMep2D) => (rendererMep2D.segmentos ? rendererMep2D.segmentos(e) : []);

describe("rendererMep2D — bbox, snap e segmentos", () => {
  it("identifica pelo id e calcula centro", () => {
    expect(rendererMep2D.id(prumada)).toBe("pr-1");
    expect(rendererMep2D.id(conduto)).toBe("cd-1");
    expect(rendererMep2D.id(quadro)).toBe("qd-1");
    expect(rendererMep2D.id(ponto)).toBe("pt-1");
    expect(centroEntidadeMep2D(prumada)).toEqual({ x: 500010, y: 7500020 });
    expect(centroEntidadeMep2D(conduto)).toEqual({ x: 500020, y: 7500005 });
    expect(centroEntidadeMep2D(quadro)).toEqual({ x: 500100, y: 7500060 });
    expect(centroEntidadeMep2D(ponto)).toEqual({ x: 500150, y: 7500080 });
  });

  it("bbox de prumada, conduto, quadro e ponto", () => {
    const bPr = bboxDe(prumada);
    expect(bPr.minX).toBeCloseTo(500009.5, 6);
    expect(bPr.minY).toBeCloseTo(7500019.5, 6);
    expect(bPr.maxX).toBeCloseTo(500010.5, 6);
    expect(bPr.maxY).toBeCloseTo(7500020.5, 6);

    const bCd = bboxDe(conduto);
    expect(bCd.minX).toBeCloseTo(499999.75, 6);
    expect(bCd.minY).toBeCloseTo(7499999.75, 6);
    expect(bCd.maxX).toBeCloseTo(500040.25, 6);
    expect(bCd.maxY).toBeCloseTo(7500010.25, 6);

    const bQd = bboxDe(quadro);
    expect(bQd.minX).toBeCloseTo(500099.2, 6);
    expect(bQd.minY).toBeCloseTo(7500059.5, 6);
    expect(bQd.maxX).toBeCloseTo(500100.8, 6);
    expect(bQd.maxY).toBeCloseTo(7500060.5, 6);

    const bPt = bboxDe(ponto);
    expect(bPt.minX).toBeCloseTo(500149.6, 6);
    expect(bPt.minY).toBeCloseTo(7500079.6, 6);
    expect(bPt.maxX).toBeCloseTo(500150.4, 6);
    expect(bPt.maxY).toBeCloseTo(7500080.4, 6);

    for (const ent of todas2D) {
      const b = bboxDe(ent);
      expect([b.minX, b.minY, b.maxX, b.maxY].every(Number.isFinite)).toBe(true);
      expect(b.maxX).toBeGreaterThanOrEqual(b.minX);
      expect(b.maxY).toBeGreaterThanOrEqual(b.minY);
    }
  });
});

describe("rendererMep2D — snap e segmentos", () => {
  it("pontos de snap para todos os tipos", () => {
    const sPr = snapDe(prumada);
    expect(sPr).toHaveLength(5);
    expect(sPr[0]).toEqual({ ponto: { x: 500010, y: 7500020 }, tipo: "no" });
    expect(sPr[1].ponto.x).toBeCloseTo(500010.5, 6);
    expect(sPr[2].ponto.x).toBeCloseTo(500009.5, 6);
    expect(sPr[3].ponto.y).toBeCloseTo(7500020.5, 6);
    expect(sPr[4].ponto.y).toBeCloseTo(7500019.5, 6);

    const sCd = snapDe(conduto);
    expect(sCd).toHaveLength(3);
    expect(sCd[0]).toEqual({ ponto: conduto.de, tipo: "no" });
    expect(sCd[1]).toEqual({ ponto: conduto.para, tipo: "no" });
    expect(sCd[2]).toEqual({ ponto: { x: 500020, y: 7500005 }, tipo: "meio" });

    const sQd = snapDe(quadro);
    expect(sQd).toHaveLength(5);
    expect(sQd[0]).toEqual({ ponto: { x: 500100, y: 7500060 }, tipo: "no" });
    expect(sQd[1].ponto.x).toBeCloseTo(500099.2, 6);
    expect(sQd[1].ponto.y).toBeCloseTo(7500059.5, 6);
    expect(sQd[2].ponto.x).toBeCloseTo(500100.8, 6);
    expect(sQd[2].ponto.y).toBeCloseTo(7500059.5, 6);
    expect(sQd[3].ponto.x).toBeCloseTo(500100.8, 6);
    expect(sQd[3].ponto.y).toBeCloseTo(7500060.5, 6);
    expect(sQd[4].ponto.x).toBeCloseTo(500099.2, 6);
    expect(sQd[4].ponto.y).toBeCloseTo(7500060.5, 6);

    const sPt = snapDe(ponto);
    expect(sPt).toHaveLength(5);
    expect(sPt[0]).toEqual({ ponto: { x: 500150, y: 7500080 }, tipo: "no" });
    expect(sPt[1].ponto.x).toBeCloseTo(500150.4, 6);
    expect(sPt[2].ponto.x).toBeCloseTo(500149.6, 6);
    expect(sPt[3].ponto.y).toBeCloseTo(7500080.4, 6);
    expect(sPt[4].ponto.y).toBeCloseTo(7500079.6, 6);
  });
});

describe("rendererMep2D — segmentos", () => {
  it("segmentos para conduto, quadro e símbolos pontuais", () => {
    expect(segsDe(conduto)).toEqual([[conduto.de, conduto.para]]);
    expect(segsDe(prumada)).toEqual([]);
    expect(segsDe(ponto)).toEqual([]);

    const segsQd = segsDe(quadro);
    expect(segsQd).toHaveLength(4);
    expect(segsQd[0][0].x).toBeCloseTo(500099.2, 6);
    expect(segsQd[0][0].y).toBeCloseTo(7500059.5, 6);
    expect(segsQd[0][1].x).toBeCloseTo(500100.8, 6);
    expect(segsQd[1][1].y).toBeCloseTo(7500060.5, 6);
    expect(segsQd[2][0].x).toBeCloseTo(500100.8, 6);
    expect(segsQd[2][0].y).toBeCloseTo(7500060.5, 6);
    expect(segsQd[3][1].x).toBeCloseTo(500099.2, 6);
    expect(segsQd[3][1].y).toBeCloseTo(7500059.5, 6);
  });
});

describe("renderers MEP 2D — helpers puros", () => {
  it("dimensões de quadro e fallbacks", () => {
    expect(dimensoesQuadroMep({})).toEqual({ largura: 1.6, altura: 1.0 });
    expect(dimensoesQuadroMep({ largura: 3, altura: 2 })).toEqual({ largura: 3, altura: 2 });
    expect(dimensoesQuadroMep({ largura: -1, altura: Number.NaN })).toEqual({ largura: 1.6, altura: 1.0 });
    expect(dimensoesQuadroMep({ largura: 0.001, altura: 0.001 })).toEqual({ largura: 0.05, altura: 0.05 });
  });

  it("etiquetas técnicas e prefixos por sistema", () => {
    expect(prefixoSistemaMep("agua_fria")).toBe("AF");
    expect(prefixoSistemaMep("agua_quente")).toBe("TQ");
    expect(prefixoSistemaMep("eletrica")).toBe("PC");
    expect(prefixoSistemaMep("esgoto")).toBe("ES");
    expect(prefixoSistemaMep("gas")).toBe("GLP");
    expect(prefixoSistemaMep("incendio")).toBe("HI");

    expect(etiquetaPrumadaMep(prumada)).toBe("AF-1");
    expect(etiquetaPrumadaMep({ id: "pr-7", sistema: "agua_quente" })).toBe("TQ-7");
    expect(etiquetaPrumadaMep({ id: "pr-1", sistema: "eletrica" })).toBe("PC-1");
    expect(etiquetaPrumadaMep({ id: "x", sistema: "gas", etiqueta: "GLP-4" })).toBe("GLP-4");

    expect(etiquetaCondutoMep(conduto)).toBe("TQ-1 · DN 25");
    expect(etiquetaQuadroMep(quadro)).toBe("QG-01 · 12 circ.");
    expect(etiquetaQuadroMep({ id: "qd-9", tipo: "quadro", sistema: "gas", x: 0, y: 0 })).toBe("GLP-9");
    expect(etiquetaQuadroMep({ id: "qd-2", tipo: "quadro", sistema: "agua_fria", x: 0, y: 0 })).toBe("Barrilete-2");
    expect(etiquetaPontoMep(ponto)).toBe("T-01 · Tomada");

    expect(tipoPontoEfetivo({ sistema: "eletrica" })).toBe("tomada");
    expect(tipoPontoEfetivo({ sistema: "incendio" })).toBe("hidrante");
    expect(tipoPontoEfetivo({ sistema: "agua_fria" })).toBe("ponto_hidraulico");
    expect(tipoPontoEfetivo({ sistema: "agua_fria", tipoPonto: "sprinkler" })).toBe("sprinkler");

    expect(tipoQuadroEfetivo({ sistema: "eletrica" })).toBe("eletrico");
    expect(tipoQuadroEfetivo({ sistema: "gas" })).toBe("central_glp");
    expect(tipoQuadroEfetivo({ sistema: "agua_fria" })).toBe("barrilete");
    expect(tipoQuadroEfetivo({ sistema: "agua_fria", tipoQuadro: "eletrico" })).toBe("eletrico");
  });
});

describe("rendererMep2D — desenho", () => {
  it("desenha todos os tipos em coordenadas UTM sem NaN", () => {
    for (const ent of todas2D) {
      const { ctx, chamadas } = criarCtxFalso();
      expect(() => rendererMep2D.desenhar(ctx, ent, estado())).not.toThrow();
      expect(chamadas.length).toBeGreaterThan(3);
      for (const chamada of chamadas) {
        for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
      }
    }
  });

  it("desenha preview sem NaN", () => {
    const preview = rendererMep2D.desenharPreview;
    expect(preview).toBeDefined();
    const { ctx, chamadas } = criarCtxFalso();
    preview?.(ctx, conduto.de, conduto.para, estado({ selecionado: true }));
    expect(chamadas.length).toBeGreaterThan(5);
    for (const chamada of chamadas) {
      for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
    }
  });
});

describe("rendererMep2D — variantes", () => {
  it("desenha todas as variantes de ponto, quadro e prumada descendente", () => {
    const tiposPonto: TipoPontoMep[] = ["tomada", "luminaria", "ponto_hidraulico", "hidrante", "sprinkler"];
    const tiposQuadro: TipoQuadroMep[] = ["eletrico", "barrilete", "central_glp"];
    const variantes: EntidadeMep2D[] = [
      { ...prumada, id: "pr-desc", sentido: "descendo", sistema: "esgoto", etiqueta: "ES-1", dnMm: 50 },
      ...tiposPonto.map((tipoPonto, i): PontoMep2D => ({
        id: `pt-var-${i}`,
        tipo: "ponto",
        sistema: "eletrica",
        x: 500200 + i,
        y: 7500100,
        tipoPonto,
        etiqueta: `P-${i}`,
      })),
      ...tiposQuadro.map((tipoQuadro, i): QuadroMep2D => ({
        id: `qd-var-${i}`,
        tipo: "quadro",
        sistema: "eletrica",
        x: 500300,
        y: 7500200,
        tipoQuadro,
      })),
    ];
    for (const ent of variantes) {
      const { ctx, chamadas } = criarCtxFalso();
      expect(() => rendererMep2D.desenhar(ctx, ent, estado())).not.toThrow();
      for (const chamada of chamadas) {
        for (const arg of chamada.args) expect(Number.isFinite(arg)).toBe(true);
      }
    }
  });
});

describe("rendererMep2D — cores por sistema", () => {
  it("define a paleta normativa nos temas claro e escuro", () => {
    const claro: Record<SistemaMep, string> = {
      agua_fria: "#0369a1",
      agua_quente: "#dc2626",
      esgoto: "#a16207",
      gas: "#eab308",
      incendio: "#b91c1c",
      eletrica: "#d97706",
    };
    const escuro: Record<SistemaMep, string> = {
      agua_fria: "#38bdf8",
      agua_quente: "#f87171",
      esgoto: "#ca8a04",
      gas: "#fde047",
      incendio: "#ef4444",
      eletrica: "#fbbf24",
    };
    for (const sistema of SISTEMAS) {
      expect(coresSistemaMep(sistema, "claro").principal).toBe(claro[sistema]);
      expect(coresSistemaMep(sistema, "escuro").principal).toBe(escuro[sistema]);
      expect(CORES_SISTEMA_MEP.claro[sistema].principal).toBe(claro[sistema]);
      expect(CORES_SISTEMA_MEP.escuro[sistema].principal).toBe(escuro[sistema]);
      for (const tema of ["claro", "escuro"] as const) {
        const cores = coresSistemaMep(sistema, tema);
        for (const valor of [cores.principal, cores.borda, cores.fundo, cores.halo, cores.brilho]) {
          expect(valor.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("pinta condutos e entidades com a cor normativa do sistema", () => {
    for (const sistema of SISTEMAS) {
      for (const tema of ["claro", "escuro"] as const) {
        const { ctx, estilos } = criarCtxFalso();
        rendererMep2D.desenhar(ctx, { ...conduto, id: `cd-${sistema}`, sistema }, estado({ tema }));
        expect(estilos.stroke).toContain(CORES_SISTEMA_MEP[tema][sistema].principal);
      }
    }
    for (const ent of todas2D) {
      const { ctx, estilos } = criarCtxFalso();
      rendererMep2D.desenhar(ctx, ent, estado({ tema: "claro" }));
      expect(estilos.stroke).toContain(CORES_SISTEMA_MEP.claro[ent.sistema].principal);
    }
  });
});

describe("rendererMep2D — rótulos e realce", () => {
  it("gera rótulos técnicos legíveis para prumada, conduto, quadro e ponto", () => {
    for (const etiqueta of ["AF-1", "TQ-1", "PC-1"]) {
      const { ctx, textos } = criarCtxFalso();
      rendererMep2D.desenhar(ctx, { ...prumada, id: `pr-${etiqueta}`, etiqueta }, estado());
      expect(textos).toContain(etiqueta);
    }

    const cd = criarCtxFalso();
    rendererMep2D.desenhar(cd.ctx, conduto, estado());
    expect(cd.textos.some((t) => t.includes("TQ-1") && t.includes("DN 25"))).toBe(true);

    const qd = criarCtxFalso();
    rendererMep2D.desenhar(qd.ctx, quadro, estado());
    expect(qd.textos).toContain("QG-01 · 12 circ.");

    const pt = criarCtxFalso();
    rendererMep2D.desenhar(pt.ctx, ponto, estado());
    expect(pt.textos).toContain("T-01 · Tomada");
  });

  it("aplica halo de seleção/hover e ignora coordenadas não finitas sem lançar", () => {
    const sel = criarCtxFalso();
    rendererMep2D.desenhar(sel.ctx, conduto, estado({ selecionado: true }));
    expect(sel.estilos.stroke).toContain("rgba(37,99,235,0.22)");

    const hov = criarCtxFalso();
    rendererMep2D.desenhar(hov.ctx, quadro, estado({ hover: true }));
    expect(hov.estilos.fill).toContain("rgba(29,78,216,0.16)");

    const invalida: EntidadeMep2D = { ...prumada, id: "nan", x: Number.NaN, y: Number.NaN };
    const semNada = criarCtxFalso();
    expect(() => rendererMep2D.desenhar(semNada.ctx, invalida, estado())).not.toThrow();
    expect(semNada.chamadas).toHaveLength(0);
  });
});

describe("primitivas 3D — helpers puros", () => {
  it("geometriaPrumada3D calcula altura, centro, raio e sentido sem NaN", () => {
    const geo = geometriaPrumada3D(500000, 7500000, 700, 703.5, 32, "subindo");
    expect(geo.altura).toBeCloseTo(3.5, 9);
    expect(geo.raio).toBeCloseTo(32 / 2000, 9);
    expect(geo.centro[0]).toBe(500000);
    expect(geo.centro[1]).toBe(7500000);
    expect(geo.centro[2]).toBeCloseTo(701.75, 9);
    expect(geo.base).toEqual([500000, 7500000, 700]);
    expect(geo.topo).toEqual([500000, 7500000, 703.5]);
    expect(geo.cotaBase).toBe(700);
    expect(geo.cotaTopo).toBe(703.5);
    expect(geo.sentido).toBe("subindo");

    const padrao = geometriaPrumada3D(10, 20, 5);
    expect(padrao.altura).toBeCloseTo(3, 9);
    expect(padrao.cotaTopo).toBeCloseTo(8, 9);
    expect(padrao.centro[2]).toBeCloseTo(6.5, 9);
    expect(padrao.raio).toBeCloseTo(25 / 2000, 9);
    expect(padrao.sentido).toBe("subindo");

    const invertida = geometriaPrumada3D(1, 2, 720, 716, 100, "descendo");
    expect(invertida.altura).toBeCloseTo(4, 9);
    expect(invertida.centro[2]).toBeCloseTo(718, 9);
    expect(invertida.sentido).toBe("descendo");
    expect(invertida.raio).toBeCloseTo(0.05, 9);

    const invalida = geometriaPrumada3D(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, Number.NaN, Number.NaN);
    expect(
      [invalida.altura, invalida.raio, ...invalida.centro, ...invalida.base, ...invalida.topo].every(Number.isFinite),
    ).toBe(true);
  });

  it("geometriaConduto3D alinha por quaternion e nunca produz NaN", () => {
    const de: Vec3 = [500000, 7500000, 720];
    const para: Vec3 = [500030, 7500040, 719.8];
    const comprimento = Math.hypot(30, 40, -0.2);
    const geo = geometriaConduto3D(de, para, 25);
    expect(geo.comprimento).toBeCloseTo(comprimento, 9);
    expect(geo.raio).toBeCloseTo(25 / 2000, 9);
    expect(geo.meio[0]).toBeCloseTo(500015, 9);
    expect(geo.meio[1]).toBeCloseTo(7500020, 9);
    expect(geo.meio[2]).toBeCloseTo(719.9, 9);
    expect(geo.quaternion.every(Number.isFinite)).toBe(true);
    expect(Math.hypot(...geo.quaternion)).toBeCloseTo(1, 6);

    const [qx, qy, qz, qw] = geo.quaternion;
    const direcao = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(qx, qy, qz, qw));
    expect(direcao.x).toBeCloseTo(30 / comprimento, 6);
    expect(direcao.y).toBeCloseTo(40 / comprimento, 6);
    expect(direcao.z).toBeCloseTo(-0.2 / comprimento, 6);

    const nulo = geometriaConduto3D([500000, 7500000, 720], [500000, 7500000, 720], 100);
    expect(nulo.comprimento).toBe(0);
    expect(nulo.quaternion).toEqual([0, 0, 0, 1]);
    expect(nulo.meio).toEqual([500000, 7500000, 720]);
    expect(nulo.raio).toBeCloseTo(0.05, 9);
    expect(nulo.direcao).toEqual([0, 0, 0]);

    const invalido = geometriaConduto3D([Number.NaN, 0, 0], [Number.POSITIVE_INFINITY, 0, 0], Number.NaN);
    expect(invalido.comprimento).toBe(0);
    expect(invalido.quaternion.every(Number.isFinite)).toBe(true);
    expect([...invalido.meio, ...invalido.direcao, invalido.raio].every(Number.isFinite)).toBe(true);
  });
});

describe("primitivas 3D — quadro e cores", () => {
  it("geometriaQuadro3D e dimensões são finitas e normalizadas", () => {
    expect(dimensoesQuadro3D()).toEqual({ largura: 1.6, altura: 1.0, profundidade: 0.25 });
    expect(dimensoesQuadro3D(Number.NaN, -2, 0)).toEqual({ largura: 1.6, altura: 1.0, profundidade: 0.25 });

    const geo = geometriaQuadro3D([500000, 7500000, 700], 1.2, 0.9, 0.3);
    expect(geo.largura).toBe(1.2);
    expect(geo.altura).toBe(0.9);
    expect(geo.profundidade).toBe(0.3);
    expect(geo.posicao).toEqual([500000, 7500000, 700]);
    expect(geo.centro[0]).toBe(500000);
    expect(geo.centro[1]).toBe(7500000);
    expect(geo.centro[2]).toBeCloseTo(700.45, 9);

    const invalido = geometriaQuadro3D([Number.NaN, 0, Number.POSITIVE_INFINITY], Number.NaN, Number.NaN, Number.NaN);
    expect(invalido.posicao).toEqual([0, 0, 0]);
    expect(
      [invalido.largura, invalido.altura, invalido.profundidade, ...invalido.posicao, ...invalido.centro].every(
        Number.isFinite,
      ),
    ).toBe(true);
  });

  it("cores 3D por sistema são hexadecimais e distintas", () => {
    const cores = SISTEMAS.map((sistema) => corSistemaMep3D(sistema));
    for (const sistema of SISTEMAS) {
      expect(corSistemaMep3D(sistema)).toBe(CORES_SISTEMA_MEP_3D[sistema]);
      expect(CORES_SISTEMA_MEP_3D[sistema]).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(new Set(cores).size).toBe(SISTEMAS.length);
    expect(corSistemaMep3D("agua_fria")).toBe("#0ea5e9");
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

const prumada3: PrumadaMep3D = {
  id: "pr3",
  tipo: "prumada",
  sistema: "agua_fria",
  nome: "Prumada AF",
  etiqueta: "AF-1",
  x: 500000,
  y: 7500000,
  cotaBase: 700,
  cotaTopo: 703.5,
  dnMm: 32,
  sentido: "subindo",
};

const conduto3: CondutoMep3D = {
  id: "cd3",
  tipo: "conduto",
  sistema: "agua_quente",
  de: [500000, 7500000, 703.5],
  para: [500050, 7500010, 703],
  dnMm: 25,
  circuito: "TQ-1",
};

const quadro3: QuadroMep3D = {
  id: "qd3",
  tipo: "quadro",
  sistema: "eletrica",
  posicao: [500100, 7500050, 700],
  largura: 1.2,
  altura: 0.9,
  profundidade: 0.25,
  identificacao: "QG-01",
  tipoQuadro: "eletrico",
  circuitos: 12,
};

const ponto3: PontoMep3D = {
  id: "pt3",
  tipo: "ponto",
  sistema: "eletrica",
  posicao: [500200, 7500100, 703],
  tipoPonto: "luminaria",
  etiqueta: "L-01",
};

const entidades3D: EntidadeMep3D[] = [prumada3, conduto3, quadro3, ponto3];

describe("CenaMep3D — PBR e geometria real", () => {
  it("renderiza todos os tipos com PBR, geometria real e props finitas", () => {
    const cena = CenaMep3D({ entidades: entidades3D });
    const els = coletarElementos(cena);
    expect(els[0].type).toBe("group");
    expect(els[0].props.name).toBe("cena-mep-3d");
    expect(els.some((e) => e.type === "cylinderGeometry")).toBe(true);
    expect(els.some((e) => e.type === "boxGeometry")).toBe(true);
    expect(els.some((e) => e.type === "sphereGeometry")).toBe(true);
    expect(els.some((e) => e.type === "torusGeometry")).toBe(true);
    expect(els.some((e) => e.type === "coneGeometry")).toBe(true);

    const malhas = els.filter((e) => e.type === "mesh");
    expect(malhas.length).toBeGreaterThan(8);
    for (const malha of malhas) {
      expect(malha.props.castShadow).toBe(true);
      expect(malha.props.receiveShadow).toBe(true);
    }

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
    expect(alturas.some((altura) => Math.abs(altura - 3.5) < 1e-6)).toBe(true);
    const compConduto = Math.hypot(50, 10, -0.5);
    expect(alturas.some((altura) => Math.abs(altura - compConduto) < 1e-5)).toBe(true);

    const meshConduto = els.find((e) => e.type === "mesh" && Array.isArray(e.props.quaternion));
    expect(meshConduto).toBeDefined();
    const quat = meshConduto!.props.quaternion as number[];
    expect(quat).toHaveLength(4);
    expect(quat.every(Number.isFinite)).toBe(true);
    expect(Math.hypot(...quat)).toBeCloseTo(1, 6);

    const cores = materiais.map((e) => e.props.color);
    expect(cores).toContain(CORES_SISTEMA_MEP_3D.agua_fria);
    expect(cores).toContain(CORES_SISTEMA_MEP_3D.agua_quente);
    expect(cores).toContain(CORES_SISTEMA_MEP_3D.eletrica);
  });
});

describe("CenaMep3D — seleção e interação", () => {
  it("aplica realce de seleção/hover e emite onSelecionar", () => {
    const onSelecionar = vi.fn();
    const cena = CenaMep3D({
      entidades: entidades3D,
      selecionadoId: prumada3.id,
      hoverId: conduto3.id,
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
        (e.props.userData as { id?: string } | undefined)?.id === prumada3.id,
    );
    expect(grupos).toHaveLength(1);
    const onClick = grupos[0].props.onClick as (e: { stopPropagation: () => void; delta?: number }) => void;
    const parar = vi.fn();
    onClick({ stopPropagation: parar, delta: 0 });
    expect(parar).toHaveBeenCalledTimes(1);
    expect(onSelecionar).toHaveBeenCalledWith(prumada3.id);
    onClick({ stopPropagation: parar, delta: 12 });
    expect(onSelecionar).toHaveBeenCalledTimes(1);
  });
});

describe("CenaMep3D — pontos, quadros e sistemas", () => {
  it("renderiza todos os tipos de ponto e quadro com cores por sistema", () => {
    const pontos: PontoMep3D[] = [
      ["tomada", "eletrica"],
      ["luminaria", "eletrica"],
      ["ponto_hidraulico", "agua_fria"],
      ["hidrante", "incendio"],
      ["sprinkler", "incendio"],
    ].map(([tipoPonto, sistema], i) => ({
      id: `pt-${tipoPonto}`,
      tipo: "ponto" as const,
      sistema: sistema as SistemaMep,
      posicao: [500000 + i * 10, 7500000, 700] as Vec3,
      tipoPonto: tipoPonto as TipoPontoMep,
    }));

    const quadros: QuadroMep3D[] = ["eletrico", "barrilete", "central_glp"].map((tipoQuadro, i) => ({
      id: `qd-${tipoQuadro}`,
      tipo: "quadro" as const,
      sistema: (tipoQuadro === "eletrico" ? "eletrica" : tipoQuadro === "central_glp" ? "gas" : "agua_fria") as SistemaMep,
      posicao: [500100 + i * 10, 7500050, 700] as Vec3,
      tipoQuadro: tipoQuadro as TipoQuadroMep,
    }));

    const cena = CenaMep3D({ entidades: [...pontos, ...quadros] });
    const els = coletarElementos(cena);
    expect(els.some((e) => e.type === "torusGeometry")).toBe(true);

    const materiais = els.filter((e) => e.type === "meshStandardMaterial");
    expect(materiais.length).toBeGreaterThan(10);
    for (const material of materiais) {
      expect(Number.isFinite(material.props.roughness as number)).toBe(true);
      expect(Number.isFinite(material.props.metalness as number)).toBe(true);
    }
    for (const el of els) expect(propsNumericosFinitos(el.props)).toBe(true);

    const cores = materiais.map((e) => e.props.color);
    expect(cores).toContain(CORES_SISTEMA_MEP_3D.eletrica);
    expect(cores).toContain(CORES_SISTEMA_MEP_3D.agua_fria);
    expect(cores).toContain(CORES_SISTEMA_MEP_3D.gas);
    expect(cores).toContain(CORES_SISTEMA_MEP_3D.incendio);

    const alturas = els
      .filter((e) => e.type === "cylinderGeometry")
      .map((e) => (e.props.args as number[])[2]);
    expect(alturas.every((h) => Number.isFinite(h))).toBe(true);
  });
});

describe("CenaMep3D — sistemas e entradas inválidas", () => {
  it("colore condutos de todos os sistemas com a paleta 3D", () => {
    const entradas: EntidadeMep3D[] = SISTEMAS.map((sistema, i) => ({
      id: `cd-${sistema}`,
      tipo: "conduto" as const,
      sistema,
      de: [500000 + i * 10, 7500000, 700] as Vec3,
      para: [500005 + i * 10, 7500000, 700] as Vec3,
      dnMm: 25,
    }));
    const els = coletarElementos(CenaMep3D({ entidades: entradas }));
    const cores = els
      .filter((e) => e.type === "meshStandardMaterial")
      .map((e) => e.props.color);
    for (const sistema of SISTEMAS) {
      expect(cores).toContain(CORES_SISTEMA_MEP_3D[sistema]);
    }
  });

  it("entidades com coordenadas inválidas não produzem NaN", () => {
    const invalidas: EntidadeMep3D[] = [
      {
        id: "pr-nan",
        tipo: "prumada",
        sistema: "gas",
        x: Number.NaN,
        y: Number.POSITIVE_INFINITY,
        cotaBase: Number.NaN,
        cotaTopo: Number.NaN,
        dnMm: Number.NaN,
      },
      {
        id: "cd-nan",
        tipo: "conduto",
        sistema: "esgoto",
        de: [Number.NaN, 0, 0],
        para: [Number.POSITIVE_INFINITY, Number.NaN, 0],
        dnMm: Number.NaN,
      },
      {
        id: "qd-nan",
        tipo: "quadro",
        sistema: "eletrica",
        posicao: [Number.NaN, 0, Number.POSITIVE_INFINITY],
        largura: Number.NaN,
        altura: Number.NaN,
        profundidade: Number.NaN,
      },
      {
        id: "pt-nan",
        tipo: "ponto",
        sistema: "incendio",
        posicao: [Number.NaN, Number.NaN, Number.NaN],
        tipoPonto: "sprinkler",
      },
    ];
    const els = coletarElementos(CenaMep3D({ entidades: invalidas }));
    for (const el of els) expect(propsNumericosFinitos(el.props)).toBe(true);
  });
});




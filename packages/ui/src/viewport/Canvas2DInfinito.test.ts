import { describe, expect, it } from "vitest";
import {
  calcularGrade2D,
  calcularTrace2D,
  criarEstadoInteracao2D,
  encontrarSnap2D,
  mundoParaTela,
  reduzirInteracao2D,
  selecionarPorJanela2D,
  telaParaMundo,
  type ContextoInteracao2D,
  type EventoInteracao2D,
} from "./Canvas2DInfinito";
import { IndiceEspacial } from "./indiceEspacial";
import type { BBox2D, Ponto2D, Renderer2D, Vista2D } from "./renderers2d/tipos";

interface EntTeste {
  id: string;
  bbox: BBox2D;
  pontos: Array<{ ponto: Ponto2D; tipo: "no" | "meio" }>;
  segs?: Array<[Ponto2D, Ponto2D]>;
}

const rendererTeste: Renderer2D<EntTeste> = {
  id: (e) => e.id,
  bbox: (e) => e.bbox,
  pontosSnap: (e) => e.pontos,
  segmentos: (e) => e.segs ?? [],
  desenhar: () => {},
};

function caixa(cx: number, cy: number, meia: number): BBox2D {
  return { minX: cx - meia, minY: cy - meia, maxX: cx + meia, maxY: cy + meia };
}

function criarCtx(
  entidades: EntTeste[],
  overrides: Partial<ContextoInteracao2D<EntTeste>> = {},
): ContextoInteracao2D<EntTeste> {
  const indice = new IndiceEspacial<EntTeste>(16);
  indice.inserirLote(entidades.map((item) => ({ item, bbox: rendererTeste.bbox(item) })));
  return {
    renderer: rendererTeste,
    entidades,
    indice,
    tolerancia: 0.5,
    passoGrade: 1,
    rastreamento: true,
    incrementoPolar: 15,
    toleranciaAngular: 3,
    limiarArrasto: 1,
    referencia: null,
    ...overrides,
  };
}

function evento(tipo: "baixo" | "mover" | "cima", x: number, y: number, shift = false): EventoInteracao2D {
  return { tipo, ponto: { x, y }, shift };
}

function cancelar(motivo: "escape" | "pointercancel" | "blur"): EventoInteracao2D {
  return { tipo: "cancelar", motivo };
}


describe("grade adaptativa e conversao UTM (Review Focus #1)", () => {
  const base: Vista2D = { cx: 500000, cy: 7500000, escala: 1, largura: 800, altura: 600 };

  it("passo finito, linhas limitadas e sem NaN em zoom extremo", () => {
    for (const escala of [0.001, 1, 1000]) {
      const g = calcularGrade2D({ ...base, escala });
      expect(Number.isFinite(g.passo)).toBe(true);
      expect(g.passo).toBeGreaterThan(0);
      expect(g.linhasX.length).toBeGreaterThan(0);
      expect(g.linhasX.length).toBeLessThanOrEqual(400);
      expect(g.linhasY.length).toBeLessThanOrEqual(400);
      expect(g.linhasX.every(Number.isFinite)).toBe(true);
      expect(g.linhasY.every(Number.isFinite)).toBe(true);
      expect(Number.isFinite(g.passoForte)).toBe(true);
    }
    const apertado = calcularGrade2D(base, { maxLinhas: 25 });
    expect(apertado.linhasX.length).toBeLessThanOrEqual(25);
    expect(apertado.linhasY.length).toBeLessThanOrEqual(25);
    const invalida = calcularGrade2D({ cx: NaN, cy: Infinity, escala: 0, largura: 0, altura: 0 });
    expect(Number.isFinite(invalida.passo)).toBe(true);
    expect(invalida.passo).toBeGreaterThan(0);
    expect(invalida.linhasX.every(Number.isFinite)).toBe(true);
  });

  it("converte mundo e tela com erro menor que 1e-6 em UTM e zoom extremo", () => {
    for (const escala of [0.001, 1000]) {
      const vista: Vista2D = { ...base, escala };
      const pontos: Ponto2D[] = [
        { x: 500000, y: 7500000 },
        { x: 500000.123456, y: 7500000.654321 },
        { x: 500000.5, y: 7499999.5 },
      ];
      for (const p of pontos) {
        const tela = mundoParaTela(vista, p);
        const volta = telaParaMundo(vista, tela.x, tela.y);
        expect(Math.abs(volta.x - p.x)).toBeLessThan(1e-6);
        expect(Math.abs(volta.y - p.y)).toBeLessThan(1e-6);
      }
    }
  });
});


describe("snap (Review Focus #3)", () => {
  it("captura no e meio", () => {
    const entNo: EntTeste = { id: "n1", bbox: caixa(10.45, 10.45, 0.5), pontos: [{ ponto: { x: 10.45, y: 10.45 }, tipo: "no" }] };
    const rNo = encontrarSnap2D({ x: 10.2, y: 10.1 }, criarCtx([entNo]));
    expect(rNo?.tipo).toBe("no");
    expect(rNo?.ponto).toEqual({ x: 10.45, y: 10.45 });

    const entMeio: EntTeste = { id: "m1", bbox: caixa(5, 0, 1), pontos: [{ ponto: { x: 5, y: 0 }, tipo: "meio" }] };
    const rMeio = encontrarSnap2D({ x: 5.1, y: 0.2 }, criarCtx([entMeio]));
    expect(rMeio?.tipo).toBe("meio");
    expect(rMeio?.ponto).toEqual({ x: 5, y: 0 });
  });

  it("captura intersecao e perpendicular", () => {
    const d1: EntTeste = { id: "d1", bbox: caixa(0, 0, 6), pontos: [], segs: [[{ x: -5, y: -5 }, { x: 5, y: 5 }]] };
    const d2: EntTeste = { id: "d2", bbox: caixa(0, 0, 6), pontos: [], segs: [[{ x: -5, y: 5 }, { x: 5, y: -5 }]] };
    const rInt = encontrarSnap2D({ x: 0.2, y: 0.1 }, criarCtx([d1, d2]));
    expect(rInt?.tipo).toBe("intersecao");
    expect(rInt?.ponto.x).toBeCloseTo(0);
    expect(rInt?.ponto.y).toBeCloseTo(0);

    const seg: EntTeste = { id: "seg", bbox: caixa(5, 0, 6), pontos: [], segs: [[{ x: 0, y: 0 }, { x: 10, y: 0 }]] };
    const rPerp = encontrarSnap2D({ x: 3, y: 0.2 }, criarCtx([seg]));
    expect(rPerp?.tipo).toBe("perpendicular");
    expect(rPerp?.ponto.x).toBeCloseTo(3);
    expect(rPerp?.ponto.y).toBeCloseTo(0);
  });

  it("usa grade quando nao ha entidade proxima", () => {
    const r = encontrarSnap2D({ x: 3.2, y: 4.7 }, criarCtx([], { passoGrade: 1 }));
    expect(r?.tipo).toBe("grade");
    expect(r?.ponto.x).toBeCloseTo(3);
    expect(r?.ponto.y).toBeCloseTo(5);
  });
});


function executar(
  opcoes: { ferramenta: "selecionar" | "mover" | "colocar" | "ligar"; selecionados?: string[] },
  eventos: EventoInteracao2D[],
  ctx: ContextoInteracao2D<EntTeste>,
) {
  let estado = criarEstadoInteracao2D(opcoes);
  const intencoes: Array<ReturnType<typeof criarEstadoInteracao2D>["intencoes"][number]> = [];
  for (const ev of eventos) {
    estado = reduzirInteracao2D(estado, ev, ctx);
    intencoes.push(...estado.intencoes);
  }
  return { estado, intencoes };
}

describe("trace ortogonal e polar", () => {
  it("trava no eixo dominante e gera guias 0 e 90", () => {
    const r = calcularTrace2D({ x: 0, y: 0 }, { x: 10, y: 3 }, { ortogonal: true });
    expect(r.tipo).toBe("ortogonal");
    expect(r.ponto).toEqual({ x: 10, y: 0 });
    expect(r.anguloAtivo).toBe(0);
    const ortos = r.guias.filter((g) => g.tipo === "ortogonal").map((g) => g.angulo);
    expect(ortos).toEqual(expect.arrayContaining([0, 90]));
    expect(r.guias.some((g) => g.ativo)).toBe(true);
  });

  it("polar encaixa em 15/30/45 preservando o comprimento", () => {
    const r = calcularTrace2D({ x: 0, y: 0 }, { x: 10, y: 10 }, { polar: true, incrementoPolar: 15, toleranciaAngular: 3 });
    expect(r.tipo).toBe("polar");
    expect(r.anguloAtivo).toBe(45);
    expect(r.angulo).toBeCloseTo(45);
    expect(r.comprimento).toBeCloseTo(Math.hypot(10, 10));
    const polares = r.guias.filter((g) => g.tipo === "polar").map((g) => g.angulo);
    expect(polares).toEqual(expect.arrayContaining([15, 30, 45]));

  });

  it("nao polariza fora da tolerancia angular", () => {
    const r = calcularTrace2D({ x: 0, y: 0 }, { x: 10, y: 1.8 }, { polar: true, incrementoPolar: 15, toleranciaAngular: 3 });
    expect(r.tipo).toBe("livre");
  });
});

describe("selecao por janela", () => {
  const entidades: EntTeste[] = [
    { id: "a", bbox: caixa(0, 0, 0.5), pontos: [] },
    { id: "b", bbox: { minX: 1.5, minY: 0, maxX: 3, maxY: 1 }, pontos: [] },
  ];

  it("esquerda para direita seleciona contido; direita para esquerda cruza", () => {
    const ctx = criarCtx(entidades);
    const contido = selecionarPorJanela2D(ctx, { x: -1, y: -1 }, { x: 2, y: 2 });
    expect(contido.modo).toBe("contido");
    expect(contido.ids).toEqual(["a"]);
    const cruzando = selecionarPorJanela2D(ctx, { x: 2, y: 2 }, { x: -1, y: -1 });
    expect(cruzando.modo).toBe("cruzando");

    expect(cruzando.ids).toEqual(["a", "b"]);
  });
});

describe("maquina de estados 2D (Review Focus #3)", () => {
  const entidadeMover: EntTeste = { id: "e1", bbox: caixa(0, 0, 1), pontos: [{ ponto: { x: 0, y: 0 }, tipo: "no" }] };

  it("mover: emite onMove apenas no cima e zera no cancelamento", () => {
    const ctx = criarCtx([entidadeMover]);
    const parcial = executar({ ferramenta: "mover" }, [evento("baixo", 0, 0), evento("mover", 10, 0)], ctx);
    expect(parcial.intencoes.some((i) => i.tipo === "mover")).toBe(false);

    const completo = executar({ ferramenta: "mover" }, [evento("baixo", 0, 0), evento("mover", 10, 0), evento("cima", 10, 0)], ctx);
    const mover = completo.intencoes.find((i) => i.tipo === "mover");
    expect(mover).toBeDefined();
    if (mover?.tipo === "mover") {
      expect(mover.delta).toEqual({ x: 10, y: 0 });
    }
    expect(completo.estado.arrasto).toBeNull();

    for (const motivo of ["escape", "pointercancel", "blur"] as const) {
      const cancelado = executar({ ferramenta: "mover" }, [evento("baixo", 0, 0), evento("mover", 10, 0), cancelar(motivo)], ctx);
      expect(cancelado.intencoes).toEqual([]);
      expect(cancelado.estado.arrasto).toBeNull();
      expect(cancelado.estado.fase).toBe("ocioso");
    }
  });
  it("colocar: onPlace so no cima", () => {
    const ctx = criarCtx([], { referencia: null });
    const parcial = executar(
      { ferramenta: "colocar" },
      [evento("mover", 12.3, 4.7), evento("baixo", 12.3, 4.7), evento("mover", 12.4, 4.6)],
      ctx,
    );
    expect(parcial.intencoes.some((i) => i.tipo === "colocar")).toBe(false);
    expect(parcial.estado.colocacao?.ponto).toEqual({ x: 12, y: 5 });
    const completo = executar(
      { ferramenta: "colocar" },
      [evento("mover", 12.3, 4.7), evento("baixo", 12.3, 4.7), evento("cima", 12.3, 4.7)],
      ctx,
    );
    const place = completo.intencoes.find((i) => i.tipo === "colocar");
    expect(place?.tipo).toBe("colocar");
    if (place?.tipo === "colocar") {
      expect(place.ponto).toEqual({ x: 12, y: 5 });
    }
    expect(completo.estado.fase).toBe("ocioso");
  });
  it("colocar: cancelar nao emite intencao", () => {
    const ctx = criarCtx([], { referencia: null });
    for (const motivo of ["escape", "pointercancel", "blur"] as const) {
      const cancelado = executar(
        { ferramenta: "colocar" },
        [evento("mover", 12.3, 4.7), evento("baixo", 12.3, 4.7), evento("mover", 12.4, 4.6), cancelar(motivo)],
        ctx,
      );
      expect(cancelado.intencoes).toEqual([]);
      expect(cancelado.estado.colocacao).toBeNull();
      expect(cancelado.estado.pressao).toBeNull();
      expect(cancelado.estado.fase).toBe("ocioso");
    }
  });
  it("ligar: trace ortogonal e polar", () => {
    const ctx = criarCtx([], { referencia: null });
    const inicio = [evento("baixo", 0, 0), evento("cima", 0, 0)];
    const ortogonal = executar({ ferramenta: "ligar" }, [...inicio, evento("mover", 10, 3, true)], ctx);
    expect(ortogonal.estado.trace?.tipo).toBe("ortogonal");
    expect(ortogonal.estado.trace?.ponto).toEqual({ x: 10, y: 0 });
    expect(ortogonal.estado.cota?.comprimento).toBeCloseTo(10);
    expect(ortogonal.estado.cota?.angulo).toBeCloseTo(0);
    const polar = executar({ ferramenta: "ligar" }, [...inicio, evento("mover", 10, 10)], ctx);
    expect(polar.estado.trace?.tipo).toBe("polar");
    expect(polar.estado.trace?.anguloAtivo).toBe(45);
    expect(polar.estado.cota?.angulo).toBeCloseTo(45);
  });
});

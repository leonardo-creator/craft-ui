import { describe, expect, it } from "vitest";
import { IndiceEspacial } from "./indiceEspacial";
import type { BBox2D } from "./renderers2d/tipos";

interface Entidade {
  id: string;
  x: number;
  y: number;
}

function bboxDoPonto(x: number, y: number, r = 0.01): BBox2D {
  return { minX: x - r, minY: y - r, maxX: x + r, maxY: y + r };
}

describe("IndiceEspacial", () => {
  it("insere, consulta por bbox e limpa", () => {
    const idx = new IndiceEspacial<Entidade>(10);
    const a: Entidade = { id: "a", x: 0, y: 0 };
    const b: Entidade = { id: "b", x: 25, y: 25 };
    idx.inserir(a, bboxDoPonto(a.x, a.y));
    idx.inserir(b, bboxDoPonto(b.x, b.y));
    expect(idx.consultarBBox({ minX: -5, minY: -5, maxX: 5, maxY: 5 }).map((e) => e.id)).toEqual(["a"]);
    expect(idx.consultarBBox({ minX: -50, minY: -50, maxX: 50, maxY: 50 }).map((e) => e.id).sort()).toEqual(["a", "b"]);

    idx.limpar();
    expect(idx.consultarBBox({ minX: -50, minY: -50, maxX: 50, maxY: 50 })).toEqual([]);
  });

  it("inserirLote aceita bbox multi-celula sem duplicar itens", () => {
    const idx = new IndiceEspacial<Entidade>(10);
    idx.inserirLote([
      { item: { id: "longo", x: 25, y: 0 }, bbox: { minX: 0, minY: -1, maxX: 50, maxY: 1 } },
      { item: { id: "ponto", x: 25, y: 0 }, bbox: bboxDoPonto(25, 0) },
    ]);
    const encontrados = idx.consultarBBox({ minX: 10, minY: -20, maxX: 30, maxY: 20 });
    expect(encontrados.map((e) => e.id).sort()).toEqual(["longo", "ponto"]);
  });

  it("maisProximo escolhe o mais proximo dentro do raio e ignora fora dele", () => {
    const idx = new IndiceEspacial<Entidade>(10);
    idx.inserir({ id: "perto", x: 2, y: 0 }, bboxDoPonto(2, 0));
    idx.inserir({ id: "medio", x: 8, y: 0 }, bboxDoPonto(8, 0));
    const r1 = idx.maisProximo({ x: 0, y: 0 }, 5, (e) => ({ x: e.x, y: e.y }));
    expect(r1?.item.id).toBe("perto");
    expect(r1?.distancia).toBeCloseTo(2);
    expect(idx.maisProximo({ x: 0, y: 0 }, 1, (e) => ({ x: e.x, y: e.y }))).toBeNull();
    const r3 = idx.maisProximo({ x: 0, y: 0 }, 10, (e) => ({ x: e.x, y: e.y }));
    expect(r3?.item.id).toBe("perto");
  });

  it("mantem precisao em coordenadas UTM grandes", () => {
    const idx = new IndiceEspacial<Entidade>(64);
    const utm: Entidade = { id: "utm", x: 500000.5, y: 7500000.5 };
    idx.inserir(utm, { minX: 500000.25, minY: 7499999.75, maxX: 500000.75, maxY: 7500000.75 });
    const encontrados = idx.consultarBBox({ minX: 500000.3, minY: 7500000.3, maxX: 500000.6, maxY: 7500000.6 });
    expect(encontrados.map((e) => e.id)).toEqual(["utm"]);
    expect(idx.consultarBBox({ minX: 500001, minY: 7500001, maxX: 500002, maxY: 7500002 })).toEqual([]);
    const prox = idx.maisProximo({ x: 500000.4, y: 7500000.6 }, 0.5, (item) => ({ x: item.x, y: item.y }));
    expect(prox?.item.id).toBe("utm");
    expect(prox?.distancia ?? Infinity).toBeLessThan(0.2);
  });

  it("bbox gigante cai na lista linear e continua consultavel", () => {
    const idx = new IndiceEspacial<Entidade>(4);
    const grande: Entidade = { id: "grande", x: 500000, y: 7500000 };
    idx.inserir(grande, { minX: 0, minY: 0, maxX: 2000000, maxY: 10000000 });
    const ids = idx.consultarBBox({ minX: 499900, minY: 7499900, maxX: 500100, maxY: 7500100 }).map((e) => e.id);
    expect(ids).toEqual(["grande"]);
  });

  it("10.000 entidades: consultarBBox e maisProximo abaixo de 16 ms", () => {
    const idx = new IndiceEspacial<Entidade>(32);
    const entidades: Entidade[] = [];
    const total = 10000;
    for (let i = 0; i < total; i++) {
      const x = 500000 + (i % 100) * 5;
      const y = 7500000 + Math.floor(i / 100) * 5;
      entidades.push({ id: "e" + i, x, y });
    }
    idx.inserirLote(entidades.map((e) => ({ item: e, bbox: bboxDoPonto(e.x, e.y) })));

    const consulta: BBox2D = { minX: 500100, minY: 7500100, maxX: 500130, maxY: 7500130 };
    const t0 = performance.now();
    const resultado = idx.consultarBBox(consulta);
    const tempoBBox = performance.now() - t0;
    expect(resultado.length).toBeGreaterThan(0);
    expect(tempoBBox).toBeLessThan(16);

    const alvo = entidades[4242];
    const t1 = performance.now();
    const prox = idx.maisProximo({ x: alvo.x, y: alvo.y }, 1, (e) => ({ x: e.x, y: e.y }));
    const tempoProx = performance.now() - t1;
    expect(prox?.item.id).toBe(alvo.id);
    expect(tempoProx).toBeLessThan(16);
  });
});

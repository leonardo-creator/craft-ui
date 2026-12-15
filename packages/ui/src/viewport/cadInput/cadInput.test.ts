import { describe, expect, it } from "vitest";
import { analisarEntradaDinamica, proximoModoEntrada } from "./dynamicInput";
import { resolverSnap3D } from "./snapping";
import type { BarraCadInput, NoCadInput, Ponto2D, Ponto3D } from "./types";

// Projeção axonométrica determinística (Z para cima, estilo isométrico 3D)
function projetarIso(p: Ponto3D): Ponto2D {
  const az = (35 * Math.PI) / 180;
  const el = (28 * Math.PI) / 180;
  const x1 = p.x * Math.cos(az) - p.y * Math.sin(az);
  const y1 = p.x * Math.sin(az) + p.y * Math.cos(az);
  const y2 = y1 * Math.sin(el) - p.z * Math.cos(el);
  return { x: 400 + x1 * 60, y: 300 + y2 * 60 };
}

function desprojetarXY(px: number, py: number, z = 0): Ponto3D {
  const az = (35 * Math.PI) / 180;
  const el = (28 * Math.PI) / 180;
  const x2 = (px - 400) / 60;
  const y2 = (py - 300) / 60;
  const a = (y2 + z * Math.cos(el)) / Math.sin(el);
  return {
    x: x2 * Math.cos(az) + a * Math.sin(az),
    y: -x2 * Math.sin(az) + a * Math.cos(az),
    z,
  };
}

describe("cadInput/snapping — OSNAP e Inferência 3D", () => {
  const nos: NoCadInput[] = [
    { id: 1, x: 0, y: 0, z: 0 },
    { id: 2, x: 6, y: 0, z: 0 },
    { id: 3, x: 0, y: 4, z: 0 },
    { id: 4, x: 6, y: 4, z: 0 },
  ];
  const barras: BarraCadInput[] = [
    { id: 1, no_i: 1, no_j: 2 },
    { id: 2, no_i: 1, no_j: 4 },
    { id: 3, no_i: 2, no_j: 3 },
  ];

  it("prioriza Endpoint sobre nó existente", () => {
    const p2 = projetarIso(nos[1]);
    const res = resolverSnap3D({
      cursorTela: { x: p2.x + 3, y: p2.y - 2 },
      projetar: projetarIso,
      desprojetarPlano: (x, y) => desprojetarXY(x, y, 0),
      nos,
      barras,
    });
    expect(res.tipo).toBe("endpoint");
    expect(res.noId).toBe(2);
    expect(res.ponto).toEqual({ x: 6, y: 0, z: 0 });
  });

  it("detecta Midpoint no ponto médio de barra", () => {
    const mid = projetarIso({ x: 3, y: 0, z: 0 });
    const res = resolverSnap3D({
      cursorTela: { x: mid.x + 2, y: mid.y + 1 },
      projetar: projetarIso,
      desprojetarPlano: (x, y) => desprojetarXY(x, y, 0),
      nos,
      barras: [{ id: 1, no_i: 1, no_j: 2 }],
    });
    expect(res.tipo).toBe("midpoint");
    expect(res.barraId).toBe(1);
    expect(res.barraT).toBe(0.5);
    expect(res.ponto).toEqual({ x: 3, y: 0, z: 0 });
  });

  it("detecta Intersection no cruzamento de diagonais", () => {
    const inter = projetarIso({ x: 3, y: 2, z: 0 });
    const res = resolverSnap3D({
      cursorTela: { x: inter.x + 1, y: inter.y },
      projetar: projetarIso,
      desprojetarPlano: (x, y) => desprojetarXY(x, y, 0),
      nos,
      barras: [
        { id: 2, no_i: 1, no_j: 4 },
        { id: 3, no_i: 2, no_j: 3 },
      ],
      config: { midpoint: false },
    });
    expect(res.tipo).toBe("intersection");
    expect(res.ponto.x).toBeCloseTo(3, 3);
    expect(res.ponto.y).toBeCloseTo(2, 3);
  });

  it("detecta Perpendicular a partir da origem sobre barra", () => {
    const origem = { x: 2, y: 3, z: 0 };
    const pe = projetarIso({ x: 2, y: 0, z: 0 });
    const res = resolverSnap3D({
      cursorTela: { x: pe.x + 1, y: pe.y },
      projetar: projetarIso,
      desprojetarPlano: (x, y) => desprojetarXY(x, y, 0),
      nos,
      barras: [{ id: 1, no_i: 1, no_j: 2 }],
      origem,
      config: { midpoint: false },
    });
    expect(res.tipo).toBe("perpendicular");
    expect(res.ponto).toEqual({ x: 2, y: 0, z: 0 });
  });

  it("infere eixo vertical +Z direto na vista 3D sem trocar workplane", () => {
    const origem = { x: 0, y: 0, z: 0 };
    const topo = projetarIso({ x: 0, y: 0, z: 4 });
    const res = resolverSnap3D({
      cursorTela: { x: topo.x + 2, y: topo.y },
      projetar: projetarIso,
      desprojetarPlano: (x, y) => desprojetarXY(x, y, 0),
      nos: [{ id: 1, x: 0, y: 0, z: 0 }],
      barras: [],
      origem,
      vista3D: true,
      config: { passoGrade: 0.5 },
    });
    expect(res.eixoInferido).toBe("z");
    expect(res.ponto.x).toBe(0);
    expect(res.ponto.y).toBe(0);
    expect(res.ponto.z).toBeCloseTo(4, 2);
  });

  it("respeita trava explícita de eixo Z e alinha magneticamente com nó existente", () => {
    const origem = { x: 6, y: 0, z: 0 };
    const noTopoOutro = { id: 10, x: 0, y: 0, z: 3.5 };
    const alvoZ = projetarIso({ x: 6, y: 0, z: 3.5 });
    const res = resolverSnap3D({
      cursorTela: { x: alvoZ.x + 4, y: alvoZ.y },
      projetar: projetarIso,
      desprojetarPlano: (x, y) => desprojetarXY(x, y, 0),
      nos: [{ id: 2, x: 6, y: 0, z: 0 }, noTopoOutro],
      barras: [],
      origem,
      eixoTravado: "z",
      config: { passoGrade: 1.0 },
    });
    expect(res.eixoInferido).toBe("z");
    expect(res.ponto).toEqual({ x: 6, y: 0, z: 3.5 });
    expect(res.guiasAlinhamento.some((g) => g.noId === 10)).toBe(true);
  });
});

describe("cadInput/dynamicInput — Parsing pt-BR e coordenadas", () => {
  it("interpreta comprimento decimal pt-BR (6,5) no eixo travado Z", () => {
    const r = analisarEntradaDinamica("6,5", {
      origem: { x: 0, y: 0, z: 0 },
      eixoTravado: "z",
      direcao: { x: 0, y: 0, z: 1 },
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.ponto).toEqual({ x: 0, y: 0, z: 6.5 });
  });

  it("interpreta coordenada relativa @3,0,4 e @3,5;0;4,2", () => {
    const r1 = analisarEntradaDinamica("@3,0,4", { origem: { x: 1, y: 2, z: 0 } });
    expect(r1.ok).toBe(true);
    if (r1.ok) expect(r1.ponto).toEqual({ x: 4, y: 2, z: 4 });

    const r2 = analisarEntradaDinamica("@3,5;0;4,2", { origem: { x: 1, y: 0, z: 0 } });
    expect(r2.ok).toBe(true);
    if (r2.ok) expect(r2.ponto).toEqual({ x: 4.5, y: 0, z: 4.2 });
  });

  it("interpreta coordenada absoluta 0;6;3", () => {
    const r = analisarEntradaDinamica("0;6;3", { origem: { x: 1, y: 1, z: 1 } });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.ponto).toEqual({ x: 0, y: 6, z: 3 });
  });

  it("suporta alternância Tab para delta individual (dz)", () => {
    expect(proximoModoEntrada("comprimento")).toBe("dx");
    expect(proximoModoEntrada("dx")).toBe("dy");
    expect(proximoModoEntrada("dy")).toBe("dz");
    expect(proximoModoEntrada("dz")).toBe("comprimento");

    const r = analisarEntradaDinamica("3,2", {
      origem: { x: 2, y: 1, z: 0 },
      modoCampo: "dz",
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.ponto).toEqual({ x: 2, y: 1, z: 3.2 });
  });
});

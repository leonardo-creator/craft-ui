import { describe, expect, it } from "vitest";
import {
  calcularSnap3D,
  estadoInicialEdicao3D,
  projetarNoPlanoTrabalho,
  reduzirEdicao3D,
} from "./GizmoEdicao3D";

describe("projetarNoPlanoTrabalho", () => {
  it("projeta no plano XY (z = cota)", () => {
    expect(projetarNoPlanoTrabalho([2, 5, 10], [0, 0, -1], "XY", 4)).toEqual([2, 5, 4]);
  });
  it("projeta no plano XZ (y = cota)", () => {
    expect(projetarNoPlanoTrabalho([1, 10, 3], [0, -2, 0], "XZ", 2)).toEqual([1, 2, 3]);
  });
  it("projeta no plano YZ (x = cota)", () => {
    expect(projetarNoPlanoTrabalho([10, 2, 3], [-1, 0, 0], "YZ", 1)).toEqual([1, 2, 3]);
  });
  it("raio paralelo retorna null sem NaN", () => {
    expect(projetarNoPlanoTrabalho([0, 0, 1], [1, 0, 0], "XY", 2)).toBeNull();
    expect(projetarNoPlanoTrabalho([0, 0, 1], [1, 0, 2], "XZ", 2)).toBeNull();
    expect(projetarNoPlanoTrabalho([0, 0, 1], [0, 1, 0], "YZ", 2)).toBeNull();
  });
  it("raio que não alcança o plano retorna null", () => {
    expect(projetarNoPlanoTrabalho([0, 0, 10], [0, 0, 1], "XY", 0)).toBeNull();
  });
});

describe("calcularSnap3D", () => {
  const nos: [number, number, number][] = [[10, 0, 0]];

  it("gruda em nó dentro da tolerância", () => {
    expect(calcularSnap3D([10.12, 0.1, 0], { nos, passo: 1, tolerancia: 0.3 })).toEqual({
      ponto: [10, 0, 0],
      tipo: "no",
    });
  });

  it("snap de grade arredonda os três eixos", () => {
    expect(calcularSnap3D([1.2, 2.7, 3.3], { nos: [], passo: 1, tolerancia: 0.2 })).toEqual({
      ponto: [1, 3, 3],
      tipo: "grade",
    });
  });

  it("trava de eixo X, Y e Z arredonda só o eixo travado", () => {
    const op = { nos, passo: 1, tolerancia: 0.3 };
    expect(calcularSnap3D([1.23, 2.47, 3.41], { ...op, travaEixo: 0 })).toEqual({
      ponto: [1, 2.47, 3.41],
      tipo: "eixo",
    });
    expect(calcularSnap3D([1.23, 2.47, 3.41], { ...op, travaEixo: 1 })).toEqual({
      ponto: [1.23, 2, 3.41],
      tipo: "eixo",
    });
    expect(calcularSnap3D([1.23, 2.47, 3.41], { ...op, travaEixo: 2 })).toEqual({
      ponto: [1.23, 2.47, 3],
      tipo: "eixo",
    });
  });

  it("sem passo válido retorna ponto livre", () => {
    expect(calcularSnap3D([1.2, 2.7, 3.3], { nos: [], passo: 0, tolerancia: 0.2 })).toEqual({
      ponto: [1.2, 2.7, 3.3],
      tipo: "livre",
    });
  });
});

const editar = () => estadoInicialEdicao3D("editar", "XZ");

describe("reduzirEdicao3D", () => {
  it("alterna para editar mantendo órbita livre quando não há arraste", () => {
    const r = reduzirEdicao3D(estadoInicialEdicao3D(), { tipo: "mudarModo", modo: "editar" });
    expect(r.estado.modo).toBe("editar");
    expect(r.estado.orbitHabilitado).toBe(true);
    expect(r.intencoes).toEqual([]);
  });

  it("suspende órbita durante arraste do gizmo e restaura ao soltar", () => {
    const r1 = reduzirEdicao3D(editar(), { tipo: "iniciarGizmo", alvoId: "bomba-1", inicio: [1, 0, 2] });
    expect(r1.estado.orbitHabilitado).toBe(false);
    expect(r1.estado.gizmoAtivo).toBe("transladar");
    expect(r1.intencoes).toEqual([]);

    const r2 = reduzirEdicao3D(r1.estado, { tipo: "mover", ponto: [3, 0, 2] });
    expect(r2.estado.orbitHabilitado).toBe(false);
    expect(r2.estado.preview).toEqual([3, 0, 2]);
    expect(r2.intencoes).toEqual([]);

    const r3 = reduzirEdicao3D(r2.estado, { tipo: "soltar" });
    expect(r3.estado.orbitHabilitado).toBe(true);
    expect(r3.estado.gizmoAtivo).toBeNull();
    expect(r3.estado.arraste).toBeNull();
    expect(r3.estado.preview).toBeNull();
    expect(r3.intencoes).toEqual([{ tipo: "mover", alvoId: "bomba-1", ponto: [3, 0, 2], gizmo: "transladar" }]);
  });

  it("gizmo de rotação também suspende órbita", () => {
    const r0 = reduzirEdicao3D(editar(), { tipo: "escolherGizmo", gizmo: "rotacionar" });
    const r1 = reduzirEdicao3D(r0.estado, { tipo: "iniciarGizmo", inicio: [0, 0, 0] });
    expect(r1.estado.gizmoAtivo).toBe("rotacionar");
    expect(r1.estado.orbitHabilitado).toBe(false);
  });

  it("suspende órbita durante colocação e restaura ao soltar ou cancelar", () => {
    const r1 = reduzirEdicao3D(editar(), { tipo: "iniciarColocacao", ponto: [4, 0, 1] });
    expect(r1.estado.orbitHabilitado).toBe(false);
    expect(r1.estado.arraste?.tipo).toBe("colocacao");
    const r2 = reduzirEdicao3D(r1.estado, { tipo: "soltar" });
    expect(r2.estado.orbitHabilitado).toBe(true);
    expect(r2.intencoes).toEqual([{ tipo: "colocar", ponto: [4, 0, 1] }]);
    const r3 = reduzirEdicao3D(r1.estado, { tipo: "cancelar" });
    expect(r3.estado.orbitHabilitado).toBe(true);
    expect(r3.intencoes).toEqual([]);
  });

  it("Esc (cancelar) descarta estado transitório sem emitir intenção", () => {
    const r1 = reduzirEdicao3D(editar(), { tipo: "iniciarGizmo", inicio: [0, 0, 0], ponto: [0, 0, 0] });
    const r2 = reduzirEdicao3D(r1.estado, { tipo: "mover", ponto: [5, 0, 0] });
    const r3 = reduzirEdicao3D(r2.estado, { tipo: "cancelar" });
    expect(r3.estado.arraste).toBeNull();
    expect(r3.estado.preview).toBeNull();
    expect(r3.estado.gizmoAtivo).toBeNull();
    expect(r3.estado.orbitHabilitado).toBe(true);
    expect(r3.intencoes).toEqual([]);
    expect(reduzirEdicao3D(r3.estado, { tipo: "soltar" }).intencoes).toEqual([]);
  });

  it("pointercancel limpa conexão/preview sem emitir intenção", () => {
    const r1 = reduzirEdicao3D(editar(), { tipo: "iniciarConexao", origem: [0, 0, 0] });
    expect(r1.estado.orbitHabilitado).toBe(false);
    const r2 = reduzirEdicao3D(r1.estado, { tipo: "mover", ponto: [2, 0, 0] });
    const r3 = reduzirEdicao3D(r2.estado, { tipo: "pointercancel" });
    expect(r3.estado.arraste).toBeNull();
    expect(r3.estado.preview).toBeNull();
    expect(r3.estado.orbitHabilitado).toBe(true);
    expect(r3.intencoes).toEqual([]);
  });

  it("soltar conexão emite intenção com origem e destino", () => {
    const r1 = reduzirEdicao3D(editar(), { tipo: "iniciarConexao", origem: [0, 0, 0] });
    const r2 = reduzirEdicao3D(r1.estado, { tipo: "mover", ponto: [2, 3, 0] });
    const r3 = reduzirEdicao3D(r2.estado, { tipo: "soltar" });
    expect(r3.estado.orbitHabilitado).toBe(true);
    expect(r3.intencoes).toEqual([{ tipo: "conectar", origem: [0, 0, 0], destino: [2, 3, 0] }]);
  });

  it("modo visualizar ignora início de edição e não desliga órbita", () => {
    const r = reduzirEdicao3D(estadoInicialEdicao3D(), { tipo: "iniciarGizmo", inicio: [0, 0, 0] });
    expect(r.estado.arraste).toBeNull();
    expect(r.estado.orbitHabilitado).toBe(true);
    expect(r.intencoes).toEqual([]);
  });
});

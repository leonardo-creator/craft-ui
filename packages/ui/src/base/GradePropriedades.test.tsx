// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ERRO_PONTO, GradePropriedades, normalizarPonto, type CampoProp } from "./GradePropriedades";

const campos: CampoProp[] = [
  { nome: "nome", rotulo: "Nome", tipo: "texto" },
  { nome: "material", rotulo: "Material", tipo: "enum", opcoes: [{ valor: "CA-50", rotulo: "CA-50" }, { valor: "CA-60", rotulo: "CA-60" }] },
  { nome: "p1", rotulo: "Ponto inicial", tipo: "ponto" },
  { nome: "p2", rotulo: "Ponto final", tipo: "ponto" },
  { nome: "carga", rotulo: "Carga", tipo: "numero", unidade: "kN" },
];

const valores = { nome: "Viga 7", material: "CA-50", p1: "0;0", p2: "600;0", carga: "10" };

afterEach(cleanup);

describe("normalizarPonto", () => {
  it("aceita vírgula ou ponto decimal e normaliza com ponto", () => {
    expect(normalizarPonto("12,5;0")).toBe("12.5;0");
    expect(normalizarPonto("-1;2.75")).toBe("-1;2.75");
    expect(normalizarPonto(" 3 ; 4,25 ")).toBe("3;4.25");
  });
  it("rejeita o que não é x;y", () => {
    expect(normalizarPonto("12,5")).toBeNull();
    expect(normalizarPonto("1;2;3")).toBeNull();
    expect(normalizarPonto("a;2")).toBeNull();
    expect(normalizarPonto("")).toBeNull();
  });
});

describe("GradePropriedades", () => {
  it("grava texto no Enter", () => {
    const onGravar = vi.fn();
    render(<GradePropriedades campos={campos} valores={valores} onGravar={onGravar} />);
    const nome = screen.getByLabelText("Nome") as HTMLInputElement;
    fireEvent.change(nome, { target: { value: "Viga V101" } });
    fireEvent.keyDown(nome, { key: "Enter" });
    expect(onGravar).toHaveBeenCalledWith("nome", "Viga V101");
    expect(nome.value).toBe("Viga V101");
  });

  it("grava enum na escolha", () => {
    const onGravar = vi.fn();
    render(<GradePropriedades campos={campos} valores={valores} onGravar={onGravar} />);
    fireEvent.change(screen.getByLabelText("Material"), { target: { value: "CA-60" } });
    expect(onGravar).toHaveBeenCalledWith("material", "CA-60");
  });

  it("normaliza ponto com vírgula decimal", () => {
    const onGravar = vi.fn();
    render(<GradePropriedades campos={campos} valores={valores} onGravar={onGravar} />);
    const p1 = screen.getByLabelText("Ponto inicial") as HTMLInputElement;
    fireEvent.change(p1, { target: { value: "12,5;0" } });
    fireEvent.keyDown(p1, { key: "Enter" });
    expect(onGravar).toHaveBeenCalledWith("p1", "12.5;0");
    expect(p1.value).toBe("12.5;0");
  });

  it("ponto inválido: erro nomeado no campo certo, não grava, mantém foco", () => {
    const onGravar = vi.fn();
    render(<GradePropriedades campos={campos} valores={valores} onGravar={onGravar} />);
    const p1 = screen.getByLabelText("Ponto inicial");
    const p2 = screen.getByLabelText("Ponto final") as HTMLInputElement;
    p2.focus();
    fireEvent.change(p2, { target: { value: "12,5" } }); // falta o ;y
    fireEvent.keyDown(p2, { key: "Enter" });
    expect(onGravar).not.toHaveBeenCalled();
    const alerta = screen.getByRole("alert");
    expect(alerta.textContent).toBe(ERRO_PONTO);
    expect(alerta.textContent).toBe("Ponto inválido — use x;y (ex.: 12,5;0)");
    expect(p2.getAttribute("aria-invalid")).toBe("true");
    expect(p2.getAttribute("aria-describedby")).toBe(alerta.id); // erro ligado AO campo errado
    expect(p1.getAttribute("aria-invalid")).toBeNull(); // os outros campos seguem limpos
    expect(document.activeElement).toBe(p2); // mantém o foco para corrigir
    expect(p2.value).toBe("12,5"); // e o texto fica
  });

  it("Enter grava / Esc cancela", () => {
    const onGravar = vi.fn();
    render(<GradePropriedades campos={campos} valores={valores} onGravar={onGravar} />);
    const nome = screen.getByLabelText("Nome") as HTMLInputElement;
    fireEvent.change(nome, { target: { value: "rascunho" } });
    fireEvent.keyDown(nome, { key: "Escape" });
    expect(onGravar).not.toHaveBeenCalled();
    expect(nome.value).toBe("Viga 7");
    fireEvent.change(nome, { target: { value: "Viga 8" } });
    fireEvent.keyDown(nome, { key: "Enter" });
    expect(onGravar).toHaveBeenCalledWith("nome", "Viga 8");
  });

  it("valida numero com o parser de engenharia", () => {
    const onGravar = vi.fn();
    render(<GradePropriedades campos={campos} valores={valores} onGravar={onGravar} />);
    const carga = screen.getByLabelText("Carga") as HTMLInputElement;
    fireEvent.change(carga, { target: { value: "abc" } });
    fireEvent.keyDown(carga, { key: "Enter" });
    expect(onGravar).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.change(carga, { target: { value: "2,5" } });
    fireEvent.keyDown(carga, { key: "Enter" });
    expect(onGravar).toHaveBeenCalledWith("carga", "2,5");
  });

  it("exibe erro externo nomeado por campo (só o campo com erro)", () => {
    render(<GradePropriedades campos={campos} valores={valores} onGravar={vi.fn()} erros={{ carga: "Fora do limite" }} />);
    expect(screen.getByRole("alert").textContent).toBe("Fora do limite");
    const carga = screen.getByLabelText("Carga");
    expect(carga.getAttribute("aria-invalid")).toBe("true");
    expect(carga.parentElement?.className).toContain("border-erro");
    expect(screen.getByLabelText("Nome").parentElement?.className).not.toContain("border-erro");
  });

  it("editavel=false exibe só leitura", () => {
    render(<GradePropriedades campos={campos} valores={valores} onGravar={vi.fn()} editavel={false} />);
    expect(screen.queryByLabelText("Nome")).toBeNull();
    expect(screen.getByText("Viga 7")).toBeTruthy();
    expect(screen.getByText("CA-50")).toBeTruthy(); // enum mostra o rótulo da opção
  });
});

// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QuadroKanban } from "./QuadroKanban";

afterEach(cleanup);

const colunas = [
  { id: "afazer", titulo: "A fazer" },
  { id: "andamento", titulo: "Em andamento" },
  { id: "pronto", titulo: "Pronto" },
];
const cartoes = [
  { id: "c1", coluna: "afazer", titulo: "Viga V1", tags: ["estrutura"] },
  { id: "c2", coluna: "andamento", titulo: "Pilar P2" },
];

describe("QuadroKanban", () => {
  it("agrupa cartões por coluna com contagem e tags", () => {
    render(<QuadroKanban colunas={colunas} cartoes={cartoes} />);
    const afazer = screen.getByLabelText("A fazer");
    expect(within(afazer).getByText("Viga V1")).toBeTruthy();
    expect(within(afazer).getByText("estrutura")).toBeTruthy();
    expect(within(screen.getByLabelText("Em andamento")).getByText("Pilar P2")).toBeTruthy();
    expect(within(screen.getByLabelText("Pronto")).queryByText("Viga V1")).toBeNull();
  });

  it("mover via menu chama onMover com o destino certo e fecha o menu", () => {
    const onMover = vi.fn();
    render(<QuadroKanban colunas={colunas} cartoes={cartoes} onMover={onMover} />);
    fireEvent.click(screen.getByRole("button", { name: "Mover Viga V1" }));
    const menu = screen.getByRole("menu");
    // não oferece a coluna atual como destino
    expect(within(menu).queryByRole("menuitem", { name: "A fazer" })).toBeNull();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Em andamento" }));
    expect(onMover).toHaveBeenCalledWith("c1", "andamento");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("Esc fecha o menu sem mover", () => {
    const onMover = vi.fn();
    render(<QuadroKanban colunas={colunas} cartoes={cartoes} onMover={onMover} />);
    fireEvent.click(screen.getByRole("button", { name: "Mover Viga V1" }));
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(onMover).not.toHaveBeenCalled();
  });

  it("drag HTML5: drop em outra coluna chama onMover", () => {
    const onMover = vi.fn();
    render(<QuadroKanban colunas={colunas} cartoes={cartoes} onMover={onMover} />);
    const cartao = screen.getByText("Viga V1").closest("li") as HTMLElement;
    fireEvent.dragStart(cartao, { dataTransfer: { setData: vi.fn() } });
    fireEvent.drop(screen.getByLabelText("Pronto"), { dataTransfer: { getData: () => "c1" } });
    expect(onMover).toHaveBeenCalledWith("c1", "pronto");
  });

  it("sem onMover o quadro renderiza (somente leitura)", () => {
    render(<QuadroKanban colunas={colunas} cartoes={cartoes} />);
    expect(screen.getByText("Viga V1")).toBeTruthy();
  });
});

// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DockResultados, type ResultadoPainel } from "./DockResultados";

const resultados: ResultadoPainel[] = [
  { id: "des", titulo: "Deslocamentos", conteudo: <p>máx 12 mm</p> },
  { id: "esf", titulo: "Esforços", conteudo: <p>Md = 42 kNm</p> },
];

afterEach(cleanup);

describe("DockResultados", () => {
  it("dois resultados = duas abas e UM painel (o da ativa)", () => {
    render(<DockResultados resultados={resultados} />);
    const abas = screen.getAllByRole("tab");
    expect(abas).toHaveLength(2);
    expect(abas[0].textContent).toBe("Deslocamentos");
    expect(abas[0].getAttribute("aria-selected")).toBe("true");
    expect(abas[1].getAttribute("aria-selected")).toBe("false");
    expect(screen.queryAllByRole("tabpanel")).toHaveLength(1);
    expect(screen.getByRole("tabpanel").textContent).toContain("máx 12 mm");
    expect(screen.queryByText("Md = 42 kNm")).toBeNull(); // o painel inativo nem existe no DOM
    fireEvent.click(abas[1]);
    expect(screen.getByRole("tabpanel").textContent).toContain("Md = 42 kNm");
  });

  it("fechar a aba ativa ativa a vizinha", () => {
    const onFechar = vi.fn();
    const onAtivar = vi.fn();
    render(<DockResultados resultados={resultados} onFechar={onFechar} onAtivar={onAtivar} />);
    fireEvent.click(screen.getByRole("button", { name: "Fechar Deslocamentos" }));
    expect(onFechar).toHaveBeenCalledWith("des");
    expect(onAtivar).toHaveBeenCalledWith("esf");
    expect(screen.getByRole("tabpanel").textContent).toContain("Md = 42 kNm");
  });

  it("Alt+2 ativa a segunda aba", () => {
    render(<DockResultados resultados={resultados} />);
    fireEvent.keyDown(screen.getAllByRole("tab")[0], { key: "2", altKey: true });
    expect(screen.getAllByRole("tab")[1].getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toContain("Md = 42 kNm");
  });

  it("Esc nas abas não fecha o painel — só tira o foco", () => {
    const onFechar = vi.fn();
    render(<DockResultados resultados={resultados} onFechar={onFechar} />);
    const aba = screen.getAllByRole("tab")[0];
    aba.focus();
    expect(document.activeElement).toBe(aba);
    fireEvent.keyDown(aba, { key: "Escape" });
    expect(document.activeElement).not.toBe(aba);
    expect(screen.getByRole("tabpanel")).toBeTruthy();
    expect(onFechar).not.toHaveBeenCalled();
  });

  it("aria: tablist/tab/tabpanel ligados por id", () => {
    render(<DockResultados resultados={resultados} />);
    expect(screen.getByRole("tablist")).toBeTruthy();
    const aba = screen.getAllByRole("tab")[0];
    const painel = screen.getByRole("tabpanel");
    expect(aba.getAttribute("aria-controls")).toBe(painel.id);
    expect(painel.getAttribute("aria-labelledby")).toBe(aba.id);
  });

  it("altura redimensiona pelo arrasto da alça (120–600)", () => {
    const onAltura = vi.fn();
    const { container } = render(<DockResultados resultados={resultados} onAltura={onAltura} altura={240} />);
    const painel = container.querySelector("section");
    expect(painel?.style.height).toBe("240px");
    const alca = screen.getByRole("separator");
    fireEvent.mouseDown(alca, { clientY: 400 });
    fireEvent.mouseMove(window, { clientY: 300 }); // arrastou 100 px para cima
    expect(onAltura).toHaveBeenLastCalledWith(340);
    fireEvent.mouseMove(window, { clientY: -400 }); // teto: 240+800 → 600
    expect(onAltura).toHaveBeenLastCalledWith(600);
    fireEvent.mouseMove(window, { clientY: 5000 }); // piso: 240-4600 → 120
    expect(onAltura).toHaveBeenLastCalledWith(120);
    fireEvent.mouseUp(window);
    expect(painel?.style.height).toBe("120px");
  });

  it("sem resultados o painel some", () => {
    const { container } = render(<DockResultados resultados={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("colapsado vira barra mínima e expande", () => {
    const onColapsar = vi.fn();
    render(<DockResultados resultados={resultados} colapsado onColapsar={onColapsar} />);
    expect(screen.queryByRole("tabpanel")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Expandir painel de resultados" }));
    expect(onColapsar).toHaveBeenCalledWith(false);
    expect(screen.getByRole("tabpanel")).toBeTruthy();
  });

  it("resultado desatualizado ganha ponto âmbar na aba", () => {
    render(<DockResultados resultados={[{ ...resultados[0], desatualizado: true }, resultados[1]]} />);
    expect(screen.getByTitle("Resultado desatualizado")).toBeTruthy();
  });
});

// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TabelaDados, type ColunaTabela } from "./TabelaDados";

afterEach(cleanup);

type Item = { id: number; nome: string; material: string; dk: number; data: string };

const DADOS: Item[] = [
  { id: 1, nome: "Pilar P1", material: "GRP_A", dk: 40, data: "2026-01-05" },
  { id: 2, nome: "Pilar P2", material: "GRP_A", dk: 40, data: "2026-01-06" },
  { id: 3, nome: "Viga V1", material: "GRP_B", dk: 12.5, data: "2026-01-07" },
  { id: 4, nome: "Viga V2", material: "GRP_B", dk: 12.5, data: "2026-01-08" },
];

const COLUNAS: ColunaTabela<Item>[] = [
  { id: "nome", titulo: "Nome", largura: 140 },
  { id: "material", titulo: "Material", largura: 120 },
  { id: "dk", titulo: "dk", unidade: "cm", largura: 90, tipo: "numero", casas: 1 },
  { id: "data", titulo: "Data", largura: 110, edicao: { tipo: "data" } },
];

describe("L05 — TabelaDados evoluída", () => {
  it("agruparPor cria cabeçalho de grupo e clique colapsa as linhas do grupo", () => {
    render(<TabelaDados linhas={DADOS} colunas={COLUNAS} agruparPor="material" />);
    expect(screen.getByText("GRP_A (2)")).toBeTruthy();
    expect(screen.getByText("Pilar P1")).toBeTruthy();
    fireEvent.click(screen.getByText("GRP_A (2)"));
    expect(screen.queryByText("Pilar P1")).toBeNull();
    expect(screen.getByText("Viga V1")).toBeTruthy(); // outro grupo intacto
    fireEvent.click(screen.getByText("GRP_A (2)")); // expande de volta
    expect(screen.getByText("Pilar P1")).toBeTruthy();
  });

  it("edição de data: duplo clique abre editor, Enter grava e Esc cancela", () => {
    const gravar = vi.fn();
    render(<TabelaDados linhas={DADOS} colunas={COLUNAS} aoEditarLinha={gravar} />);
    const celula = screen.getByText("2026-01-05");
    fireEvent.doubleClick(celula);
    const editor = screen.getByDisplayValue("2026-01-05") as HTMLInputElement;
    fireEvent.change(editor, { target: { value: "2026-02-01" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    expect(gravar).toHaveBeenCalledWith(DADOS[0], "data", "2026-02-01");
    // Esc cancela a segunda edição
    fireEvent.doubleClick(screen.getByText("2026-01-06"));
    const editor2 = screen.getByDisplayValue("2026-01-06");
    fireEvent.change(editor2, { target: { value: "2026-03-01" } });
    fireEvent.keyDown(editor2, { key: "Escape" });
    expect(gravar).toHaveBeenCalledTimes(1);
  });

  it("data inválida é recusada com mensagem nomeada (role=alert)", () => {
    const gravar = vi.fn();
    render(<TabelaDados linhas={DADOS} colunas={COLUNAS} aoEditarLinha={gravar} />);
    fireEvent.doubleClick(screen.getByText("2026-01-05"));
    const editor = screen.getByDisplayValue("2026-01-05");
    fireEvent.change(editor, { target: { value: "2026-02-30" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    expect(gravar).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toMatch(/data/i);
  });

  it("clique na linha chama aoSelecionar com a linha inteira", () => {
    const sel = vi.fn();
    render(<TabelaDados linhas={DADOS} colunas={COLUNAS} aoSelecionar={sel} />);
    fireEvent.click(screen.getByText("Viga V2"));
    expect(sel).toHaveBeenCalledWith(DADOS[3]);
  });

  it("CSV exporta com a unidade da tela no cabeçalho e célula formatada", () => {
    const csv = vi.fn();
    render(<TabelaDados linhas={DADOS} colunas={COLUNAS} aoExportarCSV={csv} />);
    fireEvent.click(screen.getByLabelText("Exportar CSV"));
    expect(csv).toHaveBeenCalledTimes(1);
    const texto = csv.mock.calls[0][0] as string;
    expect(texto.split("\r\n")[0]).toContain("dk [cm]");
    expect(texto.split("\r\n")[1]).toContain("Pilar P1");
  });

  it("acima de 500 linhas virtualiza (menos linhas no DOM que nos dados)", () => {
    const muitas: Item[] = Array.from({ length: 600 }, (_, i) => ({
      id: i + 1, nome: `Item ${i + 1}`, material: "GRP", dk: 1, data: "2026-01-01",
    }));
    render(<TabelaDados linhas={muitas} colunas={COLUNAS} altura={320} alturaLinha={32} />);
    const linhas = screen.getAllByRole("row");
    expect(linhas.length).toBeLessThan(600);
    expect(linhas.length).toBeGreaterThan(10);
  });
});

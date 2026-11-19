// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { GradeTarefas, type ColunaTarefa } from "./GradeTarefas";
import { Cronograma } from "../graficos/Cronograma";
import { Gantt } from "../graficos/Gantt";

afterEach(cleanup);

type Tarefa = { id: string; nome: string; duracao: number; nivel: number; resumo?: boolean };

const TAREFAS: Tarefa[] = [
  { id: "1", nome: "Fase 1", duracao: 8, nivel: 0, resumo: true },
  { id: "2", nome: "Escavação", duracao: 3, nivel: 1 },
  { id: "3", nome: "Blocos", duracao: 9, nivel: 1 },
  { id: "4", nome: "Fase 2", duracao: 12, nivel: 0, resumo: true },
  { id: "5", nome: "Pilares", duracao: 7, nivel: 1 },
];

const COLUNAS: ColunaTarefa<Tarefa>[] = [
  { nome: "nome", rotulo: "Nome", largura: 160 },
  { nome: "duracao", rotulo: "Duração", largura: 80, tipo: "numero", align: "right" },
  { nome: "cnpj", rotulo: "Fixo", largura: 70, tipo: "somenteLeitura" },
];

describe("L04 — GradeTarefas (defeitos da 04 por construção)", () => {
  it("TB-06: nº é o ID estável; recolher resumo NÃO renumera vizinhos", () => {
    render(<GradeTarefas linhas={TAREFAS} colunas={COLUNAS} />);
    expect(screen.getByText("5")).toBeTruthy(); // id estável visível
    fireEvent.click(screen.getAllByRole("button", { name: /recolher|expandir/ })[0]);
    expect(screen.queryByText("Escavação")).toBeNull(); // filhos ocultos
    expect(screen.getByText((_, el) => el?.tagName === "BUTTON" && (el.textContent ?? "").trim().endsWith("4"))).toBeTruthy(); // id 4 continua 4
    expect(screen.getByText("7")).toBeTruthy(); // Pilares continua id 5, duração 7
  });

  it("TB-01/02: emite onRolagem e espelha scrollTopExterno", () => {
    const rolar = vi.fn();
    const { container } = render(
      <GradeTarefas linhas={TAREFAS} colunas={COLUNAS} onRolagem={rolar} scrollTopExterno={0} />,
    );
    const corpo = container.querySelector("[data-craft-rolagem='grade']") as HTMLDivElement;
    expect(corpo).toBeTruthy();
    Object.defineProperty(corpo, "scrollTop", { writable: true, value: 0 });
    fireEvent.scroll(corpo, { target: { scrollTop: 120 } });
    expect(rolar).toHaveBeenCalledWith(120);
  });

  it("TB-03: colar TSV mapeia pelas colunas visíveis a partir da âncora e pula somenteLeitura com aviso", () => {
    const colar = vi.fn();
    const aviso = vi.fn();
    render(<GradeTarefas linhas={TAREFAS} colunas={COLUNAS} onColar={colar} onAviso={aviso} />);
    const celula = screen.getByText("Escavação").closest("td") as HTMLElement;
    fireEvent.focus(celula);
    fireEvent.paste(celula, {
      clipboardData: { getData: () => "TROCA\t7" },
    });
    expect(colar).toHaveBeenCalledTimes(1);
    const [ancora, valores] = colar.mock.calls[0];
    expect(ancora).toEqual({ id: "2", coluna: "nome" });
    expect(valores.map((v: { coluna: string }) => v.coluna)).toEqual(["nome", "duracao"]); // Fixo pulada
    expect(aviso).toHaveBeenCalled();
  });

  it("TB-04: editor abre com valorEditor (mesmo valor exibido) e grava o BRUTO", () => {
    const editar = vi.fn();
    const colunas: ColunaTarefa<Tarefa>[] = [
      { nome: "nome", rotulo: "Nome", largura: 160 },
      {
        nome: "duracao",
        rotulo: "Duração",
        largura: 80,
        tipo: "numero",
        formatar: (l) => `${l.duracao} dias`,
        valorEditor: (l) => String(l.duracao),
      },
    ];
    render(<GradeTarefas linhas={TAREFAS} colunas={colunas} onEditar={editar} />);
    const celula = screen.getByText("3 dias").closest("td") as HTMLElement; // exibição formatada
    fireEvent.doubleClick(celula);
    const editor = screen.getByDisplayValue("3") as HTMLInputElement; // editor abre BRUTO
    fireEvent.keyDown(editor, { key: "Enter" });
    // dá tempo do onBlur não gravar duas vezes
    expect(editar).toHaveBeenCalledWith("2", "duracao", "3");
  });

  it("seleção com Shift cria faixa; Delete emite onExcluir uma vez com todos", () => {
    const excluir = vi.fn();
    render(<GradeTarefas linhas={TAREFAS} colunas={COLUNAS} onExcluir={excluir} />);
    fireEvent.click(screen.getByText("Escavação"));
    fireEvent.click(screen.getByText("Blocos"), { shiftKey: true });
    fireEvent.keyDown(screen.getByRole("grid"), { key: "Delete" });
    expect(excluir).toHaveBeenCalledTimes(1);
    expect(new Set(excluir.mock.calls[0][0])).toEqual(new Set(["2", "3"]));
  });

  it("menu de contexto tem Recuar/Avançar quando os callbacks existem; ordenar chama onOrdenar", () => {
    const recuar = vi.fn();
    const ordenar = vi.fn();
    render(<GradeTarefas linhas={TAREFAS} colunas={COLUNAS} onRecuar={recuar} onOrdenar={ordenar} />);
    fireEvent.contextMenu(screen.getByText("Escavação"));
    fireEvent.click(screen.getByText("Recuar tarefa"));
    expect(recuar).toHaveBeenCalledWith("2");
    fireEvent.click(screen.getByTestId("gt-col-nome-menu"));
    fireEvent.click(screen.getByText("Ordenar A→Z"));
    expect(ordenar).toHaveBeenCalledWith("nome", "asc");
  });

  it("Cronograma monta grade + Gantt com rolagem única e divisória", () => {
    const { container } = render(
      <Cronograma
        altura={200}
        grade={<GradeTarefas linhas={TAREFAS} colunas={COLUNAS} />}
      >
        <Gantt inicio="2026-01-05" tarefas={TAREFAS.map((t) => ({ id: t.id, nome: t.nome, inicio: 0, duracao: t.duracao }))} altura={200} />
      </Cronograma>,
    );
    expect(container.querySelectorAll("[data-craft-rolagem]").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId("cronograma-divisoria")).toBeTruthy();
    expect(screen.getByRole("separator")).toBeTruthy();
  });
});

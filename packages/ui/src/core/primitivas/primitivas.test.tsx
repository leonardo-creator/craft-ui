// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  AreaTexto,
  CampoTexto,
  Combobox,
  MenuDropdown,
  Popover,
  ProvedorTooltip,
  Select,
  Tabs,
  Tooltip,
} from "./index";

afterEach(cleanup);

describe("Popover", () => {
  it("abre ao clicar no gatilho, exibe conteudo e fecha com Escape", async () => {
    render(
      <Popover gatilho="Detalhes" rotulo="Detalhes">
        <p>Conteudo do popover</p>
      </Popover>,
    );
    expect(screen.queryByText("Conteudo do popover")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Detalhes" }));
    expect(await screen.findByText("Conteudo do popover")).toBeTruthy();
    fireEvent.keyDown(document.activeElement ?? document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByText("Conteudo do popover")).toBeNull());
  });
});

describe("Tooltip", () => {
  it("renderiza o gatilho dentro de ProvedorTooltip sem erro", () => {
    render(
      <ProvedorTooltip atraso={0}>
        <Tooltip conteudo="Dica" atalho="Ctrl+S">
          <span>Gatilho</span>
        </Tooltip>
      </ProvedorTooltip>,
    );
    expect(screen.getByRole("button", { name: "Gatilho" })).toBeTruthy();
  });
});

describe("Select", () => {
  it("abre a lista, seleciona uma opcao e dispara onChange", async () => {
    const onChange = vi.fn();
    render(
      <Select
        rotulo="Disciplina"
        opcoes={[
          { valor: "hid", rotulo: "Hidraulica" },
          { valor: "est", rotulo: "Estrutural" },
        ]}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("combobox"));
    const opcao = await screen.findByRole("option", { name: "Estrutural" });
    fireEvent.pointerDown(opcao);
    fireEvent.pointerUp(opcao);
    fireEvent.click(opcao);
    expect(onChange).toHaveBeenCalledWith("est");
    await waitFor(() => expect(screen.queryByRole("option", { name: "Estrutural" })).toBeNull());
  });
});
const OPCOES = [
  { valor: "hid", rotulo: "Hidráulica" },
  { valor: "est", rotulo: "Estrutural" },
  { valor: "arq", rotulo: "Arquitetura" },
];

describe("Combobox", () => {
  it("filtra sem acento, seleciona no modo simples e fecha", async () => {
    const onChange = vi.fn();
    render(<Combobox rotulo="Area" opcoes={OPCOES} onChange={onChange} />);
    const campo = screen.getByRole("combobox", { name: "Area" });
    fireEvent.change(campo, { target: { value: "hidraulica" } });
    expect(await screen.findByRole("option", { name: "Hidráulica" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Estrutural" })).toBeNull();
    fireEvent.click(screen.getByRole("option", { name: "Hidráulica" }));
    expect(onChange).toHaveBeenCalledWith("hid");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("suporta selecao multipla com remocao de chip", async () => {
    const onChangeMultiplo = vi.fn();
    render(<Combobox multiplo rotulo="Disciplinas" opcoes={OPCOES} onChangeMultiplo={onChangeMultiplo} />);
    const campo = screen.getByRole("combobox", { name: "Disciplinas" });
    fireEvent.click(campo);
    fireEvent.click(await screen.findByRole("option", { name: "Hidráulica" }));
    expect(onChangeMultiplo).toHaveBeenLastCalledWith(["hid"]);
    fireEvent.click(screen.getByRole("option", { name: "Estrutural" }));
    expect(onChangeMultiplo).toHaveBeenLastCalledWith(["hid", "est"]);
    fireEvent.click(screen.getByRole("button", { name: "Remover Hidráulica" }));
    expect(onChangeMultiplo).toHaveBeenLastCalledWith(["est"]);
    expect(screen.queryByRole("button", { name: "Remover Hidráulica" })).toBeNull();
  });

  it("navega por teclado, cria opcao e fecha com Escape", async () => {
    const aoCriar = vi.fn();
    const onChange = vi.fn();
    render(
      <Combobox rotulo="Nova area" opcoes={OPCOES} permitirCriacao aoCriar={aoCriar} onChange={onChange} />,
    );
    const campo = screen.getByRole("combobox", { name: "Nova area" });
    fireEvent.change(campo, { target: { value: "Nova Área" } });
    expect(await screen.findByRole("option", { name: /Criar/ })).toBeTruthy();
    fireEvent.keyDown(campo, { key: "Enter" });
    expect(aoCriar).toHaveBeenCalledWith("Nova Área");
    expect(onChange).toHaveBeenCalledWith("Nova Área");

    fireEvent.change(campo, { target: { value: "" } });
    fireEvent.keyDown(campo, { key: "ArrowDown" });
    fireEvent.keyDown(campo, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });
});

describe("Tabs", () => {
  const ABAS = [
    { valor: "a", rotulo: "Geral", conteudo: <p>Painel geral</p> },
    { valor: "b", rotulo: "Dimensionamento", conteudo: <p>Painel dimensionamento</p> },
  ];

  it("alterna abas por clique e teclado e exibe o painel correto", async () => {
    render(<Tabs abas={ABAS} ariaLabel="Secoes" />);
    const tabA = screen.getByRole("tab", { name: "Geral" });
    const tabB = screen.getByRole("tab", { name: "Dimensionamento" });
    expect(tabA.getAttribute("aria-selected")).toBe("true");
    expect(tabB.getAttribute("aria-selected")).toBe("false");
    expect(screen.getByText("Painel geral")).toBeTruthy();

    fireEvent.click(tabB);
    expect(tabB.getAttribute("aria-selected")).toBe("true");
    expect(tabA.getAttribute("aria-selected")).toBe("false");
    expect(screen.getByText("Painel dimensionamento")).toBeTruthy();
    expect(screen.queryByText("Painel geral")).toBeNull();

    tabB.focus();
    fireEvent.keyDown(tabB, { key: "ArrowLeft" });
    await waitFor(() => expect(tabA.getAttribute("aria-selected")).toBe("true"));
    expect(screen.getByText("Painel geral")).toBeTruthy();
  });
});

describe("MenuDropdown", () => {
  it("abre o menu, dispara item habilitado e ignora desabilitado", async () => {
    const exportar = vi.fn();
    const apagar = vi.fn();
    render(
      <MenuDropdown
        gatilho="Acoes"
        itens={[
          { rotulo: "Exportar", atalho: "Ctrl+E", aoSelecionar: exportar },
          { separador: true },
          { rotulo: "Apagar", aoSelecionar: apagar, desabilitado: true, perigo: true },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Acoes" }));
    const desabilitado = await screen.findByRole("menuitem", { name: /Apagar/ });
    fireEvent.click(desabilitado);
    expect(apagar).not.toHaveBeenCalled();
    const habilitado = screen.getByRole("menuitem", { name: /Exportar/ });
    fireEvent.click(habilitado);
    expect(exportar).toHaveBeenCalledTimes(1);
  });
});

describe("Campos adaptativos", () => {
  it("aplica cr-campo-adaptativo e aria-invalid quando ha erro", () => {
    render(
      <>
        <AreaTexto rotulo="Memorial" adaptativo erro="Obrigatorio" data-testid="area" />
        <CampoTexto rotulo="Nome" adaptativo erro data-testid="campo" />
        <CampoTexto rotulo="Sem adaptativo" data-testid="campo-comum" />
      </>,
    );
    const area = screen.getByTestId("area");
    const campo = screen.getByTestId("campo");
    const campoComum = screen.getByTestId("campo-comum");
    expect(area.className).toContain("cr-campo-adaptativo");
    expect(area.getAttribute("aria-invalid")).toBe("true");
    expect(campo.className).toContain("cr-campo-adaptativo");
    expect(campo.getAttribute("aria-invalid")).toBe("true");
    expect(campoComum.className).not.toContain("cr-campo-adaptativo");
    expect(campoComum.getAttribute("aria-invalid")).toBeNull();
  });
});
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  AppShell,
  BadgeOverflow,
  BarraAcoesFlutuante,
  DateRangePicker,
  Dropzone,
  Editable,
  PromptComposer,
  SegmentedControl,
  StatCard,
  Stepper,
  TimePicker,
  type ArquivoDropzone,
  type IntervaloDatas,
} from "./index";

afterEach(cleanup);

describe("BarraAcoesFlutuante", () => {
  it("oculta com contagem zero, aparece com selecao, executa acao e limpa com Escape", () => {
    const exportar = vi.fn();
    const limpar = vi.fn();
    const acoes = [{ id: "exportar", rotulo: "Exportar", aoExecutar: exportar }];
    const { rerender } = render(<BarraAcoesFlutuante contagem={0} acoes={acoes} aoLimpar={limpar} />);
    expect(screen.queryByRole("toolbar")).toBeNull();

    rerender(<BarraAcoesFlutuante contagem={3} acoes={acoes} aoLimpar={limpar} />);
    expect(screen.getByRole("toolbar")).toBeTruthy();
    expect(screen.getByText("3 selecionados")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Exportar" }));
    expect(exportar).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(limpar).toHaveBeenCalledTimes(1);
  });
});
describe("Editable", () => {
  it("entra em edicao, confirma no Enter e cancela no Escape restaurando o valor", () => {
    const confirmar = vi.fn((valor: string) => {
      void valor;
    });
    render(<Editable valor="Titulo inicial" onConfirmar={confirmar} rotulo="Editar titulo" />);
    fireEvent.click(screen.getByRole("button", { name: "Titulo inicial" }));
    const input = screen.getByRole("textbox", { name: "Editar titulo" }) as HTMLInputElement;
    expect(input.value).toBe("Titulo inicial");
    fireEvent.change(input, { target: { value: "Titulo novo" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(confirmar).toHaveBeenCalledWith("Titulo novo");
    expect(screen.queryByRole("textbox")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Titulo inicial" }));
    const segundoInput = screen.getByRole("textbox", { name: "Editar titulo" });
    fireEvent.change(segundoInput, { target: { value: "Alterado" } });
    fireEvent.keyDown(segundoInput, { key: "Escape" });
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Titulo inicial" })).toBeTruthy();
  });

  it("mostra erro inline e nao confirma valor invalido", () => {
    const confirmar = vi.fn();
    render(
      <Editable
        valor="abc"
        onConfirmar={confirmar}
        validar={(valor) => (valor.trim() ? null : "Informe um titulo")}
        rotulo="Editar"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "abc" }));
    const input = screen.getByRole("textbox", { name: "Editar" });
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(confirmar).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("Informe um titulo");
  });
});
describe("SegmentedControl", () => {
  it("troca o valor por clique e pela seta ArrowRight", () => {
    const onChange = vi.fn((valor: string) => {
      void valor;
    });
    render(
      <SegmentedControl
        valor="dia"
        onChange={onChange}
        rotulo="Vista"
        opcoes={[
          { valor: "dia", rotulo: "Dia" },
          { valor: "semana", rotulo: "Semana" },
          { valor: "mes", rotulo: "Mês" },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Semana" }));
    expect(onChange).toHaveBeenLastCalledWith("semana");
    onChange.mockClear();
    fireEvent.keyDown(screen.getByRole("radio", { name: "Dia" }), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("semana");
  });
});

describe("DateRangePicker e TimePicker", () => {
  it("aplica preset rapido e altera o intervalo", async () => {
    const onChange = vi.fn((intervalo: IntervaloDatas) => {
      void intervalo;
    });
    render(<DateRangePicker onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Selecionar período" }));
    const preset = await screen.findByRole("button", { name: "Últimos 7 dias" });
    fireEvent.click(preset);
    expect(onChange).toHaveBeenCalled();
    const intervalo = onChange.mock.calls[0][0];
    expect(intervalo.inicio).toBeInstanceOf(Date);
    expect(intervalo.fim).toBeInstanceOf(Date);
    const dias = Math.round(((intervalo.fim?.getTime() ?? 0) - (intervalo.inicio?.getTime() ?? 0)) / 86400000);
    expect(dias).toBe(6);

    onChange.mockClear();
    fireEvent.change(screen.getByLabelText("Início"), { target: { value: "2026-11-03" } });
    expect(onChange).toHaveBeenCalled();
    const novo = onChange.mock.calls[0][0];
    expect(novo.inicio?.getDate()).toBe(3);
    expect(novo.inicio?.getMonth()).toBe(10);
  });
  it("altera o horario por digitacao e incrementa pelo teclado", () => {
    const onChange = vi.fn((valor: string) => {
      void valor;
    });
    render(<TimePicker valorInicial="10:00" onChange={onChange} passo={15} />);
    const campo = screen.getByLabelText("Horário") as HTMLInputElement;
    expect(campo.value).toBe("10:00");
    fireEvent.change(campo, { target: { value: "10:15" } });
    expect(onChange).toHaveBeenLastCalledWith("10:15");
    fireEvent.keyDown(campo, { key: "ArrowUp" });
    expect(onChange).toHaveBeenLastCalledWith("10:30");
    fireEvent.keyDown(campo, { key: "ArrowDown" });
    expect(onChange).toHaveBeenLastCalledWith("10:15");
  });
});

describe("Dropzone", () => {
  it("valida arquivo invalido, aceita valido e permite remover", () => {
    const onChange = vi.fn((lista: ArquivoDropzone[]) => {
      void lista;
    });
    render(<Dropzone aceitar={["image/*"]} maxBytes={1024 * 1024} onChange={onChange} data-testid="drop" />);
    const area = screen.getByTestId("drop");
    const invalido = new File(["x"], "script.exe", { type: "application/x-msdownload" });
    const valido = new File(["png"], "foto.png", { type: "image/png" });
    fireEvent.drop(area, { dataTransfer: { files: [invalido, valido] } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByText("script.exe")).toBeTruthy();
    expect(screen.getByText("foto.png")).toBeTruthy();
    expect(screen.getByText(/Formato não aceito/)).toBeTruthy();
    const itemInvalido = screen.getByText("script.exe").closest("li");
    const itemValido = screen.getByText("foto.png").closest("li");
    expect(itemInvalido?.getAttribute("data-erro")).toBe("true");
    expect(itemValido?.getAttribute("data-erro")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "Remover foto.png" }));
    expect(screen.queryByText("foto.png")).toBeNull();
    expect(screen.getByText("script.exe")).toBeTruthy();
  });
});
describe("Stepper", () => {
  it("renderiza estados e navega por clique e teclado", () => {
    const onEtapa = vi.fn((id: string) => {
      void id;
    });
    render(
      <Stepper
        onEtapa={onEtapa}
        etapas={[
          { id: "1", rotulo: "Dados", estado: "concluido" },
          { id: "2", rotulo: "Endereço", estado: "atual" },
          { id: "3", rotulo: "Revisão", estado: "pendente" },
        ]}
      />,
    );
    expect(screen.getByText("Dados").closest("li")?.getAttribute("data-estado")).toBe("concluido");
    expect(screen.getByText("Endereço").closest("li")?.getAttribute("data-estado")).toBe("atual");
    expect(screen.getByText("Revisão").closest("li")?.getAttribute("data-estado")).toBe("pendente");
    expect(screen.getByRole("button", { name: /Endereço/ }).getAttribute("aria-current")).toBe("step");
    fireEvent.click(screen.getByRole("button", { name: /Revisão/ }));
    expect(onEtapa).toHaveBeenLastCalledWith("3");
    fireEvent.keyDown(screen.getByRole("button", { name: /Endereço/ }), { key: "ArrowRight" });
    expect(onEtapa).toHaveBeenLastCalledWith("3");
  });
});

describe("BadgeOverflow", () => {
  it("limita os visiveis e agrupa o excedente em +N", async () => {
    render(<BadgeOverflow itens={["Alpha", "Beta", "Gamma", "Delta", "Épsilon"]} maxVisiveis={3} />);
    expect(screen.getByText("Alpha")).toBeTruthy();
    expect(screen.getByText("Gamma")).toBeTruthy();
    expect(screen.queryByText("Delta")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "+2" }));
    expect(await screen.findByText("Delta")).toBeTruthy();
    expect(screen.getByText("Épsilon")).toBeTruthy();
  });
});
describe("StatCard", () => {
  it("renderiza valor formatado, variacao e estado carregando", () => {
    const onClick = vi.fn();
    const { rerender, container } = render(
      <StatCard
        rotulo="Receita"
        valor={12500}
        anterior={10000}
        melhorQuando="maior"
        serie={[1, 3, 2, 4]}
        icone="grafico"
        onClick={onClick}
      />,
    );
    expect(screen.getByText("12.500")).toBeTruthy();
    expect(container.textContent).toContain("25%");
    expect(container.querySelector('[data-variacao="boa"]')).toBeTruthy();
    expect(container.querySelector("polyline")).toBeTruthy();
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<StatCard rotulo="Receita" valor={12500} carregando />);
    expect(screen.queryByText("12.500")).toBeNull();
    expect(container.querySelector('[data-carregando="true"]')).toBeTruthy();
  });

  it("usa a semantica melhorQuando menor", () => {
    const { container } = render(<StatCard rotulo="Atraso" valor={5} anterior={10} melhorQuando="menor" />);
    expect(container.textContent).toContain("50%");
    expect(container.querySelector('[data-variacao="boa"]')).toBeTruthy();
  });
});
describe("AppShell", () => {
  it("renderiza sidebar, header e conteudo, alem de alternar o colapso", () => {
    render(
      <AppShell
        titulo="Craft"
        itens={[
          { id: "inicio", rotulo: "Início", ativo: true },
          { id: "projetos", rotulo: "Projetos" },
        ]}
        breadcrumbs={[{ rotulo: "Casa" }, { rotulo: "Painel" }]}
        acoes={<button type="button">Nova ação</button>}
      >
        <p>Conteúdo principal</p>
      </AppShell>,
    );
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    expect(nav.getAttribute("data-recolhida")).toBe("false");
    expect(screen.getByRole("banner")).toBeTruthy();
    expect(screen.getByRole("main")).toBeTruthy();
    expect(screen.getByText("Início")).toBeTruthy();
    expect(screen.getByText("Painel")).toBeTruthy();
    expect(screen.getByText("Nova ação")).toBeTruthy();
    expect(screen.getByText("Conteúdo principal")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Recolher barra lateral" }));
    expect(nav.getAttribute("data-recolhida")).toBe("true");
    expect(screen.getByRole("button", { name: "Expandir barra lateral" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(nav.getAttribute("data-recolhida")).toBe("false");
  });
});

describe("PromptComposer", () => {
  it("aplica campo adaptativo, envia com Enter e limpa o campo", () => {
    const onEnviar = vi.fn((valor: string, modo?: string) => {
      void valor;
      void modo;
    });
    render(<PromptComposer onEnviar={onEnviar} />);
    const campo = screen.getByRole("textbox", { name: "Mensagem" }) as HTMLTextAreaElement;
    expect(campo.className).toContain("cr-campo-adaptativo");
    fireEvent.change(campo, { target: { value: "Gerar resumo" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    expect(onEnviar).toHaveBeenCalledWith("Gerar resumo");
    expect(campo.value).toBe("");
  });
  it("respeita ctrlEnter, selecao de modo e botao de parar", () => {
    const onEnviar = vi.fn((valor: string, modo?: string) => {
      void valor;
      void modo;
    });
    const onParar = vi.fn();
    const { rerender } = render(
      <PromptComposer
        onEnviar={onEnviar}
        teclaEnvio="ctrlEnter"
        modos={[
          { valor: "rapido", rotulo: "Rápido" },
          { valor: "profundo", rotulo: "Profundo" },
        ]}
      />,
    );
    const campo = screen.getByRole("textbox", { name: "Mensagem" });
    fireEvent.change(screen.getByRole("combobox", { name: "Modo" }), { target: { value: "profundo" } });
    fireEvent.change(campo, { target: { value: "Analisar" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    expect(onEnviar).not.toHaveBeenCalled();
    fireEvent.keyDown(campo, { key: "Enter", ctrlKey: true });
    expect(onEnviar).toHaveBeenCalledWith("Analisar", "profundo");
    rerender(<PromptComposer onEnviar={onEnviar} carregando onParar={onParar} />);
    fireEvent.click(screen.getByRole("button", { name: "Parar" }));
    expect(onParar).toHaveBeenCalledTimes(1);
  });
});
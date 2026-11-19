// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { IndicadorCalculo } from "./IndicadorCalculo";

afterEach(cleanup);

describe("IndicadorCalculo", () => {
  it("parado não renderiza nada", () => {
    const { container } = render(<IndicadorCalculo estado="parado" />);
    expect(container.firstChild).toBeNull();
  });

  it("calculando determinado: progresso, porcentagem e role=status", () => {
    render(<IndicadorCalculo estado="calculando" progresso={0.4} />);
    const barra = screen.getByRole("progressbar");
    expect(barra.getAttribute("aria-valuenow")).toBe("40");
    expect(barra.getAttribute("aria-valuemin")).toBe("0");
    expect(barra.getAttribute("aria-valuemax")).toBe("100");
    expect(screen.getByText("Calculando…")).toBeTruthy();
    expect(screen.getByText("40%")).toBeTruthy();
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("limita progresso fora da faixa e fica indeterminado sem valor", () => {
    const { rerender } = render(<IndicadorCalculo estado="calculando" progresso={1.2} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
    rerender(<IndicadorCalculo estado="calculando" />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBeNull();
  });

  it("Cancelar aparece só com onCancelar e o dispara", () => {
    const onCancelar = vi.fn();
    const { rerender } = render(<IndicadorCalculo estado="calculando" onCancelar={onCancelar} />);
    fireEvent.click(screen.getByText("Cancelar"));
    expect(onCancelar).toHaveBeenCalledTimes(1);
    rerender(<IndicadorCalculo estado="calculando" />);
    expect(screen.queryByText("Cancelar")).toBeNull();
  });

  it("desatualizado: badge âmbar como status, NÃO como erro", () => {
    render(<IndicadorCalculo estado="desatualizado" />);
    expect(screen.getByRole("status").textContent).toContain("Resultado desatualizado — edite para atualizar");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("erro: role=alert com mensagem nomeada e título", () => {
    render(<IndicadorCalculo estado="erro" titulo="Análise" mensagemErro="Memória insuficiente" />);
    const alerta = screen.getByRole("alert");
    expect(alerta.textContent).toContain("Análise");
    expect(alerta.textContent).toContain("Memória insuficiente");
  });

  it("erro sem mensagem usa o texto padrão", () => {
    render(<IndicadorCalculo estado="erro" />);
    expect(screen.getByRole("alert").textContent).toContain("Falha no cálculo.");
  });
});

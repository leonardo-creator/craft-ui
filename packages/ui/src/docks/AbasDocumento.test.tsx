// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AbasDocumento } from "./AbasDocumento";

afterEach(cleanup);

const abas = [
  { id: "a", titulo: "Modelo 1" },
  { id: "b", titulo: "Modelo 2", sujo: true },
  { id: "c", titulo: "Memorial" },
];

describe("AbasDocumento", () => {
  it("renderiza abas com a primeira ativa por padrão e marca • na suja", () => {
    render(<AbasDocumento abas={abas} onAtivar={vi.fn()} onFechar={vi.fn()} />);
    expect((screen.getByRole("tab", { name: "Modelo 1" }) as HTMLElement).getAttribute("aria-selected")).toBe("true");
    expect((screen.getByRole("tab", { name: "Modelo 2" }) as HTMLElement).getAttribute("aria-selected")).toBe("false");
    expect(screen.getByRole("tab", { name: "Modelo 2" }).textContent).toContain("•");
    expect(screen.getByRole("tab", { name: "Memorial" }).textContent).not.toContain("•");
  });

  it("clicar ativa e clicar X fecha sem ativar (aba suja fecha normal)", () => {
    const onAtivar = vi.fn();
    const onFechar = vi.fn();
    render(<AbasDocumento abas={abas} ativa="a" onAtivar={onAtivar} onFechar={onFechar} />);
    fireEvent.click(screen.getByRole("tab", { name: "Memorial" }));
    expect(onAtivar).toHaveBeenCalledWith("c");
    fireEvent.click(screen.getByRole("button", { name: "Fechar Modelo 2" }));
    expect(onFechar).toHaveBeenCalledWith("b");
    expect(onAtivar).toHaveBeenCalledTimes(1);
  });

  it("botão + só existe com onNovo e o dispara", () => {
    const onNovo = vi.fn();
    const { rerender } = render(<AbasDocumento abas={abas} onAtivar={vi.fn()} onFechar={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Novo documento" })).toBeNull();
    rerender(<AbasDocumento abas={abas} onAtivar={vi.fn()} onFechar={vi.fn()} onNovo={onNovo} />);
    fireEvent.click(screen.getByRole("button", { name: "Novo documento" }));
    expect(onNovo).toHaveBeenCalledTimes(1);
  });

  it("Ctrl+PageDown/PageUp alternam abas com wrap", () => {
    const onAtivar = vi.fn();
    render(<AbasDocumento abas={abas} ativa="a" onAtivar={onAtivar} onFechar={vi.fn()} />);
    fireEvent.keyDown(window, { key: "PageDown", ctrlKey: true });
    expect(onAtivar).toHaveBeenLastCalledWith("b");
    fireEvent.keyDown(window, { key: "PageUp", ctrlKey: true });
    expect(onAtivar).toHaveBeenLastCalledWith("c");
    // sem Ctrl não interfere; PageDown sozinho pode ser do host
    fireEvent.keyDown(window, { key: "PageDown" });
    expect(onAtivar).toHaveBeenCalledTimes(2);
  });

  it("ignora o atalho quando o foco está em campo editável", () => {
    const onAtivar = vi.fn();
    render(<AbasDocumento abas={abas} ativa="a" onAtivar={onAtivar} onFechar={vi.fn()} />);
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    fireEvent.keyDown(input, { key: "PageDown", ctrlKey: true });
    expect(onAtivar).not.toHaveBeenCalled();
    input.remove();
  });
});

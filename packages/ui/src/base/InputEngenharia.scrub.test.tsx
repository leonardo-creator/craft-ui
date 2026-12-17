// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { InputEngenharia } from "./InputEngenharia";

afterEach(cleanup);

describe("InputEngenharia — scrubbing numérico", () => {
  it("arrastar no rótulo altera o valor continuamente e commita ao soltar", () => {
    const onChange = vi.fn();
    render(<InputEngenharia valor={10} onChange={onChange} arrastavel rotuloScrub="Altura" passo={1} />);
    const input = screen.getByRole("textbox") as HTMLInputElement;
    const alca = screen.getByRole("slider", { name: "Altura" });

    fireEvent.mouseDown(alca, { clientX: 100, button: 0 });
    fireEvent.mouseMove(window, { clientX: 105 });
    expect(input.value).toBe("15");
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.mouseMove(window, { clientX: 110 });
    expect(input.value).toBe("20");
    fireEvent.mouseUp(window);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][1].valor).toBe(20);
  });

  it("Shift aplica passo fino 0,1× e Alt aplica passo grosso 10×", () => {
    const onChange = vi.fn();
    render(<InputEngenharia valor={10} onChange={onChange} arrastavel rotuloScrub="Altura" passo={1} />);
    const input = screen.getByRole("textbox") as HTMLInputElement;
    const alca = screen.getByRole("slider", { name: "Altura" });

    fireEvent.mouseDown(alca, { clientX: 100, button: 0 });
    fireEvent.mouseMove(window, { clientX: 110, shiftKey: true });
    expect(input.value).toBe("11");
    fireEvent.mouseUp(window);
    expect(onChange.mock.calls[0][1].valor).toBe(11);

    fireEvent.mouseDown(alca, { clientX: 100, button: 0 });
    fireEvent.mouseMove(window, { clientX: 105, altKey: true });
    expect(input.value).toBe("61");
    fireEvent.mouseUp(window);
    expect(onChange.mock.calls[1][1].valor).toBe(61);
  });

  it("comportamento padrão sem arrastavel fica intacto", () => {
    const onChange = vi.fn();
    render(<InputEngenharia valor={10} onChange={onChange} sufixo="m" />);
    const input = screen.getByRole("textbox") as HTMLInputElement;
    expect(screen.queryByRole("slider")).toBeNull();
    const sufixo = screen.getByText("m");
    fireEvent.mouseDown(sufixo, { clientX: 100, button: 0 });
    fireEvent.mouseMove(window, { clientX: 130 });
    fireEvent.mouseUp(window);
    expect(input.value).toBe("10");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("arrastar no sufixo também ajusta quando arrastavel", () => {
    const onChange = vi.fn();
    render(<InputEngenharia valor={10} onChange={onChange} arrastavel sufixo="m" />);
    const input = screen.getByRole("textbox") as HTMLInputElement;
    const sufixo = screen.getByText("m");
    fireEvent.mouseDown(sufixo, { clientX: 50, button: 0 });
    fireEvent.mouseMove(window, { clientX: 54 });
    expect(input.value).toBe("14");
    fireEvent.mouseUp(window);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PaletaComandos } from "./PaletaComandos";
import { ProvedorComandos, type Comando } from "./registro";

const pilarExecutar = vi.fn();
const subExecutar = vi.fn();
const vigaExecutar = vi.fn();

const comandos: Comando[] = [
  {
    id: "pilar",
    rotulo: "Pilar",
    executar: pilarExecutar,
    subcomandos: [
      { id: "pilar-ret", rotulo: "Pilar retangular", executar: subExecutar },
      { id: "pilar-circ", rotulo: "Pilar circular", executar: vi.fn() },
    ],
  },
  { id: "viga", rotulo: "Viga", executar: vigaExecutar },
];

beforeEach(() => {
  localStorage.clear();
  pilarExecutar.mockClear();
  subExecutar.mockClear();
  vigaExecutar.mockClear();
});

afterEach(cleanup);

function abrirPaleta() {
  render(
    <ProvedorComandos comandos={comandos}>
      <PaletaComandos />
    </ProvedorComandos>,
  );
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  return screen.getByPlaceholderText(/Digite um comando/);
}

describe("PaletaComandos — CommandStack", () => {
  it("entrar em comando com subcomandos empilha breadcrumb", () => {
    abrirPaleta();
    fireEvent.click(screen.getByText("Pilar"));
    const trilha = screen.getByTestId("paleta-breadcrumb");
    expect(trilha.textContent).toContain("Comandos");
    expect(trilha.textContent).toContain("Pilar");
    expect(screen.getByText("Pilar retangular")).toBeTruthy();
    expect(screen.queryByText("Viga")).toBeNull();
    expect(pilarExecutar).not.toHaveBeenCalled();
  });

  it("Backspace com busca vazia volta ao nível anterior", () => {
    const input = abrirPaleta();
    fireEvent.click(screen.getByText("Pilar"));
    expect(screen.getByTestId("paleta-breadcrumb")).toBeTruthy();
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(screen.queryByTestId("paleta-breadcrumb")).toBeNull();
    expect(screen.getByText("Viga")).toBeTruthy();
  });

  it("Backspace com busca preenchida não sai do nível", () => {
    const input = abrirPaleta();
    fireEvent.click(screen.getByText("Pilar"));
    fireEvent.change(input, { target: { value: "ret" } });
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(screen.getByTestId("paleta-breadcrumb")).toBeTruthy();
  });

  it("subcomando folha executa e fecha a paleta", () => {
    abrirPaleta();
    fireEvent.click(screen.getByText("Pilar"));
    fireEvent.click(screen.getByText("Pilar retangular"));
    expect(subExecutar).toHaveBeenCalledTimes(1);
    expect(screen.queryByPlaceholderText(/Digite um comando/)).toBeNull();
  });
});

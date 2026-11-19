// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Dialogo } from "../dialogo/Dialogo";
import { ProvedorComandos, type Comando } from "./registro";
import { alvoEditavel, useAtalhoGlobal } from "./atalhos";

afterEach(cleanup);

function tecla(k: Partial<KeyboardEventInit> & { key: string }) {
  fireEvent.keyDown(window, k);
}

describe("L01 — escopo de teclado (atalhos globais)", () => {
  it("alvoEditavel reconhece campo e não-flag", () => {
    const input = document.createElement("input");
    const div = document.createElement("div");
    expect(alvoEditavel(input)).toBe(true);
    expect(alvoEditavel(div)).toBe(false);
    expect(alvoEditavel(null)).toBe(false);
  });

  it("com Dialogo aberto, Delete NÃO chama o comando global", () => {
    const chamado = vi.fn();
    const comandos: Comando[] = [{ id: "apagar", rotulo: "Apagar", atalho: "Del", executar: chamado }];
    function App() {
      const [aberto, setAberto] = useState(true);
      return (
        <ProvedorComandos comandos={comandos}>
          <button onClick={() => setAberto(true)}>abre</button>
          <Dialogo aberto={aberto} titulo="Confirma" onFechar={() => setAberto(false)}>
            conteúdo
          </Dialogo>
        </ProvedorComandos>
      );
    }
    render(<App />);
    tecla({ key: "Delete" });
    expect(chamado).not.toHaveBeenCalled();
  });

  it("dentro de input, Ctrl+Z NÃO chama o comando (o texto vem primeiro)", () => {
    const chamado = vi.fn();
    const comandos: Comando[] = [{ id: "desfazer", rotulo: "Desfazer", atalho: "Ctrl+Z", executar: chamado }];
    function App() {
      return (
        <ProvedorComandos comandos={comandos}>
          <input aria-label="nome" defaultValue="abc" />
        </ProvedorComandos>
      );
    }
    render(<App />);
    const input = screen.getByLabelText("nome");
    fireEvent.keyDown(input, { key: "z", ctrlKey: true });
    expect(chamado).not.toHaveBeenCalled();
  });

  it("escopo 'sempre' dispara dentro de input, mas não com modal aberto", () => {
    const chamado = vi.fn();
    function App() {
      const [modal, setModal] = useState(false);
      useAtalhoGlobal("F5", () => { chamado(); setModal(false); }, { escopo: "sempre" });
      return (
        <>
          <input aria-label="campo" />
          <button onClick={() => setModal(true)}>modal</button>
          {modal && <div role="dialog">modal</div>}
        </>
      );
    }
    render(<App />);
    const campo = screen.getByLabelText("campo");
    fireEvent.keyDown(campo, { key: "F5" });
    expect(chamado).toHaveBeenCalledTimes(1);
    // com um Dialogo real aberto (camada modal registrada), não dispara
    const { rerender } = { rerender: undefined as never };
    void rerender;
    function App2() {
      const [aberto] = useState(true);
      return (
        <>
          <input aria-label="campo2" />
          <Dialogo aberto={aberto} titulo="t" onFechar={() => {}}>x</Dialogo>
          <Filho />
        </>
      );
    }
    function Filho() {
      useAtalhoGlobal("F5", () => { chamado(); }, { escopo: "sempre" });
      return null;
    }
    render(<App2 />);
    fireEvent.keyDown(screen.getByLabelText("campo2"), { key: "F5" });
    expect(chamado).toHaveBeenCalledTimes(1); // não chamou de novo: modal bloqueia
  });
});

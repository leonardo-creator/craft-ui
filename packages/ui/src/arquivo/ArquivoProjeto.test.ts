import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ErroTauriIndisponivel,
  backendNavegador,
  backendTauri,
  criarBackendNavegador,
  registrarRecente,
  type IoNavegador,
} from "./ArquivoProjeto";

describe("criarBackendNavegador (IO injetado, sem DOM)", () => {
  it("salvar baixa no caminho pedido", async () => {
    const baixados: Array<[string, string]> = [];
    const io: IoNavegador = { baixar: (n, c) => baixados.push([n, c]), escolher: async () => null, nomeNovo: () => "x.craft" };
    await criarBackendNavegador(io).salvar("pasta/proj.craft", "dados");
    expect(baixados).toEqual([["pasta/proj.craft", "dados"]]);
  });

  it("abrir devolve caminho+conteúdo, ou null ao cancelar", async () => {
    const io: IoNavegador = { baixar: () => {}, escolher: async () => ({ nome: "proj.craft", texto: "abc" }), nomeNovo: () => "x.craft" };
    await expect(criarBackendNavegador(io).abrir()).resolves.toEqual({ caminho: "proj.craft", dados: "abc" });
    const vazio: IoNavegador = { ...io, escolher: async () => null };
    await expect(criarBackendNavegador(vazio).abrir()).resolves.toBeNull();
  });

  it("salvarComo gera nome, baixa e devolve o caminho", async () => {
    const baixados: Array<[string, string]> = [];
    const io: IoNavegador = { baixar: (n, c) => baixados.push([n, c]), escolher: async () => null, nomeNovo: () => "novo.craft" };
    await expect(criarBackendNavegador(io).salvarComo("y")).resolves.toBe("novo.craft");
    expect(baixados).toEqual([["novo.craft", "y"]]);
  });

  it("backendNavegador default é um BackendArquivo válido (IO DOM preguiçoso)", () => {
    expect(typeof backendNavegador.salvar).toBe("function");
    expect(typeof backendNavegador.abrir).toBe("function");
    expect(typeof backendNavegador.salvarComo).toBe("function");
  });
});

describe("backendTauri", () => {
  const g = globalThis as { window?: unknown };
  afterEach(() => {
    delete g.window;
  });

  it("sem __TAURI_INTERNALS__ lança erro nomeado em toda operação", async () => {
    delete g.window;
    await expect(backendTauri.salvar("a.craft", "x")).rejects.toMatchObject({ name: "ErroTauriIndisponivel", message: "backend Tauri indisponível" });
    await expect(backendTauri.abrir()).rejects.toBeInstanceOf(ErroTauriIndisponivel);
    await expect(backendTauri.salvarComo("x")).rejects.toThrow("backend Tauri indisponível");
  });

  it("usa invoke nos plugins dialog/fs", async () => {
    const invoke = vi.fn(async (cmd: string): Promise<unknown> => {
      if (cmd === "plugin:dialog|open") return "/p/a.craft";
      if (cmd === "plugin:fs|read_text_file") return "conteúdo";
      if (cmd === "plugin:dialog|save_file") return "/p/b.craft";
      return undefined;
    });
    g.window = { __TAURI_INTERNALS__: { invoke } };

    await expect(backendTauri.abrir()).resolves.toEqual({ caminho: "/p/a.craft", dados: "conteúdo" });
    expect(invoke).toHaveBeenCalledWith("plugin:dialog|open", { multiple: false, directory: false, filters: [{ name: "Projeto", extensions: ["craft"] }] });

    await backendTauri.salvar("/p/a.craft", "x");
    expect(invoke).toHaveBeenCalledWith("plugin:fs|write_text_file", { path: "/p/a.craft", contents: "x" });

    await expect(backendTauri.salvarComo("y")).resolves.toBe("/p/b.craft");
    expect(invoke).toHaveBeenCalledWith("plugin:dialog|save_file", { filters: [{ name: "Projeto", extensions: ["craft"] }] });
    expect(invoke).toHaveBeenCalledWith("plugin:fs|write_text_file", { path: "/p/b.craft", contents: "y" });
  });

  it("diálogos cancelados devolvem null", async () => {
    const invoke = vi.fn(async () => null);
    g.window = { __TAURI_INTERNALS__: { invoke } };
    await expect(backendTauri.abrir()).resolves.toBeNull();
    await expect(backendTauri.salvarComo("y")).resolves.toBeNull();
  });
});

describe("registrarRecente", () => {
  it("mais recente primeiro, sem duplicar, limitado a 8", () => {
    expect(registrarRecente(["b", "c"], "a")).toEqual(["a", "b", "c"]);
    expect(registrarRecente(["a", "b", "c"], "b")).toEqual(["b", "a", "c"]);
    const nove = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
    expect(registrarRecente(nove, "novo")).toEqual(["novo", "1", "2", "3", "4", "5", "6", "7"]);
  });
});

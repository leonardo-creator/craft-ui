/**
 * Arquivo do projeto — o ciclo novo/abrir/salvar/salvar como sobre um backend
 * trocável. O mesmo hook serve no navegador (download/upload) e no desktop
 * (Tauri), sem o app saber qual está rodando:
 *  - `backendNavegador`: Blob + <a download> para gravar, <input type=file>
 *    para abrir (o "salvar como" baixa com nome gerado — navegador não tem
 *    diálogo nativo de gravação);
 *  - `backendTauri`: `window.__TAURI_INTERNALS__.invoke` nos plugins
 *    dialog/fs. Sem runtime Tauri, cada método lança `ErroTauriIndisponivel`
 *    (erro nomeado, detectável por `e.name`) — nunca importa `@tauri-apps/api`.
 * Composto com `useGuardaAlteracoes` (prop `guarda`), novo/abrir confirmam a
 * perda antes; caminhos recentes persistem em localStorage.
 */
import { useCallback, useState } from "react";
import { gravarArmazenado, lerArmazenado } from "../comandos/registro";
import type { DecisaoPerda, Guarda } from "./GuardaAlteracoes";

export interface BackendArquivo {
  salvar(caminho: string, dados: string): Promise<void>;
  /** null = usuário cancelou o diálogo de abertura. */
  abrir(): Promise<{ caminho: string; dados: string } | null>;
  /** null = usuário cancelou; senão devolve o caminho gravado. */
  salvarComo(dados: string): Promise<string | null>;
}

// ---------------------------------------------------------------------------
// Backend navegador
// ---------------------------------------------------------------------------

/** Pontos de E/S do navegador, injetáveis para teste puro (sem DOM). */
export interface IoNavegador {
  baixar(nome: string, conteudo: string): void;
  escolher(): Promise<{ nome: string; texto: string } | null>;
  /** Nome proposto quando o host chama salvarComo sem caminho. */
  nomeNovo(): string;
}

const ioPadrao: IoNavegador = {
  baixar(nome, conteudo) {
    const url = URL.createObjectURL(new Blob([conteudo], { type: "application/octet-stream" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    a.click();
    URL.revokeObjectURL(url);
  },
  escolher() {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.onchange = () => {
        const f = input.files?.[0];
        if (!f) {
          resolve(null);
          return;
        }
        void f.text().then((texto) => resolve({ nome: f.name, texto }));
      };
      input.oncancel = () => resolve(null);
      input.click();
    });
  },
  nomeNovo() {
    return `projeto-${new Date().toISOString().slice(0, 10)}.craft`;
  },
};

export function criarBackendNavegador(io: IoNavegador = ioPadrao): BackendArquivo {
  return {
    async salvar(caminho, dados) {
      io.baixar(caminho, dados);
    },
    async abrir() {
      const r = await io.escolher();
      return r ? { caminho: r.nome, dados: r.texto } : null;
    },
    async salvarComo(dados) {
      const nome = io.nomeNovo();
      io.baixar(nome, dados);
      return nome;
    },
  };
}

export const backendNavegador: BackendArquivo = criarBackendNavegador();

// ---------------------------------------------------------------------------
// Backend Tauri (opcional — só funciona dentro do runtime Tauri)
// ---------------------------------------------------------------------------

interface Invocavel {
  invoke(comando: string, args?: Record<string, unknown>): Promise<unknown>;
}

/** Erro nomeado: fora do Tauri, `e.name === "ErroTauriIndisponivel"`. */
export class ErroTauriIndisponivel extends Error {
  constructor() {
    super("backend Tauri indisponível");
    this.name = "ErroTauriIndisponivel";
  }
}

/** Acesso dinâmico via `window` (cast local) — sem importar a API oficial. */
function tauri(): Invocavel {
  const janela = (globalThis as { window?: Window & { __TAURI_INTERNALS__?: Invocavel } }).window;
  const internals = janela?.__TAURI_INTERNALS__;
  if (!internals) throw new ErroTauriIndisponivel();
  return internals;
}

const FILTRO = [{ name: "Projeto", extensions: ["craft"] }];

export const backendTauri: BackendArquivo = {
  async salvar(caminho, dados) {
    await tauri().invoke("plugin:fs|write_text_file", { path: caminho, contents: dados });
  },
  async abrir() {
    const inv = tauri();
    const caminho = (await inv.invoke("plugin:dialog|open", { multiple: false, directory: false, filters: FILTRO })) as string | null;
    if (!caminho) return null;
    const dados = (await inv.invoke("plugin:fs|read_text_file", { path: caminho })) as string;
    return { caminho, dados };
  },
  async salvarComo(dados) {
    const inv = tauri();
    const caminho = (await inv.invoke("plugin:dialog|save_file", { filters: FILTRO })) as string | null;
    if (!caminho) return null;
    await inv.invoke("plugin:fs|write_text_file", { path: caminho, contents: dados });
    return caminho;
  },
};

// ---------------------------------------------------------------------------
// Recentes + hook
// ---------------------------------------------------------------------------

const CHAVE_RECENTES = "craft-ui:arquivo:recentes";
const MAX_RECENTES = 8;

/** Mais recente primeiro, sem duplicar, no máximo `max` caminhos. */
export function registrarRecente(recentes: string[], caminho: string, max = MAX_RECENTES): string[] {
  return [caminho, ...recentes.filter((c) => c !== caminho)].slice(0, max);
}

export function useArquivoProjeto(backend: BackendArquivo, opts: { guarda?: Guarda } = {}) {
  const { guarda } = opts;
  const [estado, setEstado] = useState<"novo" | "aberto">("novo");
  const [caminho, setCaminho] = useState<string | null>(null);
  const [recentes, setRecentes] = useState<string[]>(() => lerArmazenado(CHAVE_RECENTES, []));

  const anotar = useCallback((c: string) => {
    setRecentes((r) => {
      const n = registrarRecente(r, c);
      gravarArmazenado(CHAVE_RECENTES, n);
      return n;
    });
  }, []);

  const podeDescartar = useCallback(
    (): Promise<DecisaoPerda> => (guarda?.sujo ? guarda.confirmarPerda() : Promise.resolve<DecisaoPerda>("descartar")),
    [guarda],
  );

  /** Fecha o atual. false = usuário cancelou a perda de alterações. */
  const novo = useCallback(async (): Promise<boolean> => {
    if ((await podeDescartar()) !== "descartar") return false;
    setEstado("novo");
    setCaminho(null);
    guarda?.marcarSalvo();
    return true;
  }, [podeDescartar, guarda]);

  /** Devolve o conteúdo aberto (string) ou null se cancelado. */
  const abrir = useCallback(async (): Promise<string | null> => {
    if ((await podeDescartar()) !== "descartar") return null;
    const r = await backend.abrir();
    if (!r) return null;
    setEstado("aberto");
    setCaminho(r.caminho);
    anotar(r.caminho);
    guarda?.marcarSalvo();
    return r.dados;
  }, [backend, podeDescartar, anotar, guarda]);

  /** Sem caminho (projeto novo) delega para salvarComo. Devolve o caminho gravado. */
  const salvarComo = useCallback(
    async (dados: string): Promise<string | null> => {
      const c = await backend.salvarComo(dados);
      if (c === null) return null;
      setEstado("aberto");
      setCaminho(c);
      anotar(c);
      guarda?.marcarSalvo();
      return c;
    },
    [backend, anotar, guarda],
  );

  const salvar = useCallback(
    async (dados: string): Promise<string | null> => {
      if (!caminho) return salvarComo(dados);
      await backend.salvar(caminho, dados);
      guarda?.marcarSalvo();
      return caminho;
    },
    [caminho, backend, guarda, salvarComo],
  );

  return { estado, caminho, recentes, novo, abrir, salvar, salvarComo };
}

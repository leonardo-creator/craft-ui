/**
 * Registro de comandos — a peça que tira o "engessado".
 *
 * Antes: cada Ribbon recebia um callback por botão (a da frente 04 tem 50+
 * props `onXxx`), então mudar a barra = mudar código. Agora o app registra
 * COMANDOS uma vez (id, rótulo, ícone, atalho, executar) e todas as
 * superfícies — barra de ferramentas, ribbon, paleta Ctrl+K, menu de contexto
 * e atalhos de teclado — só referenciam ids. Layout vira dado (persistível,
 * personalizável pelo usuário).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { NomeIcone } from "../base/icones";
import { alvoEditavel, casaAtalho, useCamadaModal } from "./atalhos";

// casaAtalho mora em atalhos.ts desde a Fase 1 (L01); re-exportada aqui para
// manter quem já importava do registro.
export { casaAtalho } from "./atalhos";

export interface Comando {
  id: string;
  rotulo: string;
  icone?: NomeIcone;
  /** Ex.: "Ctrl+Z", "Shift+B", "Del", "F5", "B". */
  atalho?: string;
  /** Texto do tooltip / linha da paleta. */
  descricao?: string;
  /** Categoria na paleta e na biblioteca de personalização. */
  categoria?: string;
  executar: () => void;
  habilitado?: boolean;
  /** Estado ligado (ferramenta ativa, grade visível...). */
  ativo?: boolean;
  /** Subcomandos opcionais: abrir este comando empilha um nível na paleta. */
  subcomandos?: Comando[];
  /** Tipos de seleção em que o comando é contextual (ex.: ["barra", "no"]). */
  contexto?: string[];
  /**
   * Escopo do atalho: "app" (padrão) não dispara com foco em campo editável
   * nem com diálogo modal aberto; "sempre" dispara mesmo em campo (mas
   * nunca com modal aberto). Ver comandos/atalhos.ts.
   */
  escopo?: "sempre" | "app";
  /** data-testid do botão (padrão: o próprio id). */
  testid?: string;
}

interface Ctx {
  comandos: Map<string, Comando>;
  executar: (id: string) => void;
  paletaAberta: boolean;
  abrirPaleta: (aberta: boolean) => void;
  recentes: string[];
}

const Contexto = createContext<Ctx | null>(null);

const CHAVE_RECENTES = "craft-ui:comandos:recentes";

export function lerArmazenado<T>(chave: string, padrao: T): T {
  try {
    const t = localStorage.getItem(chave);
    return t ? (JSON.parse(t) as T) : padrao;
  } catch {
    return padrao;
  }
}
export function gravarArmazenado(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* armazenamento indisponível: preferência só vale na sessão */
  }
}

export function ProvedorComandos({ comandos, children }: { comandos: Comando[]; children: ReactNode }) {
  const mapa = useMemo(() => new Map(comandos.map((c) => [c.id, c])), [comandos]);
  const ref = useRef(mapa);
  ref.current = mapa;
  const [paletaAberta, abrirPaleta] = useState(false);
  const [recentes, setRecentes] = useState<string[]>(() => lerArmazenado(CHAVE_RECENTES, []));
  const modalAberto = useCamadaModal();

  const executar = useCallback((id: string) => {
    const c = ref.current.get(id);
    if (!c || c.habilitado === false) return;
    c.executar();
    setRecentes((r) => {
      const n = [id, ...r.filter((x) => x !== id)].slice(0, 8);
      gravarArmazenado(CHAVE_RECENTES, n);
      return n;
    });
  }, []);

  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      // L01 — camada modal: com diálogo aberto o teclado é do diálogo.
      if (modalAberto) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        abrirPaleta((a) => !a);
        return;
      }
      const editavel = alvoEditavel(e.target);
      for (const c of ref.current.values()) {
        if (!c.atalho || !casaAtalho(c.atalho, e)) continue;
        // L01 — campo editável: o texto vem primeiro (Ctrl+Z desfaz o texto),
        // a menos que o comando declare escopo "sempre".
        if (editavel && c.escopo !== "sempre") return;
        e.preventDefault();
        executar(c.id);
        return;
      }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [executar, modalAberto]);

  const valor = useMemo(
    () => ({ comandos: mapa, executar, paletaAberta, abrirPaleta, recentes }),
    [mapa, executar, paletaAberta, recentes],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** Igual a useComandos, mas devolve null fora de <ProvedorComandos> (para quem também aceita itens soltos). */
export function useComandosOpcional(): Ctx | null {
  return useContext(Contexto);
}

export function useComandos(): Ctx {
  const c = useContext(Contexto);
  if (!c) throw new Error("@craft/ui: use <ProvedorComandos> em volta da barra/ribbon/paleta.");
  return c;
}

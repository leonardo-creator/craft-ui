/**
 * Escopo de teclado — quem escuta o quê, e quando.
 *
 * Duas regras acabam com os conflitos dos atalhos globais:
 *  1. CAMADA MODAL: com diálogo modal aberto o teclado é do diálogo — nenhum
 *     atalho global dispara (nem os de escopo "sempre"). Dialogo.tsx se
 *     registra aqui ao abrir; `useCamadaModal` observa o contador.
 *  2. CAMPO EDITÁVEL: com o foco em input/textarea/select/contenteditable,
 *     atalhos de escopo "app" (padrão) não disparam — o texto vem primeiro
 *     (Ctrl+Z dentro do campo desfaz o texto, não o modelo). Escopo
 *     "sempre" dispara mesmo em campo, mas respeita a camada modal.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";

/** "Ctrl+Shift+Z" casa com o evento? */
export function casaAtalho(atalho: string, e: KeyboardEvent): boolean {
  const partes = atalho.toLowerCase().split("+").map((p) => p.trim());
  const tecla = partes[partes.length - 1];
  const quer = new Set(partes.slice(0, -1));
  if (quer.has("ctrl") !== (e.ctrlKey || e.metaKey)) return false;
  if (quer.has("shift") !== e.shiftKey) return false;
  if (quer.has("alt") !== e.altKey) return false;
  const k = e.key.toLowerCase();
  const nomes: Record<string, string> = { del: "delete", esc: "escape", "espaço": " ", space: " " };
  return k === (nomes[tecla] ?? tecla);
}

/** O alvo do evento é um campo onde o usuário digita (input, textarea, select, [contenteditable=true])? */
export function alvoEditavel(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || typeof el.getAttribute !== "function") return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return el.getAttribute("contenteditable") === "true";
}

// ---- camada modal: contador de módulo, observável via hook ----

let camadasAbertas = 0;
const ouvintesCamada = new Set<() => void>();

/** Um diálogo modal aberto se registra aqui; o cleanup do efeito desregistra. */
export function registrarCamadaModal(): void {
  camadasAbertas++;
  for (const o of ouvintesCamada) o();
}
export function desregistrarCamadaModal(): void {
  camadasAbertas = Math.max(0, camadasAbertas - 1);
  for (const o of ouvintesCamada) o();
}

/** Há algum diálogo modal aberto? (componentes usam para desabilitar dicas de atalho etc.) */
export function useCamadaModal(): boolean {
  return useSyncExternalStore(
    (aoMudar) => {
      ouvintesCamada.add(aoMudar);
      return () => {
        ouvintesCamada.delete(aoMudar);
      };
    },
    () => camadasAbertas > 0,
    () => false,
  );
}

export interface OpcoesAtalho {
  /**
   * "app" (padrão): não dispara com foco em campo editável.
   * "sempre": dispara mesmo em campo — mas nunca com diálogo modal aberto.
   */
  escopo?: "sempre" | "app";
}

/** Atalho de teclado global que respeita a camada modal e o foco em campo editável. */
export function useAtalhoGlobal(atalho: string, executar: () => void, opts?: OpcoesAtalho) {
  const escopo = opts?.escopo ?? "app";
  // Guarda a ação atual sem re-registrar o listener a cada render.
  const acao = useRef(executar);
  acao.current = executar;
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (!casaAtalho(atalho, e)) return;
      if (camadasAbertas > 0) return; // modal aberto: o teclado é do diálogo
      if (escopo === "app" && alvoEditavel(e.target)) return; // campo: o texto vem primeiro
      e.preventDefault();
      acao.current();
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [atalho, escopo]);
}

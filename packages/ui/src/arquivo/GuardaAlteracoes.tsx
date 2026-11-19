/**
 * Guarda de alterações — o estado "sujo" que faltava para fechar o ciclo
 * novo/abrir/salvar. Um hook resolve as três frentes de perda:
 *  - fechar/recarregar a janela com mudanças: `beforeunload` com preventDefault;
 *  - título da aba/documento com "•" quando não gravado (como todo editor);
 *  - ação destrutiva (novo/abrir outro arquivo) só depois de confirmar —
 *    reutiliza o `Dialogo` em modo perigo: foco inicial em Cancelar, o botão
 *    "Descartar alterações" fica à direita e Enter sozinho não destrói nada.
 * O host renderiza `dialogo` (ou o componente de conveniência) na raiz.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Dialogo } from "../dialogo/Dialogo";

export type DecisaoPerda = "descartar" | "cancelar";

/** Contrato do hook — aceito também por `useArquivoProjeto` (composição). */
export interface Guarda {
  sujo: boolean;
  marcarSujo(): void;
  marcarSalvo(): void;
  confirmarPerda(): Promise<DecisaoPerda>;
  envolverAcao(acao: () => void): () => void;
}

export function useGuardaAlteracoes(opts: { tituloBase?: string } = {}) {
  const [sujo, setSujo] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const resolver = useRef<((d: DecisaoPerda) => void) | null>(null);
  // Cópia estável para callbacks que precisam do valor atual sem recriar.
  const sujoRef = useRef(sujo);
  sujoRef.current = sujo;

  const marcarSujo = useCallback(() => setSujo(true), []);
  const marcarSalvo = useCallback(() => setSujo(false), []);

  /**
   * Pergunta se pode descartar. Limpo resolve "descartar" na hora (nada a
   * perder, sem diálogo); sujo abre o diálogo perigoso e espera a decisão.
   */
  const confirmarPerda = useCallback((): Promise<DecisaoPerda> => {
    if (!sujoRef.current) return Promise.resolve("descartar");
    return new Promise<DecisaoPerda>((resolve) => {
      resolver.current?.("cancelar"); // diálogo anterior esquecido aberto
      resolver.current = resolve;
      setConfirmando(true);
    });
  }, []);

  const decidir = useCallback((d: DecisaoPerda) => {
    setConfirmando(false);
    resolver.current?.(d);
    resolver.current = null;
  }, []);

  /** Envolve ações que perdem o estado atual (novo, abrir, trocar de frente). */
  const envolverAcao = useCallback(
    (acao: () => void) =>
      () => {
        if (!sujoRef.current) {
          acao();
          return;
        }
        void confirmarPerda().then((d) => {
          if (d === "descartar") acao();
        });
      },
    [confirmarPerda],
  );

  // "• Título" na aba/janela enquanto houver mudança não gravada.
  useEffect(() => {
    if (opts.tituloBase === undefined) return;
    document.title = sujo ? `• ${opts.tituloBase}` : opts.tituloBase;
  }, [sujo, opts.tituloBase]);

  // Fechar/recarregar com mudanças: o navegador pergunta antes de sair.
  useEffect(() => {
    if (!sujo) return;
    const aoSair = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", aoSair);
    return () => window.removeEventListener("beforeunload", aoSair);
  }, [sujo]);

  const dialogo: ReactNode = (
    <Dialogo
      aberto={confirmando}
      perigo
      largura="p"
      titulo="Alterações não salvas"
      subtitulo="Há alterações que ainda não foram gravadas."
      onFechar={() => decidir("cancelar")}
      onConfirmar={() => decidir("descartar")}
      rotuloConfirmar="Descartar alterações"
      rotuloCancelar="Cancelar"
    >
      <p className="text-[12px] text-texto-2">Se continuar, as alterações não salvas serão perdidas.</p>
    </Dialogo>
  );

  return { sujo, marcarSujo, marcarSalvo, confirmarPerda, envolverAcao, dialogo };
}

/** Renderiza o diálogo gerenciado pelo hook (montar uma vez, na raiz do host). */
export function GuardaAlteracoes({ guarda }: { guarda: ReturnType<typeof useGuardaAlteracoes> }) {
  return <>{guarda.dialogo}</>;
}

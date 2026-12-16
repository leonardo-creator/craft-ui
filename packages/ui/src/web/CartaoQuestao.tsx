/**
 * CartaoQuestao — enunciado, alternativas A–E e correção na hora.
 * Visto em: enem-questions (question-answer, simulado-runner), intelectus
 * (questao-card, avaliacao-questao), flashcard (card-renderer).
 *
 * Teclado: A–E ou 1–5 marcam; Enter confirma. Depois de responder, a certa fica
 * verde e a marcada errada fica vermelha — com texto, não só cor.
 */
import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Icone } from "../base/icones";
import { letraPorTecla } from "./logica";

export interface Alternativa {
  letra: string;
  texto: ReactNode;
}

export function CartaoQuestao({
  cabecalho,
  enunciado,
  alternativas,
  correta,
  onResponder,
  explicacao,
  rodape,
}: {
  /** Ex.: "ENEM 2024 · Matemática · Questão 152" */
  cabecalho?: ReactNode;
  enunciado: ReactNode;
  alternativas: Alternativa[];
  /** Letra certa. Sem ela, o cartão só registra a escolha (modo simulado). */
  correta?: string;
  onResponder?: (letra: string, acertou: boolean | null) => void;
  explicacao?: ReactNode;
  rodape?: ReactNode;
}) {
  const [marcada, setMarcada] = useState<string | null>(null);
  const [respondida, setRespondida] = useState(false);
  const letras = alternativas.map((a) => a.letra);
  function confirmar() {
    if (!marcada || respondida) return;
    setRespondida(true);
    onResponder?.(marcada, correta ? marcada === correta : null);
  }
  function tecla(e: KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      return confirmar();
    }
    if (respondida || e.ctrlKey || e.metaKey || e.altKey) return;
    const l = letraPorTecla(e.key, letras);
    if (l) setMarcada(l);
  }
  const acertou = respondida && correta ? marcada === correta : null;
  return (
    <article onKeyDown={tecla} tabIndex={-1} className="border border-linha bg-painel outline-none">
      {cabecalho && <header className="border-b border-linha px-4 py-2 text-[11.5px] text-texto-2">{cabecalho}</header>}
      <div className="px-4 pt-4 text-[14px] leading-relaxed text-texto">{enunciado}</div>
      <div role="radiogroup" aria-label="Alternativas" className="space-y-1.5 p-4">
        {alternativas.map((a) => {
          const sel = marcada === a.letra;
          const certa = respondida && correta === a.letra;
          const errada = respondida && sel && correta && correta !== a.letra;
          const estilo = certa
            ? "border-sucesso bg-sucesso/10"
            : errada
              ? "border-erro bg-erro-suave"
              : sel
                ? "border-acento bg-acento-suave"
                : "border-linha hover:border-linha-forte hover:bg-painel-2";
          return (
            <button
              key={a.letra}
              type="button"
              role="radio"
              aria-checked={sel}
              disabled={respondida}
              onClick={() => setMarcada(a.letra)}
              className={`flex w-full items-start gap-3 border px-3 py-2 text-left text-[13px] disabled:cursor-default ${estilo}`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11.5px] font-semibold ${
                  certa ? "border-sucesso bg-sucesso text-white" : errada ? "border-erro bg-erro text-white" : sel ? "border-acento bg-acento text-white" : "border-linha-forte text-texto-2"
                }`}
              >
                {a.letra}
              </span>
              <span className="min-w-0 flex-1 pt-0.5 text-texto">{a.texto}</span>
              {certa && <span className="shrink-0 pt-0.5 text-[11.5px] font-semibold text-sucesso">Resposta certa</span>}
              {errada && <span className="shrink-0 pt-0.5 text-[11.5px] font-semibold text-erro">Sua resposta</span>}
            </button>
          );
        })}
      </div>
      {respondida && correta && (
        <div role="status" className={`mx-4 mb-4 border px-3 py-2.5 text-[12.5px] ${acertou ? "border-sucesso/40 bg-sucesso/10" : "border-erro/40 bg-erro-suave"}`}>
          <div className={`flex items-center gap-1.5 font-semibold ${acertou ? "text-sucesso" : "text-erro"}`}>
            <Icone nome={acertou ? "ok" : "alerta"} tamanho={15} />
            {acertou ? "Você acertou." : `Você marcou ${marcada}; a certa é ${correta}.`}
          </div>
          {explicacao && <div className="mt-1 text-texto-2">{explicacao}</div>}
        </div>
      )}
      <footer className="flex items-center justify-between gap-2 border-t border-linha bg-painel-2 px-4 py-2.5">
        <span className="text-[11px] text-texto-3">
          <kbd>A</kbd>–<kbd>{letras[letras.length - 1]}</kbd> marcam · <kbd>Enter</kbd> confirma
        </span>
        {rodape ?? (
          <button
            type="button"
            onClick={confirmar}
            disabled={!marcada || respondida}
            className="h-7 border border-acento bg-acento px-3 text-[12px] font-semibold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {respondida ? "Respondida" : "Responder"}
          </button>
        )}
      </footer>
    </article>
  );
}

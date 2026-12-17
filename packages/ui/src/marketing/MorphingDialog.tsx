"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export interface MorphingDialogProps {
  titulo: string;
  subtitulo?: string;
  tag?: string;
  resumo: string;
  detalhe: ReactNode;
  className?: string;
  "data-testid"?: string;
}

const KEYFRAMES =
  "@keyframes cr-morphing-dialog-in{from{opacity:0;transform:translateY(10px) scale(0.95)}to{opacity:1;transform:translateY(0) scale(1)}}" +
  "@keyframes cr-morphing-backdrop-in{from{opacity:0}to{opacity:1}}" +
  "@media (prefers-reduced-motion:reduce){.cr-morphing-dialog-painel,.cr-morphing-dialog-backdrop{animation:none!important}}";

export function MorphingDialog({
  titulo,
  subtitulo,
  tag,
  resumo,
  detalhe,
  className = "",
  "data-testid": dataTestId,
}: MorphingDialogProps) {
  const reduzido = useMovimentoReduzido();
  const [aberto, setAberto] = useState(false);
  const idTitulo = useId();
  const idResumo = useId();
  const gatilhoRef = useRef<HTMLButtonElement>(null);
  const dialogoRef = useRef<HTMLDivElement>(null);

  function fechar() {
    setAberto(false);
    gatilhoRef.current?.focus();
  }

  useEffect(() => {
    if (!aberto) return;
    dialogoRef.current?.focus();
    const aoTeclar = (evento: globalThis.KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        setAberto(false);
        gatilhoRef.current?.focus();
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  function aoClicarFundo(evento: MouseEvent<HTMLDivElement>) {
    if (evento.target === evento.currentTarget) fechar();
  }

  const estiloPainel: CSSProperties | undefined = reduzido
    ? undefined
    : {
        animationName: "cr-morphing-dialog-in",
        animationDuration: "var(--cr-dur-lenta)",
        animationTimingFunction: "var(--cr-ease-spring-gentle)",
        animationFillMode: "both",
      };

  const estiloFundo: CSSProperties | undefined = reduzido
    ? undefined
    : {
        animationName: "cr-morphing-backdrop-in",
        animationDuration: "var(--cr-dur-lenta)",
        animationTimingFunction: "var(--cr-ease-out)",
        animationFillMode: "both",
      };

  return (
    <div
      data-testid={dataTestId}
      data-morphing-dialog-estado={aberto ? "aberto" : "fechado"}
      data-motion={reduzido ? "reduzido" : undefined}
      className={`relative min-w-0 max-w-full ${className}`}
    >
      <button
        ref={gatilhoRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={() => setAberto(true)}
        data-morphing-dialog-gatilho=""
        data-motion={reduzido ? "reduzido" : undefined}
        className="group relative flex w-full min-w-0 max-w-full flex-col gap-1.5 overflow-hidden rounded-2xl border border-linha bg-painel p-4 text-left text-texto transition-[border-color,transform] duration-[var(--cr-dur-lenta)] ease-[var(--cr-ease-spring-gentle)] hover:border-acento-borda motion-reduce:transform-none motion-reduce:transition-none"
      >
        {tag && (
          <span className="inline-flex w-fit max-w-full truncate rounded-full border border-acento-borda bg-acento-suave px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-acento">
            {tag}
          </span>
        )}
        <span className="block min-w-0 max-w-full truncate text-[14px] font-semibold text-texto">{titulo}</span>
        {subtitulo && (
          <span className="block min-w-0 max-w-full text-[12px] text-texto-3">{subtitulo}</span>
        )}
        <span className="block min-w-0 max-w-full text-[12.5px] leading-relaxed text-texto-2">{resumo}</span>
        <span
          aria-hidden="true"
          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-acento transition-transform duration-[var(--cr-dur-lenta)] ease-[var(--cr-ease-spring-gentle)] group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
        >
          Expandir <span aria-hidden="true">→</span>
        </span>
      </button>

      {aberto && (
        <div data-morphing-dialog-overlay="" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <style>{KEYFRAMES}</style>
          <div
            aria-hidden="true"
            data-morphing-dialog-backdrop=""
            onClick={aoClicarFundo}
            className="cr-morphing-dialog-backdrop absolute inset-0 bg-fundo/70 backdrop-blur-md"
            style={estiloFundo}
          />
          <div
            ref={dialogoRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={idTitulo}
            aria-describedby={idResumo}
            tabIndex={-1}
            data-morphing-dialog="aberto"
            data-motion={reduzido ? "reduzido" : undefined}
            onClick={(evento) => evento.stopPropagation()}
            style={estiloPainel}
            className="cr-morphing-dialog-painel relative z-10 max-h-[88vh] w-full min-w-0 max-w-lg overflow-y-auto rounded-2xl border border-linha bg-painel p-5 text-texto outline-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {tag && (
                  <span className="mb-1.5 inline-flex max-w-full truncate rounded-full border border-acento-borda bg-acento-suave px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-acento">
                    {tag}
                  </span>
                )}
                <h2 id={idTitulo} className="min-w-0 break-words text-[17px] font-semibold text-texto">
                  {titulo}
                </h2>
                {subtitulo && (
                  <p className="mt-0.5 min-w-0 break-words text-[12.5px] text-texto-3">{subtitulo}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Fechar"
                onClick={fechar}
                className="shrink-0 rounded-lg border border-linha px-2 py-1 text-[12px] font-medium text-texto-2 transition-colors duration-[var(--cr-dur-micro)] ease-[var(--cr-ease-out)] hover:border-acento-borda hover:bg-acento-suave hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento motion-reduce:transition-none"
              >
                ✕
              </button>
            </div>
            <p id={idResumo} className="mt-3 min-w-0 break-words text-[12.5px] leading-relaxed text-texto-2">
              {resumo}
            </p>
            <div className="mt-4 min-w-0 border-t border-linha pt-4 text-[12.5px] leading-relaxed text-texto">
              {detalhe}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

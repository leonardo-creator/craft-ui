"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface MorphingCardProps {
  titulo: ReactNode;
  resumo?: ReactNode;
  detalhe: ReactNode;
  icone?: ReactNode;
  abertoInicial?: boolean;
  onAbrirChange?: (aberto: boolean) => void;
  className?: string;
  "data-testid"?: string;
}

export function MorphingCard({
  titulo,
  resumo,
  detalhe,
  icone,
  abertoInicial = false,
  onAbrirChange,
  className = "",
  "data-testid": dataTestId,
}: MorphingCardProps) {
  const [aberto, setAberto] = useState(abertoInicial);
  const idDetalhe = useId();
  const gatilhoRef = useRef<HTMLButtonElement>(null);
  const detalheRef = useRef<HTMLDivElement>(null);

  function definir(novo: boolean) {
    setAberto(novo);
    onAbrirChange?.(novo);
  }

  useEffect(() => {
    if (aberto) detalheRef.current?.focus();
  }, [aberto]);

  function aoTeclar(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key === "Escape" && aberto) {
      evento.stopPropagation();
      definir(false);
      gatilhoRef.current?.focus();
    }
  }

  const rotuloDetalhe = typeof titulo === "string" ? `Detalhes de ${titulo}` : "Detalhes";

  return (
    <div
      onKeyDown={aoTeclar}
      data-testid={dataTestId}
      data-aberto={aberto ? "true" : "false"}
      className={`overflow-hidden border border-linha bg-painel transition-[border-color,box-shadow] duration-[var(--cr-dur-lenta)] ease-[var(--cr-ease-out)] hover:border-acento-borda motion-reduce:transition-none ${className}`}
    >
      <button
        ref={gatilhoRef}
        type="button"
        aria-expanded={aberto}
        aria-controls={idDetalhe}
        onClick={() => definir(!aberto)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-[var(--cr-dur-lenta)] ease-[var(--cr-ease-out)] hover:bg-acento-suave motion-reduce:transition-none"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {icone && <span className="shrink-0 text-acento">{icone}</span>}
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-texto">{titulo}</span>
            {resumo && <span className="mt-0.5 block text-[12px] text-texto-2">{resumo}</span>}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`shrink-0 text-texto-3 transition-transform duration-[var(--cr-dur-lenta)] ease-[var(--cr-ease-out)] motion-reduce:transition-none ${
            aberto ? "rotate-180" : ""
          }`}
        >
          ▾
        </span>
      </button>
      <div
        id={idDetalhe}
        ref={detalheRef}
        tabIndex={-1}
        role="region"
        aria-label={rotuloDetalhe}
        aria-hidden={!aberto}
        inert={aberto ? undefined : true}
        data-detalhe=""
        data-aberto={aberto ? "true" : "false"}
        className={`grid outline-none transition-[grid-template-rows,opacity] duration-[var(--cr-dur-lenta)] ease-[var(--cr-ease-out)] motion-reduce:transition-none ${
          aberto ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-linha px-4 py-3 text-[12.5px] leading-relaxed text-texto-2">
            {detalhe}
          </div>
        </div>
      </div>
    </div>
  );
}
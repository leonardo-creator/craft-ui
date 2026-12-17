"use client";

import { useEffect, type ReactNode } from "react";
import { Icone, type NomeIcone } from "../../base/icones";

export interface AcaoBarraFlutuante {
  id: string;
  rotulo: ReactNode;
  icone?: NomeIcone;
  aoExecutar: () => void;
  perigo?: boolean;
  desabilitada?: boolean;
}

export interface BarraAcoesFlutuanteProps {
  contagem: number;
  acoes: AcaoBarraFlutuante[];
  aoLimpar?: () => void;
  rotulo?: string;
  rotuloSelecao?: (contagem: number) => string;
  className?: string;
  "data-testid"?: string;
}

const selecaoPadrao = (contagem: number) => `${contagem} ${contagem === 1 ? "selecionado" : "selecionados"}`;

export function BarraAcoesFlutuante({
  contagem,
  acoes,
  aoLimpar,
  rotulo = "Ações da seleção",
  rotuloSelecao = selecaoPadrao,
  className = "",
  "data-testid": dataTestId,
}: BarraAcoesFlutuanteProps) {
  const visivel = contagem > 0;

  useEffect(() => {
    if (!visivel || !aoLimpar) return;
    function aoTeclar(e: globalThis.KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      aoLimpar?.();
    }
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [visivel, aoLimpar]);

  if (!visivel) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex justify-center px-3">
      <div
        role="toolbar"
        aria-label={rotulo}
        data-testid={dataTestId}
        className={`pointer-events-auto flex max-w-full flex-wrap items-center gap-1.5 rounded-lg border border-linha-forte bg-painel px-3 py-2 text-[12px] text-texto shadow-flutuante transition-[opacity,transform] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none starting:translate-y-2 starting:opacity-0 ${className}`}
      >
        <span className="flex items-center gap-1.5 px-1 font-medium tabular-nums text-texto">{rotuloSelecao(contagem)}</span>
        <span aria-hidden="true" className="mx-1 h-4 w-px bg-linha" />
        {acoes.map((acao) => (
          <button
            key={acao.id}
            type="button"
            disabled={acao.desabilitada}
            onClick={acao.aoExecutar}
            className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[12px] transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-45 ${
              acao.perigo
                ? "border-erro/50 bg-erro-suave text-erro hover:border-erro"
                : "border-linha-forte bg-painel text-texto hover:border-acento-borda hover:bg-acento-suave"
            }`}
          >
            {acao.icone && <Icone nome={acao.icone} tamanho={14} />}
            {acao.rotulo}
          </button>
        ))}
        {aoLimpar && (
          <button
            type="button"
            onClick={aoLimpar}
            aria-label="Limpar seleção"
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-texto-2 transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:bg-painel-2 hover:text-texto"
          >
            <Icone nome="fechar" tamanho={13} />
            Limpar seleção
          </button>
        )}
      </div>
    </div>
  );
}
"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icone } from "../../base/icones";

export type EstadoEtapa = "concluido" | "atual" | "pendente" | "erro";

export interface EtapaStepper {
  id: string;
  rotulo: ReactNode;
  descricao?: ReactNode;
  estado?: EstadoEtapa;
  desabilitada?: boolean;
}

export interface StepperProps {
  etapas: EtapaStepper[];
  estadoAtual?: string;
  orientacao?: "horizontal" | "vertical";
  navegavel?: boolean;
  onEtapa?: (id: string) => void;
  rotulo?: string;
  className?: string;
  "data-testid"?: string;
}

const CORES: Record<EstadoEtapa, string> = {
  concluido: "border-sucesso bg-sucesso text-white",
  atual: "border-acento bg-acento text-white",
  pendente: "border-linha-forte bg-painel text-texto-3",
  erro: "border-erro bg-erro text-white",
};

export function Stepper({
  etapas,
  estadoAtual,
  orientacao = "horizontal",
  navegavel = true,
  onEtapa,
  rotulo = "Etapas",
  className = "",
  "data-testid": dataTestId,
}: StepperProps) {
  const total = etapas.length;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const encontrado = estadoAtual ? etapas.findIndex((etapa) => etapa.id === estadoAtual) : 0;
  const indiceAtual = Math.max(0, encontrado);
  const podeNavegar = navegavel && Boolean(onEtapa);

  function estadoDaEtapa(etapa: EtapaStepper, indice: number): EstadoEtapa {
    if (etapa.estado) return etapa.estado;
    if (indice < indiceAtual) return "concluido";
    if (indice === indiceAtual) return "atual";
    return "pendente";
  }
  function teclasEtapa(e: KeyboardEvent<HTMLButtonElement>, indice: number) {
    if (!podeNavegar || total === 0) return;
    let alvo = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") alvo = (indice + 1) % total;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") alvo = (indice - 1 + total) % total;
    else if (e.key === "Home") alvo = 0;
    else if (e.key === "End") alvo = total - 1;
    else return;
    e.preventDefault();
    const passo = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
    let tentativas = 0;
    while (etapas[alvo]?.desabilitada && tentativas < total) {
      alvo = (alvo + passo + total) % total;
      tentativas++;
    }
    const etapa = etapas[alvo];
    if (!etapa || etapa.desabilitada) return;
    onEtapa?.(etapa.id);
    refs.current[alvo]?.focus();
  }

  return (
    <ol
      aria-label={rotulo}
      data-testid={dataTestId}
      className={`list-none p-0 ${
        orientacao === "vertical" ? "flex flex-col gap-3" : "flex w-full items-center gap-2"
      } ${className}`}
    >
      {etapas.map((etapa, indice) => {
        const estado = estadoDaEtapa(etapa, indice);
        const ultima = indice === total - 1;
        const conteudo = (
          <>
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums ${CORES[estado]}`}
              aria-hidden="true"
            >
              {estado === "concluido" ? (
                <Icone nome="ok" tamanho={13} />
              ) : estado === "erro" ? (
                <Icone nome="alerta" tamanho={13} />
              ) : (
                <span>{indice + 1}</span>
              )}
            </span>
            <span className="flex min-w-0 flex-col">
              <span
                className={`truncate text-[12px] ${
                  estado === "atual"
                    ? "font-semibold text-texto"
                    : estado === "erro"
                      ? "text-erro"
                      : estado === "pendente"
                        ? "text-texto-2"
                        : "text-texto"
                }`}
              >
                {etapa.rotulo}
              </span>
              {etapa.descricao && <span className="truncate text-[11px] text-texto-3">{etapa.descricao}</span>}
            </span>
          </>
        );        return (
          <li
            key={etapa.id}
            data-estado={estado}
            aria-current={estado === "atual" ? "step" : undefined}
            className={`flex items-center gap-2 ${orientacao === "horizontal" ? "min-w-0 flex-1" : ""}`}
          >
            {podeNavegar ? (
              <button
                ref={(elemento) => {
                  refs.current[indice] = elemento;
                }}
                type="button"
                disabled={etapa.desabilitada}
                aria-current={estado === "atual" ? "step" : undefined}
                onClick={() => onEtapa?.(etapa.id)}
                onKeyDown={(e) => teclasEtapa(e, indice)}
                className="inline-flex min-w-0 items-center gap-2 rounded-md px-1 py-0.5 text-left outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:bg-acento-suave disabled:cursor-not-allowed disabled:opacity-45"
              >
                {conteudo}
              </button>
            ) : (
              <span className="inline-flex min-w-0 items-center gap-2 px-1 py-0.5">{conteudo}</span>
            )}
            {!ultima && (
              <span
                aria-hidden="true"
                className={orientacao === "horizontal" ? "h-px min-w-4 flex-1 bg-linha" : "ml-3 h-4 w-px bg-linha"}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
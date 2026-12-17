"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icone, type NomeIcone } from "../../base/icones";

export interface OpcaoSegmentada<T extends string> {
  valor: T;
  rotulo: ReactNode;
  icone?: NomeIcone;
  titulo?: string;
  desabilitada?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  valor: T;
  opcoes: OpcaoSegmentada<T>[];
  onChange: (valor: T) => void;
  tamanho?: "p" | "m" | "g";
  rotulo?: string;
  className?: string;
  "data-testid"?: string;
}

const TAMANHOS: Record<"p" | "m" | "g", string> = {
  p: "h-6 px-2 text-[11px]",
  m: "h-8 px-2.5 text-[12px]",
  g: "h-9 px-3 text-[13px]",
};

export function SegmentedControl<T extends string>({
  valor,
  opcoes,
  onChange,
  tamanho = "m",
  rotulo,
  className = "",
  "data-testid": dataTestId,
}: SegmentedControlProps<T>) {
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  const total = opcoes.length;
  const indiceAtivo = Math.max(
    0,
    opcoes.findIndex((opcao) => opcao.valor === valor),
  );

  function selecionar(indice: number) {
    const opcao = opcoes[indice];
    if (!opcao || opcao.desabilitada) return;
    onChange(opcao.valor);
    botoes.current[indice]?.focus();
  }

  function teclas(e: KeyboardEvent<HTMLDivElement>) {
    if (total === 0) return;
    let indice = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") indice = (indiceAtivo + 1) % total;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") indice = (indiceAtivo - 1 + total) % total;
    else if (e.key === "Home") indice = 0;
    else if (e.key === "End") indice = total - 1;
    else return;
    e.preventDefault();
    let tentativas = 0;
    while (opcoes[indice]?.desabilitada && tentativas < total) {
      indice = (indice + 1) % total;
      tentativas++;
    }
    selecionar(indice);
  }
  return (
    <div
      role="radiogroup"
      aria-label={rotulo}
      data-testid={dataTestId}
      onKeyDown={teclas}
      className={`relative inline-grid rounded-lg border border-linha-forte bg-painel-2 p-0.5 ${className}`}
      style={{ gridTemplateColumns: `repeat(${Math.max(total, 1)}, minmax(0, 1fr))` }}
    >
      {total > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 rounded-md border border-acento-borda bg-painel shadow-sm transition-transform duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none"
          style={{ width: `calc((100% - 4px) / ${total})`, transform: `translateX(${indiceAtivo * 100}%)` }}
        />
      )}
      {opcoes.map((opcao, indice) => {
        const selecionada = opcao.valor === valor;
        return (
          <button
            key={opcao.valor}
            ref={(elemento) => {
              botoes.current[indice] = elemento;
            }}
            type="button"
            role="radio"
            aria-checked={selecionada}
            disabled={opcao.desabilitada}
            tabIndex={selecionada ? 0 : -1}
            title={opcao.titulo}
            onClick={() => selecionar(indice)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-45 ${TAMANHOS[tamanho]} ${
              selecionada ? "text-texto" : "text-texto-2 hover:text-texto"
            }`}
          >
            {opcao.icone && <Icone nome={opcao.icone} tamanho={tamanho === "g" ? 16 : 14} />}
            {opcao.rotulo}
          </button>
        );
      })}
    </div>
  );
}
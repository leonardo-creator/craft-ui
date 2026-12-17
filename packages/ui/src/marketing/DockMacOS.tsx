"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export interface DockMacOSItem {
  id: string;
  rotulo: string;
  icone: ReactNode;
  ativo?: boolean;
  onClick?: () => void;
  href?: string;
}

export interface DockMacOSProps {
  itens: DockMacOSItem[];
  rotulo?: string;
  className?: string;
  "data-testid"?: string;
}

export function DockMacOS({
  itens,
  rotulo = "Dock de aplicativos",
  className = "",
  "data-testid": dataTestId,
}: DockMacOSProps) {
  const reduzido = useMovimentoReduzido();
  const refs = useRef<Array<HTMLElement | null>>([]);

  function aoMover(evento: PointerEvent<HTMLDivElement>) {
    if (reduzido) return;
    itens.forEach((_, indice) => {
      const elemento = refs.current[indice];
      if (!elemento) return;
      const caixa = elemento.getBoundingClientRect();
      if (caixa.width === 0) return;
      const centro = caixa.left + caixa.width / 2;
      const distancia = Math.abs(evento.clientX - centro);
      const proximidade = Math.max(0, 1 - distancia / (caixa.width * 2.4));
      const escala = 1 + proximidade * 0.42;
      const elevacao = proximidade * 6;
      elemento.style.transform = `translateY(-${elevacao.toFixed(2)}px) scale(${escala.toFixed(3)})`;
    });
  }

  function aoSair() {
    itens.forEach((_, indice) => {
      const elemento = refs.current[indice];
      if (elemento) elemento.style.transform = "";
    });
  }

  const classesItem =
    "group relative flex min-w-0 flex-col items-center gap-0.5 rounded-xl border border-transparent p-1.5 text-texto-2 transition-[transform,border-color,background-color,color] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-spring-gentle)] hover:border-acento-borda hover:bg-acento-suave hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento motion-reduce:transform-none motion-reduce:transition-none";

  return (
    <div
      role="toolbar"
      aria-label={rotulo}
      aria-orientation="horizontal"
      data-testid={dataTestId}
      data-dock-macos={reduzido ? "estatico" : "ativo"}
      data-motion={reduzido ? "reduzido" : undefined}
      onPointerMove={aoMover}
      onPointerLeave={aoSair}
      className={`inline-flex max-w-full min-w-0 items-end gap-1.5 rounded-2xl border border-linha bg-painel/80 px-3 py-2 backdrop-blur-md ${className}`}
    >
      {itens.map((item, indice) => {
        const conteudo = (
          <>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-linha bg-painel text-texto">
              {item.icone}
            </span>
            {item.ativo ? (
              <span aria-hidden="true" data-dock-ativo="true" className="block h-1 w-1 rounded-full bg-acento" />
            ) : (
              <span aria-hidden="true" className="h-1 w-1" />
            )}
            <span
              role="tooltip"
              aria-hidden="true"
              data-dock-tooltip=""
              className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-linha bg-painel px-2 py-1 text-[11px] font-medium text-texto opacity-0 transition-opacity duration-[var(--cr-dur-micro)] ease-[var(--cr-ease-out)] group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
            >
              {item.rotulo}
            </span>
          </>
        );

        return (
          <div key={item.id} className="relative flex min-w-0 shrink-0 flex-col items-center">
            {item.href ? (
              <a
                ref={(elemento) => {
                  refs.current[indice] = elemento;
                }}
                href={item.href}
                aria-label={item.rotulo}
                onClick={item.onClick}
                data-dock-item={item.id}
                className={classesItem}
              >
                {conteudo}
              </a>
            ) : (
              <button
                ref={(elemento) => {
                  refs.current[indice] = elemento;
                }}
                type="button"
                aria-label={item.rotulo}
                onClick={item.onClick}
                data-dock-item={item.id}
                className={classesItem}
              >
                {conteudo}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

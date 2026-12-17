"use client";

import type { HTMLAttributes, PointerEvent, ReactNode } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export interface SpotlightCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  children?: ReactNode;
  raio?: number;
  className?: string;
  "data-testid"?: string;
}

export function SpotlightCard({
  children,
  raio = 260,
  className = "",
  onPointerMove,
  ...resto
}: SpotlightCardProps) {
  const reduzido = useMovimentoReduzido();

  function aoMover(evento: PointerEvent<HTMLDivElement>) {
    onPointerMove?.(evento);
    if (reduzido) return;
    const caixa = evento.currentTarget.getBoundingClientRect();
    evento.currentTarget.style.setProperty("--x", `${evento.clientX - caixa.left}px`);
    evento.currentTarget.style.setProperty("--y", `${evento.clientY - caixa.top}px`);
  }

  return (
    <div
      {...resto}
      onPointerMove={aoMover}
      data-spotlight-card=""
      data-motion={reduzido ? "reduzido" : undefined}
      className={`group relative overflow-hidden border border-linha bg-painel p-4 text-texto transition-colors duration-[var(--cr-dur-lenta)] ease-[var(--cr-ease-out)] hover:border-acento-borda motion-reduce:transition-none ${className}`}
    >
      {!reduzido && (
        <div
          aria-hidden="true"
          data-spotlight-glow=""
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-[var(--cr-dur-lenta)] ease-[var(--cr-ease-out)] group-hover:opacity-100 motion-reduce:hidden"
          style={{
            backgroundImage: `radial-gradient(${raio}px circle at var(--x, 50%) var(--y, 50%), color-mix(in oklch, var(--cr-acento) 20%, transparent), transparent 70%)`,
          }}
        />
      )}
      <div className="relative">{children}</div>
    </div>
  );
}
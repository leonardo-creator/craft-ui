"use client";

import type { CSSProperties } from "react";

export interface IndicadorAbaDeslizanteProps {
  /** Índice da aba ativa (0-based). Valores fora da faixa são limitados. */
  indice: number;
  /** Quantidade total de abas igualmente distribuídas. */
  total: number;
  className?: string;
  style?: CSSProperties;
}

export function IndicadorAbaDeslizante({
  indice,
  total,
  className = "",
  style,
}: IndicadorAbaDeslizanteProps) {
  if (!Number.isFinite(total) || total <= 0) return null;

  const i = Math.max(0, Math.min(total - 1, Math.trunc(indice)));
  const largura = 100 / total;

  return (
    <span
      aria-hidden="true"
      data-indicador-aba=""
      data-indice={i}
      className={`pointer-events-none absolute bottom-0 left-0 h-0.5 bg-acento transition-transform duration-[var(--cr-dur-base)] ease-[var(--cr-ease-spring-snappy)] motion-reduce:transition-none ${className}`}
      style={{
        width: `${largura}%`,
        transform: `translateX(${i * 100}%)`,
        ...style,
      }}
    />
  );
}
"use client";

import type { HTMLAttributes, ReactNode } from "react";

export interface BentoGridProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  className?: string;
  "data-testid"?: string;
}

export function BentoGrid({ children, className = "", ...resto }: BentoGridProps) {
  return (
    <div
      {...resto}
      data-bento-grid=""
      className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 ${className}`}
    >
      {children}
    </div>
  );
}

export interface BentoCardProps {
  titulo?: ReactNode;
  descricao?: ReactNode;
  icone?: ReactNode;
  children?: ReactNode;
  colSpan?: 1 | 2 | 3;
  rowSpan?: 1 | 2;
  interativo?: boolean;
  onClick?: () => void;
  className?: string;
  "data-testid"?: string;
}

const COL_SPAN: Record<1 | 2 | 3, string> = {
  1: "",
  2: "sm:col-span-2",
  3: "sm:col-span-2 lg:col-span-3",
};

const ROW_SPAN: Record<1 | 2, string> = {
  1: "",
  2: "row-span-2",
};

export function BentoCard({
  titulo,
  descricao,
  icone,
  children,
  colSpan = 1,
  rowSpan = 1,
  interativo = true,
  onClick,
  className = "",
  "data-testid": dataTestId,
}: BentoCardProps) {
  const Tag = onClick ? "button" : "article";
  const classes = `group relative min-w-0 overflow-hidden border border-linha bg-painel p-4 text-left ${
    interativo
      ? "transition-[border-color,background-color,transform] duration-[var(--cr-dur-lenta)] ease-[var(--cr-ease-out)] hover:-translate-y-0.5 hover:border-acento-borda hover:bg-painel-2 motion-reduce:transform-none motion-reduce:transition-none"
      : ""
  } ${COL_SPAN[colSpan]} ${ROW_SPAN[rowSpan]} ${className}`;

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      data-testid={dataTestId}
      data-col-span={colSpan}
      data-row-span={rowSpan}
      data-interativo={interativo ? "true" : "false"}
      className={classes}
    >
      {(icone || titulo) && (
        <div className="mb-2 flex items-center gap-2">
          {icone && <span className="shrink-0 text-acento">{icone}</span>}
          {titulo && <h3 className="text-[14px] font-semibold text-texto">{titulo}</h3>}
        </div>
      )}
      {descricao && <p className="text-[12.5px] leading-relaxed text-texto-2">{descricao}</p>}
      {children && <div className="mt-3 text-[12px] text-texto-2">{children}</div>}
    </Tag>
  );
}
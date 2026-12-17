"use client";

import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export type VarianteMagnetic = "primario" | "secundario" | "vidro";

export interface MagneticButtonProps {
  children?: ReactNode;
  variante?: VarianteMagnetic;
  intensidade?: number;
  onClick?: () => void;
  href?: string;
  className?: string;
  "data-testid"?: string;
}

const VARIANTES: Record<VarianteMagnetic, string> = {
  primario: "border border-transparent bg-acento text-acento-texto hover:opacity-90",
  secundario: "border border-linha-forte bg-painel text-texto hover:border-acento-borda hover:bg-painel-2",
  vidro: "border border-linha bg-painel/75 text-texto backdrop-blur-md hover:border-acento-borda",
};

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

function limiteEspelho(valor: number, metade: number): number {
  if (metade <= 0) return 0;
  return limitar(valor / metade, -1, 1);
}

export function MagneticButton({
  children,
  variante = "primario",
  intensidade = 12,
  onClick,
  href,
  className = "",
  "data-testid": dataTestId,
}: MagneticButtonProps) {
  const reduzido = useMovimentoReduzido();
  const deslocamento = limitar(intensidade, 0, 40);

  function aoMover(evento: PointerEvent<HTMLElement>) {
    if (reduzido) return;
    const caixa = evento.currentTarget.getBoundingClientRect();
    if (caixa.width === 0 || caixa.height === 0) return;
    const relX = limiteEspelho(evento.clientX - (caixa.left + caixa.width / 2), caixa.width / 2);
    const relY = limiteEspelho(evento.clientY - (caixa.top + caixa.height / 2), caixa.height / 2);
    evento.currentTarget.style.setProperty("--cr-magnet-x", `${(relX * deslocamento).toFixed(2)}px`);
    evento.currentTarget.style.setProperty("--cr-magnet-y", `${(relY * deslocamento).toFixed(2)}px`);
  }

  function aoSair(evento: PointerEvent<HTMLElement>) {
    evento.currentTarget.style.setProperty("--cr-magnet-x", "0px");
    evento.currentTarget.style.setProperty("--cr-magnet-y", "0px");
  }

  const classes = `inline-flex min-h-10 min-w-0 max-w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold transition-[transform,border-color,background-color,opacity] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-spring-gentle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento motion-reduce:transition-none motion-reduce:transform-none ${VARIANTES[variante]} ${className}`;

  const estilo: CSSProperties | undefined = reduzido
    ? undefined
    : {
        transform: "translate3d(var(--cr-magnet-x, 0px), var(--cr-magnet-y, 0px), 0)",
        transitionProperty: "transform, border-color, background-color, opacity",
        transitionDuration: "var(--cr-dur-base)",
        transitionTimingFunction: "var(--cr-ease-spring-gentle)",
      };

  const atributos = {
    "data-magnetic-button": reduzido ? "estatico" : "ativo",
    "data-variante": variante,
    "data-motion": reduzido ? "reduzido" : undefined,
    "data-testid": dataTestId,
  };

  if (href) {
    return (
      <a
        {...atributos}
        href={href}
        onClick={onClick}
        onPointerMove={aoMover}
        onPointerLeave={aoSair}
        style={estilo}
        className={classes}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      {...atributos}
      type="button"
      onClick={onClick}
      onPointerMove={aoMover}
      onPointerLeave={aoSair}
      style={estilo}
      className={classes}
    >
      {children}
    </button>
  );
}

export interface ShimmerButtonProps {
  children?: ReactNode;
  onClick?: () => void;
  href?: string;
  className?: string;
  "data-testid"?: string;
}

const SHIMMER_KEYFRAMES =
  "@keyframes cr-shimmer{0%{transform:translateX(-160%) skewX(-14deg)}55%,100%{transform:translateX(460%) skewX(-14deg)}}" +
  "@media (prefers-reduced-motion:reduce){.cr-shimmer-feixe{animation:none!important}}";

export function ShimmerButton({
  children,
  onClick,
  href,
  className = "",
  "data-testid": dataTestId,
}: ShimmerButtonProps) {
  const reduzido = useMovimentoReduzido();

  const classes = `group relative inline-flex min-h-10 min-w-0 max-w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-transparent bg-acento px-4 py-2 text-[13px] font-semibold text-acento-texto transition-[opacity,transform] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento motion-reduce:transition-none ${className}`;

  const conteudo = (
    <>
      <span
        aria-hidden="true"
        data-shimmer-highlight=""
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent, color-mix(in oklch, var(--cr-acento-texto) 72%, transparent), transparent)",
        }}
      />
      {!reduzido && (
        <span
          aria-hidden="true"
          data-shimmer-feixe=""
          className="cr-shimmer-feixe pointer-events-none absolute inset-y-0 left-0 w-1/3"
          style={{
            background:
              "linear-gradient(90deg, transparent, color-mix(in oklch, var(--cr-acento-texto) 52%, transparent), transparent)",
            animationName: "cr-shimmer",
            animationDuration: "2.8s",
            animationTimingFunction: "linear",
            animationIterationCount: "infinite",
            animationDelay: "0.4s",
          }}
        />
      )}
      <span className="relative z-10 min-w-0 truncate">{children}</span>
    </>
  );

  const atributos = {
    "data-shimmer-button": reduzido ? "estatico" : "animado",
    "data-motion": reduzido ? "reduzido" : undefined,
    "data-testid": dataTestId,
  };

  if (href) {
    return (
      <a {...atributos} href={href} onClick={onClick} className={classes}>
        <style>{SHIMMER_KEYFRAMES}</style>
        {conteudo}
      </a>
    );
  }

  return (
    <button {...atributos} type="button" onClick={onClick} className={classes}>
      <style>{SHIMMER_KEYFRAMES}</style>
      {conteudo}
    </button>
  );
}

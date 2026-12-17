"use client";

import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export interface TiltCardProps {
  children?: ReactNode;
  anguloMax?: number;
  brilho?: boolean;
  className?: string;
  "data-testid"?: string;
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

export function TiltCard({
  children,
  anguloMax = 10,
  brilho = true,
  className = "",
  "data-testid": dataTestId,
}: TiltCardProps) {
  const reduzido = useMovimentoReduzido();
  const maximo = limitar(anguloMax, 0, 30);

  function aoMover(evento: PointerEvent<HTMLDivElement>) {
    if (reduzido) return;
    const caixa = evento.currentTarget.getBoundingClientRect();
    if (caixa.width === 0 || caixa.height === 0) return;
    const px = limitar((evento.clientX - caixa.left) / caixa.width, 0, 1);
    const py = limitar((evento.clientY - caixa.top) / caixa.height, 0, 1);
    const rotX = (0.5 - py) * 2 * maximo;
    const rotY = (px - 0.5) * 2 * maximo;
    evento.currentTarget.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    evento.currentTarget.style.setProperty("--cr-tilt-brilho-x", `${(px * 100).toFixed(1)}%`);
    evento.currentTarget.style.setProperty("--cr-tilt-brilho-y", `${(py * 100).toFixed(1)}%`);
  }

  function aoSair(evento: PointerEvent<HTMLDivElement>) {
    if (reduzido) return;
    evento.currentTarget.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
    evento.currentTarget.style.setProperty("--cr-tilt-brilho-x", "50%");
    evento.currentTarget.style.setProperty("--cr-tilt-brilho-y", "50%");
  }

  const estilo: CSSProperties | undefined = reduzido
    ? undefined
    : {
        transformStyle: "preserve-3d",
        transform: "perspective(900px) rotateX(0deg) rotateY(0deg)",
        transitionProperty: "transform",
        transitionDuration: "var(--cr-dur-micro)",
        transitionTimingFunction: "var(--cr-ease-out)",
      };

  return (
    <div
      data-testid={dataTestId}
      data-tilt-card={reduzido ? "estatico" : "ativo"}
      data-motion={reduzido ? "reduzido" : undefined}
      onPointerMove={aoMover}
      onPointerLeave={aoSair}
      style={estilo}
      className={`group relative min-w-0 max-w-full overflow-hidden rounded-2xl border border-linha bg-painel p-4 text-texto transition-[transform,border-color] duration-[var(--cr-dur-micro)] ease-[var(--cr-ease-out)] hover:border-acento-borda motion-reduce:transform-none motion-reduce:transition-none ${className}`}
    >
      {brilho && !reduzido && (
        <div
          aria-hidden="true"
          data-tilt-brilho=""
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] group-hover:opacity-100 motion-reduce:hidden"
          style={{
            backgroundImage:
              "radial-gradient(260px circle at var(--cr-tilt-brilho-x, 50%) var(--cr-tilt-brilho-y, 50%), color-mix(in oklch, var(--cr-acento-texto) 42%, transparent), transparent 65%)",
          }}
        />
      )}
      <div className="relative min-w-0">{children}</div>
    </div>
  );
}

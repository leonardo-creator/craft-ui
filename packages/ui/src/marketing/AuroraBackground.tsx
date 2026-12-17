"use client";

import type { CSSProperties, ReactNode } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export type IntensidadeAurora = "suave" | "media" | "vibrante";

export interface AuroraBackgroundProps {
  children?: ReactNode;
  intensidade?: IntensidadeAurora;
  grade?: boolean;
  className?: string;
  "data-testid"?: string;
}

const OPACIDADE: Record<IntensidadeAurora, string> = {
  suave: "0.42",
  media: "0.62",
  vibrante: "0.86",
};

const KEYFRAMES =
  "@keyframes cr-aurora-a{0%,100%{transform:translate3d(-8%,-4%,0) scale(1)}50%{transform:translate3d(8%,6%,0) scale(1.12)}}" +
  "@keyframes cr-aurora-b{0%,100%{transform:translate3d(6%,5%,0) scale(1.06)}50%{transform:translate3d(-7%,-6%,0) scale(1)}}" +
  "@keyframes cr-aurora-c{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(-5%,7%,0) scale(1.15)}}" +
  "@media (prefers-reduced-motion:reduce){.cr-aurora-camada{animation:none!important}}";

export function AuroraBackground({
  children,
  intensidade = "media",
  grade = true,
  className = "",
  "data-testid": dataTestId,
}: AuroraBackgroundProps) {
  const reduzido = useMovimentoReduzido();
  const estiloRaiz = { "--cr-aurora-op": OPACIDADE[intensidade] } as CSSProperties;

  const camadaAnimada = (nome: string, duracao: number, atraso: number): CSSProperties => ({

    animationName: nome,
    animationDuration: `${duracao}s`,
    animationDelay: `${atraso}s`,
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  });

  return (
    <div
      data-testid={dataTestId}
      data-aurora={reduzido ? "estatico" : "animado"}
      data-intensidade={intensidade}
      data-motion={reduzido ? "reduzido" : undefined}
      style={estiloRaiz}
      className={`relative isolate w-full min-w-0 max-w-full overflow-hidden bg-fundo text-texto ${className}`}
    >
      <style>{KEYFRAMES}</style>
      <div aria-hidden="true" data-aurora-camadas="" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          data-aurora-camada="acento"
          className={`absolute -left-1/4 -top-1/3 h-[70%] min-h-[220px] w-[70%] min-w-[240px] rounded-full blur-3xl ${reduzido ? "" : "cr-aurora-camada"}`}
          style={{
            opacity: "var(--cr-aurora-op)",
            background:
              "radial-gradient(circle, color-mix(in oklch, var(--cr-acento) 58%, transparent) 0%, transparent 70%)",
            ...(reduzido ? undefined : camadaAnimada("cr-aurora-a", 18, -2)),
          }}
        />
        <div
          data-aurora-camada="contexto"
          className={`absolute -bottom-1/3 -right-1/4 h-[70%] min-h-[220px] w-[70%] min-w-[240px] rounded-full blur-3xl ${reduzido ? "" : "cr-aurora-camada"}`}
          style={{
            opacity: "var(--cr-aurora-op)",
            background:
              "radial-gradient(circle, color-mix(in oklch, var(--cr-contexto) 54%, transparent) 0%, transparent 70%)",
            ...(reduzido ? undefined : camadaAnimada("cr-aurora-b", 22, -7)),
          }}
        />
        <div
          data-aurora-camada="mista"
          className={`absolute left-1/3 top-1/4 h-[55%] min-h-[180px] w-[55%] min-w-[200px] rounded-full blur-3xl ${reduzido ? "" : "cr-aurora-camada"}`}
          style={{
            opacity: "calc(var(--cr-aurora-op) * 0.55)",
            background:
              "radial-gradient(circle, color-mix(in oklch, var(--cr-acento) 34%, var(--cr-contexto) 28%, transparent) 0%, transparent 72%)",
            ...(reduzido ? undefined : camadaAnimada("cr-aurora-c", 26, -11)),
          }}
        />
        {grade && (
          <div
            data-aurora-grade=""
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                "linear-gradient(var(--cr-grade-fina) 1px, transparent 1px), linear-gradient(90deg, var(--cr-grade-fina) 1px, transparent 1px)",
              backgroundSize: "44px 44px",
              maskImage: "radial-gradient(ellipse 72% 62% at 50% 42%, var(--cr-texto) 18%, transparent 76%)",
              WebkitMaskImage: "radial-gradient(ellipse 72% 62% at 50% 42%, var(--cr-texto) 18%, transparent 76%)",
            }}
          />
        )}
      </div>
      <div className="relative z-10 min-w-0 max-w-full">{children}</div>
    </div>
  );
}



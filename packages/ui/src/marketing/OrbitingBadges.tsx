"use client";

import type { CSSProperties, ReactNode } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export interface OrbitingBadgesProps {
  centro: ReactNode;
  interno: string[];
  externo: string[];
  className?: string;
  "data-testid"?: string;
}

const RAIO_INTERNO = 25;
const RAIO_EXTERNO = 38;

const KEYFRAMES =
  "@keyframes cr-orbita{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}" +
  "@keyframes cr-orbita-inversa{from{transform:rotate(0deg)}to{transform:rotate(-360deg)}}" +
  "@media (prefers-reduced-motion:reduce){.cr-orbita-anel,.cr-orbita-badge{animation:none!important}}";

function posicao(raio: number, indice: number, total: number): CSSProperties {
  const angulo = ((indice / Math.max(1, total)) * 360 - 90) * (Math.PI / 180);
  return {
    left: `${(50 + raio * Math.cos(angulo)).toFixed(3)}%`,
    top: `${(50 + raio * Math.sin(angulo)).toFixed(3)}%`,
  };
}

export function OrbitingBadges({
  centro,
  interno,
  externo,
  className = "",
  "data-testid": dataTestId,
}: OrbitingBadgesProps) {
  const reduzido = useMovimentoReduzido();

  const estiloAnel = (duracao: number): CSSProperties | undefined =>
    reduzido
      ? undefined
      : {
          animationName: "cr-orbita",
          animationDuration: `${duracao}s`,
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
        };

  const estiloContraRotacao = (duracao: number): CSSProperties | undefined =>
    reduzido
      ? undefined
      : {
          animationName: "cr-orbita-inversa",
          animationDuration: `${duracao}s`,
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
        };

  const badge = (texto: string, raio: number, indice: number, total: number, duracao: number, chave: string) => (
    <div
      key={`${chave}-${texto}-${indice}`}
      data-orbita-item={chave}
      className="absolute -translate-x-1/2 -translate-y-1/2"
      style={posicao(raio, indice, total)}
    >
      <span
        className={`inline-block whitespace-nowrap rounded-full border border-linha bg-painel px-2 py-0.5 text-[10.5px] font-medium text-texto-2 ${reduzido ? "" : "cr-orbita-badge"}`}
        style={estiloContraRotacao(duracao)}
      >
        {texto}
      </span>
    </div>
  );

  return (
    <div
      role="group"
      aria-label="Órbita de competências"
      data-testid={dataTestId}
      data-orbiting-badges={reduzido ? "estatico" : "animado"}
      data-motion={reduzido ? "reduzido" : undefined}
      className={`relative mx-auto aspect-square w-full min-w-0 max-w-[360px] ${className}`}
    >
      <style>{KEYFRAMES}</style>

      <div className="absolute inset-0 rounded-full border border-linha" data-orbita-anel="base" />

      <div
        data-orbita-grupo="externo"
        className={`absolute inset-0 ${reduzido ? "" : "cr-orbita-anel"}`}
        style={estiloAnel(34)}
      >
        <div className="absolute inset-[12%] rounded-full border border-dashed border-linha-forte" />
        {externo.map((texto, indice) => badge(texto, RAIO_EXTERNO, indice, externo.length, 34, "externo"))}
      </div>

      <div
        data-orbita-grupo="interno"
        className={`absolute inset-0 ${reduzido ? "" : "cr-orbita-anel"}`}
        style={estiloAnel(22)}
      >
        <div className="absolute inset-[25%] rounded-full border border-acento-borda" />
        {interno.map((texto, indice) => badge(texto, RAIO_INTERNO, indice, interno.length, 22, "interno"))}
      </div>

      <div
        data-orbita-centro=""
        className="absolute left-1/2 top-1/2 flex min-w-0 max-w-[40%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl border border-linha bg-painel/90 px-3 py-2 text-center text-[12px] font-semibold text-texto backdrop-blur-sm"
      >
        <span className="min-w-0 max-w-full truncate">{centro}</span>
      </div>
    </div>
  );
}

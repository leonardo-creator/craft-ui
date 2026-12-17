"use client";

import type { CSSProperties, ReactNode } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export interface MarqueeProps {
  children?: ReactNode;
  itens?: ReactNode[];
  direcao?: "esquerda" | "direita";
  velocidade?: number;
  pausarNoHover?: boolean;
  rotulo?: string;
  className?: string;
  "data-testid"?: string;
}

const KEYFRAMES =
  "@keyframes cr-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}" +
  "@media (prefers-reduced-motion:reduce){.cr-marquee-trilha{animation:none!important}}";

export function Marquee({
  children,
  itens,
  direcao = "esquerda",
  velocidade = 24,
  pausarNoHover = true,
  rotulo,
  className = "",
  "data-testid": dataTestId,
}: MarqueeProps) {
  const reduzido = useMovimentoReduzido();
  const conteudo = itens
    ? itens.map((item, indice) => (
        <span key={indice} className="inline-flex shrink-0 items-center">
          {item}
        </span>
      ))
    : children;
  const duracao = Math.max(1, velocidade);

  if (reduzido) {
    return (
      <div
        data-testid={dataTestId}
        role={rotulo ? "region" : undefined}
        aria-label={rotulo}
        data-motion="reduzido"
        data-marquee="estatico"
        className={`relative w-full min-w-0 max-w-full overflow-hidden overflow-x-clip ${className}`}
      >
        <div className="flex flex-wrap items-center gap-8">{conteudo}</div>
      </div>
    );
  }

  const estiloRaiz = { "--cr-marquee-dur": `${duracao}s` } as CSSProperties;
  const estiloTrilha: CSSProperties = {
    display: "flex",
    width: "max-content",
    animationName: "cr-marquee",
    animationDuration: "var(--cr-marquee-dur)",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
    animationDirection: direcao === "direita" ? "reverse" : "normal",
  };
  const pausa = pausarNoHover ? ".cr-marquee:hover .cr-marquee-trilha{animation-play-state:paused}" : "";

  return (
    <div
      data-testid={dataTestId}
      role={rotulo ? "region" : undefined}
      aria-label={rotulo}
      data-direcao={direcao}
      data-pausar-no-hover={pausarNoHover ? "true" : "false"}
      data-marquee="animado"
      style={estiloRaiz}
      className={`cr-marquee relative w-full min-w-0 max-w-full overflow-hidden overflow-x-clip ${className}`}
    >
      <style>{KEYFRAMES + pausa}</style>
      <div className="cr-marquee-trilha gap-8" data-marquee-trilha="" style={estiloTrilha}>
        <div className="flex shrink-0 items-center gap-8 pr-8">{conteudo}</div>
        <div aria-hidden="true" className="flex shrink-0 items-center gap-8 pr-8">
          {conteudo}
        </div>
      </div>
    </div>
  );
}
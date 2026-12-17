"use client";

import type { CSSProperties } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export interface BorderBeamProps {
  tamanho?: number;
  duracao?: number;
  atraso?: number;
  espessura?: number;
  className?: string;
  "data-testid"?: string;
}

const KEYFRAMES =
  "@keyframes cr-border-beam{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}" +
  "@media (prefers-reduced-motion:reduce){.cr-border-beam-anim{animation:none!important}}";

export function BorderBeam({
  tamanho = 220,
  duracao = 8,
  atraso = 0,
  espessura = 1.5,
  className = "",
  "data-testid": dataTestId,
}: BorderBeamProps) {
  const reduzido = useMovimentoReduzido();
  const grossura = Math.max(1, espessura);

  if (reduzido) {
    return (
      <div
        aria-hidden="true"
        data-testid={dataTestId}
        data-border-beam="estatico"
        data-motion="reduzido"
        className={`pointer-events-none absolute inset-0 rounded-[inherit] border border-acento-borda ${className}`}
        style={{ borderWidth: `${grossura}px` }}
      />
    );
  }

  const estiloRaiz = {
    "--cr-border-beam-dur": `${Math.max(0.5, duracao)}s`,
    "--cr-border-beam-atraso": `${Math.max(0, atraso)}s`,
    "--cr-border-beam-tam": `${Math.max(40, tamanho)}px`,
    padding: `${grossura}px`,
    borderRadius: "inherit",
    WebkitMask: "linear-gradient(var(--cr-texto) 0 0) content-box, linear-gradient(var(--cr-texto) 0 0)",
    WebkitMaskComposite: "xor",
    mask: "linear-gradient(var(--cr-texto) 0 0) content-box, linear-gradient(var(--cr-texto) 0 0)",
    maskComposite: "exclude",
  } as CSSProperties;

  const estiloFeixe: CSSProperties = {
    position: "absolute",
    inset: "-50%",
    background:
      "conic-gradient(from 0deg, transparent 0deg 55%, var(--cr-acento) 72%, var(--cr-contexto) 86%, transparent 100%)",
    animationName: "cr-border-beam",
    animationDuration: "var(--cr-border-beam-dur)",
    animationDelay: "var(--cr-border-beam-atraso)",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
    transformOrigin: "center",
  };

  return (
    <div
      aria-hidden="true"
      data-testid={dataTestId}
      data-border-beam="animado"
      style={estiloRaiz}
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] ${className}`}
    >
      <style>{KEYFRAMES}</style>
      <div className="cr-border-beam-anim" data-border-beam-feira="" style={estiloFeixe} />
    </div>
  );
}

"use client";

import type { CSSProperties, ReactNode } from "react";
import { TextEffect, type EfeitoText } from "./TextEffect";

export interface HeroTecnicoProps {
  eyebrow?: ReactNode;
  titulo: string;
  subtitulo?: ReactNode;
  ctaPrimario?: ReactNode;
  ctaSecundario?: ReactNode;
  previa?: ReactNode;
  previaPosicao?: "lateral" | "inferior";
  grade?: boolean;
  efeitoTitulo?: EfeitoText;
  className?: string;
  id?: string;
  "data-testid"?: string;
}

const ESTILO_GRADE: CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, var(--cr-grade-fina) 1px, transparent 1px), linear-gradient(to bottom, var(--cr-grade-fina) 1px, transparent 1px)",
  backgroundSize: "32px 32px",
};

export function HeroTecnico({
  eyebrow,
  titulo,
  subtitulo,
  ctaPrimario,
  ctaSecundario,
  previa,
  previaPosicao = "lateral",
  grade = false,
  efeitoTitulo,
  className = "",
  id,
  "data-testid": dataTestId,
}: HeroTecnicoProps) {
  const lateral = previaPosicao === "lateral" && Boolean(previa);
  const inferior = previaPosicao === "inferior" && Boolean(previa);

  return (
    <section
      id={id}
      data-testid={dataTestId}
      data-previa-posicao={previa ? previaPosicao : undefined}
      className={`relative overflow-hidden bg-fundo px-[var(--cr-densidade-espaco)] py-14 text-texto sm:py-20 lg:py-24 ${className}`}
    >
      {grade && (
        <div
          aria-hidden="true"
          data-grid="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={ESTILO_GRADE}
        />
      )}
      <div
        className={`relative mx-auto flex w-full max-w-6xl flex-col gap-10 ${
          lateral ? "lg:flex-row lg:items-center lg:gap-12" : ""
        }`}
      >
        <div className={`min-w-0 ${lateral ? "lg:max-w-[52%]" : "max-w-3xl"}`}>
          {eyebrow && (
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-acento-borda bg-acento-suave px-3 py-1 text-[11.5px] font-medium text-acento">
              {eyebrow}
            </div>
          )}
          <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-texto sm:text-5xl lg:text-6xl">
            {efeitoTitulo ? (
              <TextEffect texto={titulo} efeito={efeitoTitulo} as="span" />
            ) : (
              titulo
            )}
          </h1>
          {subtitulo && (
            <div className="mt-5 max-w-2xl text-[15px] leading-relaxed text-texto-2 sm:text-[16px]">
              {subtitulo}
            </div>
          )}
          {(ctaPrimario || ctaSecundario) && (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {ctaPrimario}
              {ctaSecundario}
            </div>
          )}
        </div>
        {previa && (
          <div
            data-slot="previa"
            className={`min-w-0 ${lateral ? "flex-1" : "w-full"} ${inferior ? "mt-2" : ""}`}
          >
            <div className="rounded-lg border border-linha bg-painel p-3 shadow-flutuante">
              {previa}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
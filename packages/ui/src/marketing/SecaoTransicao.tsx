"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export type EfeitoSecao = "fade" | "slide-up";

export interface SecaoTransicaoProps {
  children: ReactNode;
  efeito?: EfeitoSecao;
  atraso?: number;
  rotulo?: string;
  className?: string;
  id?: string;
  "data-testid"?: string;
}

function suportaObservador(): boolean {
  return typeof IntersectionObserver !== "undefined";
}

export function SecaoTransicao({
  children,
  efeito = "slide-up",
  atraso = 0,
  rotulo,
  className = "",
  id,
  "data-testid": dataTestId,
}: SecaoTransicaoProps) {
  const reduzido = useMovimentoReduzido();
  const [visivel, setVisivel] = useState(() => reduzido || !suportaObservador());
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (reduzido || !suportaObservador()) {
      setVisivel(true);
      return;
    }
    const elemento = ref.current;
    if (!elemento) {
      setVisivel(true);
      return;
    }
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) {
          setVisivel(true);
          observador.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [reduzido]);

  const visivelFinal = reduzido || visivel;
  const estilo = atraso > 0 && !reduzido ? { transitionDelay: `${atraso}ms` } : undefined;

  return (
    <section
      ref={ref}
      id={id}
      data-testid={dataTestId}
      aria-label={rotulo}
      data-estado={visivelFinal ? "visivel" : "oculto"}
      data-efeito={efeito}
      data-motion={reduzido ? "reduzido" : undefined}
      style={estilo}
      className={`transition-[opacity,transform] duration-[var(--cr-dur-vitrine)] ease-[var(--cr-ease-out)] motion-reduce:transition-none ${
        visivelFinal
          ? "translate-y-0 opacity-100"
          : `opacity-0 ${efeito === "slide-up" ? "translate-y-4" : ""}`
      } ${className}`}
    >
      {children}
    </section>
  );
}
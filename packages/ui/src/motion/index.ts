"use client";

import { useEffect, useState } from "react";

export const DURACOES = {
  micro: 100,
  base: 160,
  lenta: 280,
  vitrine: 420,
} as const;

export type DuracaoMotion = keyof typeof DURACOES;

export const EASINGS = {
  out: [0.22, 1, 0.36, 1],
  springSnappy: [0.34, 1.56, 0.64, 1],
  springGentle: [0.22, 1.28, 0.36, 1],
} as const;

export type EasingMotion = keyof typeof EASINGS;

function movimentoReduzido(): boolean {
  if (typeof document !== "undefined" && document.documentElement.dataset.motion === "reduzido") return true;
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useMovimentoReduzido(): boolean {
  const [reduzido, setReduzido] = useState(movimentoReduzido);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    const atualizar = () => setReduzido(movimentoReduzido());
    atualizar();
    consulta.addEventListener("change", atualizar);
    return () => consulta.removeEventListener("change", atualizar);
  }, []);

  return reduzido;
}
"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import type { Transition } from "motion/react";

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

export const TRANSICAO_FUNCIONAL: Transition = {
  duration: 0.14,
  ease: [0.22, 1, 0.36, 1],
};

export const TRANSICAO_VITRINE: Transition = {
  duration: 0.36,
  ease: [0.22, 1, 0.36, 1],
};

function movimentoReduzido(): boolean {
  if (typeof document !== "undefined" && document.documentElement.dataset.motion === "reduzido") return true;
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useMovimentoReduzido(): boolean {
  const [, setSinal] = useState(movimentoReduzido);

  useEffect(() => {
    const atualizar = () => setSinal(movimentoReduzido());
    atualizar();

    const consulta =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    consulta?.addEventListener("change", atualizar);

    const observador =
      typeof MutationObserver !== "undefined" && typeof document !== "undefined"
        ? new MutationObserver(atualizar)
        : null;
    observador?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });

    return () => {
      consulta?.removeEventListener("change", atualizar);
      observador?.disconnect();
    };
  }, []);

  return movimentoReduzido();
}

type MotionConfigComponent = ComponentType<{
  children?: ReactNode;
  reducedMotion?: "always" | "never" | "user";
  transition?: Transition;
}>;

export function CraftMotionProvider({
  children,
  transicao,
}: {
  children: ReactNode;
  transicao?: Transition;
}) {
  const reduzido = useMovimentoReduzido();
  const [MotionConfig, setMotionConfig] = useState<MotionConfigComponent | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return;
    let ativo = true;
    void import("motion/react")
      .then((mod) => {
        if (ativo) setMotionConfig(() => mod.MotionConfig as unknown as MotionConfigComponent);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  if (!MotionConfig) return <>{children}</>;

  return (
    <MotionConfig
      reducedMotion={reduzido ? "always" : "never"}
      transition={transicao ?? TRANSICAO_FUNCIONAL}
    >
      {children}
    </MotionConfig>
  );
}

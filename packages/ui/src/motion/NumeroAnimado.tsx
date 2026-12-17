"use client";

import { useEffect, useState, type ComponentType } from "react";
import { useMovimentoReduzido } from "./CraftMotionProvider";

function suportaNumberFlow(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (typeof customElements === "undefined" || typeof HTMLElement === "undefined") return false;
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return false;
  return true;
}

type NumberFlowComponent = ComponentType<{
  value: number;
  locales?: Intl.LocalesArgument;
  format?: Intl.NumberFormatOptions;
  prefix?: string;
  suffix?: string;
  className?: string;
  respectMotionPreference?: boolean;
  title?: string;
  "aria-label"?: string;
  "data-testid"?: string;
}>;

export interface NumeroAnimadoProps {
  valor: number;
  prefixo?: string;
  sufixo?: string;
  unidade?: string;
  casasDecimais?: number;
  locales?: Intl.LocalesArgument;
  format?: Intl.NumberFormatOptions;
  className?: string;
  title?: string;
  "aria-label"?: string;
  "data-testid"?: string;
}

function formatarNumero(
  valor: number,
  locales: Intl.LocalesArgument,
  opcoes: Intl.NumberFormatOptions,
): string {
  try {
    return new Intl.NumberFormat(locales, opcoes).format(valor);
  } catch {
    return String(valor);
  }
}

export function NumeroAnimado({
  valor,
  prefixo,
  sufixo,
  unidade,
  casasDecimais,
  locales = "pt-BR",
  format,
  className = "",
  title,
  "aria-label": ariaLabel,
  "data-testid": dataTestId,
}: NumeroAnimadoProps) {
  const reduzido = useMovimentoReduzido();
  const [Montado, setMontado] = useState(false);
  const [Componente, setComponente] = useState<NumberFlowComponent | null>(null);

  useEffect(() => {
    if (reduzido || !suportaNumberFlow()) {
      setComponente(null);
      return;
    }
    let ativo = true;
    void import("@number-flow/react")
      .then((mod) => {
        if (!ativo) return;
        setComponente(() => mod.default as unknown as NumberFlowComponent);
        setMontado(true);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [reduzido]);

  const sufixoFinal = sufixo ?? unidade;
  const opcoes: Intl.NumberFormatOptions = { ...format };
  if (casasDecimais !== undefined) {
    opcoes.minimumFractionDigits = casasDecimais;
    opcoes.maximumFractionDigits = casasDecimais;
  }

  if (Montado && !reduzido && Componente) {
    return (
      <Componente
        value={valor}
        locales={locales}
        format={opcoes}
        prefix={prefixo}
        suffix={sufixoFinal}
        className={`tabular-nums ${className}`}
        respectMotionPreference
        title={title}
        aria-label={ariaLabel}
        data-testid={dataTestId}
      />
    );
  }

  const formatado = formatarNumero(valor, locales, opcoes);
  return (
    <span
      className={`tabular-nums ${className}`}
      style={{ fontVariantNumeric: "tabular-nums" }}
      data-numero-animado="estatico"
      data-motion={reduzido ? "reduzido" : undefined}
      title={title}
      aria-label={ariaLabel}
      data-testid={dataTestId}
    >
      {prefixo}
      {formatado}
      {sufixoFinal}
    </span>
  );
}

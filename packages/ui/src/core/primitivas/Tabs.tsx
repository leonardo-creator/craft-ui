"use client";

import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

export interface AbaTabs {
  valor: string;
  rotulo: ReactNode;
  conteudo: ReactNode;
  desabilitada?: boolean;
}

export interface TabsProps {
  abas: AbaTabs[];
  valor?: string;
  valorInicial?: string;
  onChange?: (valor: string) => void;
  variante?: "linha" | "pilula";
  orientacao?: "horizontal" | "vertical";
  ariaLabel?: string;
  className?: string;
  classNamePainel?: string;
}

export function Tabs({
  abas,
  valor,
  valorInicial,
  onChange,
  variante = "linha",
  orientacao = "horizontal",
  ariaLabel,
  className = "",
  classNamePainel = "",
}: TabsProps) {
  const controlado = valor !== undefined;

  return (
    <BaseTabs.Root
      value={controlado ? valor : undefined}
      defaultValue={controlado ? undefined : (valorInicial ?? abas[0]?.valor)}
      onValueChange={(novoValor) => {
        if (typeof novoValor === "string") onChange?.(novoValor);
      }}
      orientation={orientacao}
      className={className}
    >
      <BaseTabs.List
        aria-label={ariaLabel}
        activateOnFocus
        className={
          variante === "pilula"
            ? "relative inline-flex items-center gap-1 rounded-lg border border-linha bg-painel-2 p-1"
            : "relative flex items-center gap-4 border-b border-linha"
        }
      >
        {abas.map((aba) => (
          <BaseTabs.Tab
            key={aba.valor}
            value={aba.valor}
            disabled={aba.desabilitada}
            className={`inline-flex items-center justify-center rounded-md text-[12px] outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 data-[active]:text-texto ${
              variante === "pilula"
                ? "h-7 px-3 text-texto-2 hover:bg-acento-suave data-[active]:bg-acento-suave data-[active]:text-acento"
                : "h-8 px-1 text-texto-2 hover:text-texto data-[active]:text-acento"
            }`}
          >
            {aba.rotulo}
          </BaseTabs.Tab>
        ))}
        <BaseTabs.Indicator
          className={`pointer-events-none absolute transition-[left,top,width,height] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-spring-snappy)] motion-reduce:transition-none ${
            variante === "pilula"
              ? "left-[var(--active-tab-left)] top-[var(--active-tab-top)] z-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] rounded-md border border-acento-borda bg-acento-suave"
              : "bottom-0 left-[var(--active-tab-left)] h-0.5 w-[var(--active-tab-width)] rounded-full bg-acento"
          }`}
        />
      </BaseTabs.List>
      {abas.map((aba) => (
        <BaseTabs.Panel
          key={aba.valor}
          value={aba.valor}
          className={`pt-3 text-[12px] text-texto ${classNamePainel}`}
        >
          {aba.conteudo}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  );
}
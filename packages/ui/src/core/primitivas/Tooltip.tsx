"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { ReactNode } from "react";

export interface ProvedorTooltipProps {
  children: ReactNode;
  /** Tempo de espera para abrir (ms). */
  atraso?: number;
  /** Tempo de espera para fechar (ms). */
  atrasoFechar?: number;
  /** Janela para abrir instantaneamente o proximo tooltip (ms). */
  tempo?: number;
}

export function ProvedorTooltip({ children, atraso = 300, atrasoFechar = 0, tempo }: ProvedorTooltipProps) {
  return (
    <BaseTooltip.Provider delay={atraso} closeDelay={atrasoFechar} timeout={tempo}>
      {children}
    </BaseTooltip.Provider>
  );
}

export interface TooltipProps {
  conteudo: ReactNode;
  children: ReactNode;
  /** Atalho opcional exibido em <kbd>. */
  atalho?: string;
  lado?: "top" | "bottom" | "left" | "right";
  alinhamento?: "start" | "center" | "end";
  atraso?: number;
  className?: string;
  classNameGatilho?: string;
  "data-testid"?: string;
}
export function Tooltip({
  conteudo,
  children,
  atalho,
  lado = "top",
  alinhamento = "center",
  atraso,
  className = "",
  classNameGatilho = "",
  "data-testid": dataTestId,
}: TooltipProps) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger
        delay={atraso}
        className={`inline-flex items-center gap-1 rounded-md text-[12px] text-texto transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none ${classNameGatilho}`}
      >
        {children}
      </BaseTooltip.Trigger>
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={lado} align={alinhamento} sideOffset={6} className="z-[75]">
          <BaseTooltip.Popup
            data-craft-overlay
            data-testid={dataTestId}
            className={`cr-overlay-nativo flex max-w-[min(280px,calc(100vw-16px))] items-center gap-2 rounded-md border border-linha-forte bg-painel px-2 py-1 text-[11px] text-texto shadow-flutuante transition-[opacity,transform] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none ${className}`}
          >
            <span>{conteudo}</span>
            {atalho && (
              <kbd className="rounded border border-linha-forte bg-painel-2 px-1 font-mono text-[10px] text-texto-2">
                {atalho}
              </kbd>
            )}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
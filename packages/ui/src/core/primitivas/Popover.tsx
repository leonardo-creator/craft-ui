"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import type { CSSProperties, ReactNode } from "react";

export interface PopoverProps {
  /** Conteudo do botao que abre o popover. */
  gatilho: ReactNode;
  children: ReactNode;
  aberto?: boolean;
  aoAlterarAbertura?: (aberto: boolean) => void;
  lado?: "top" | "bottom" | "left" | "right";
  alinhamento?: "start" | "center" | "end";
  /** Nome de ancora CSS progressivo (ex.: "filtro" => anchor-name: --cr-filtro). */
  ancora?: string;
  rotulo?: string;
  className?: string;
  classNameGatilho?: string;
  "data-testid"?: string;
}

function nomeAncora(ancora: string): string {
  return ancora.startsWith("--") ? ancora : `--cr-${ancora}`;
}

function estiloAncora(propriedade: "anchorName" | "positionAnchor", valor: string): CSSProperties {
  return { [propriedade]: valor } as unknown as CSSProperties;
}
export function Popover({
  gatilho,
  children,
  aberto,
  aoAlterarAbertura,
  lado = "bottom",
  alinhamento = "start",
  ancora,
  rotulo,
  className = "",
  classNameGatilho = "",
  "data-testid": dataTestId,
}: PopoverProps) {
  const ancoraNormalizada = ancora ? nomeAncora(ancora) : null;

  return (
    <BasePopover.Root open={aberto} onOpenChange={(abertoNovo) => aoAlterarAbertura?.(abertoNovo)}>
      <BasePopover.Trigger
        data-craft-ancora={ancoraNormalizada ? "true" : undefined}
        style={ancoraNormalizada ? estiloAncora("anchorName", ancoraNormalizada) : undefined}
        className={`inline-flex h-8 items-center gap-1.5 rounded-md border border-linha-forte bg-painel px-2.5 text-[12px] text-texto transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:border-acento-borda hover:bg-acento-suave data-[popup-open]:border-acento data-[popup-open]:bg-acento-suave ${classNameGatilho}`}
      >
        {gatilho}
      </BasePopover.Trigger>
      <BasePopover.Portal>
        <BasePopover.Positioner side={lado} align={alinhamento} sideOffset={6} className="z-[70]">
          <BasePopover.Popup
            role="dialog"
            aria-label={rotulo}
            data-craft-overlay
            data-craft-ancorado={ancoraNormalizada ? "true" : undefined}
            data-testid={dataTestId}
            style={ancoraNormalizada ? estiloAncora("positionAnchor", ancoraNormalizada) : undefined}
            className={`cr-overlay-nativo w-max max-w-[min(360px,calc(100vw-16px))] rounded-lg border border-linha-forte bg-painel p-3 text-[12px] text-texto shadow-flutuante transition-[opacity,transform] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none ${className}`}
          >
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
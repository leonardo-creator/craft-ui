"use client";

import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import type { ReactNode } from "react";

export interface ItemMenuAcao {
  id?: string;
  rotulo?: ReactNode;
  atalho?: string;
  aoSelecionar?: () => void;
  desabilitado?: boolean;
  perigo?: boolean;
  marcado?: boolean;
  /** Renderiza um separador no lugar do item. */
  separador?: boolean;
}

export interface ContextMenuProps {
  children: ReactNode;
  itens: ItemMenuAcao[];
  rotulo?: string;
  className?: string;
}

export interface MenuDropdownProps {
  gatilho: ReactNode;
  itens: ItemMenuAcao[];
  rotulo?: string;
  alinhamento?: "start" | "end";
  desabilitado?: boolean;
  className?: string;
  classNameGatilho?: string;
}

function classeItem(item: ItemMenuAcao): string {
  return `flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-[12px] outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 ${
    item.perigo
      ? "text-erro data-[highlighted]:bg-erro-suave"
      : "text-texto data-[highlighted]:bg-acento-suave data-[highlighted]:text-acento"
  }`;
}

function conteudoItem(item: ItemMenuAcao) {
  return (
    <>
      <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center text-acento" aria-hidden="true">
        {item.marcado ? "✓" : ""}
      </span>
      <span className="flex-1 truncate">{item.rotulo}</span>
      {item.atalho && (
        <kbd className="ml-3 rounded border border-linha bg-painel-2 px-1 font-mono text-[10px] text-texto-3">
          {item.atalho}
        </kbd>
      )}
    </>
  );
}
export function ContextMenu({ children, itens, rotulo, className = "" }: ContextMenuProps) {
  return (
    <BaseContextMenu.Root>
      <BaseContextMenu.Trigger className={`select-none ${className}`}>{children}</BaseContextMenu.Trigger>
      <BaseContextMenu.Portal>
        <BaseContextMenu.Positioner className="z-[70]">
          <BaseContextMenu.Popup
            aria-label={rotulo}
            data-craft-overlay
            className="cr-overlay-nativo min-w-[180px] rounded-lg border border-linha-forte bg-painel p-1 text-[12px] text-texto shadow-flutuante transition-[opacity,transform] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none"
          >
            {itens.map((item, indice) => {
              const chave = item.id ?? `item-${indice}`;
              if (item.separador) {
                return <BaseContextMenu.Separator key={chave} className="my-1 h-px bg-linha" />;
              }
              return (
                <BaseContextMenu.Item
                  key={chave}
                  disabled={item.desabilitado}
                  data-craft-perigo={item.perigo ? "true" : undefined}
                  data-craft-marcado={item.marcado ? "true" : undefined}
                  onClick={() => {
                    if (!item.desabilitado) item.aoSelecionar?.();
                  }}
                  className={classeItem(item)}
                >
                  {conteudoItem(item)}
                </BaseContextMenu.Item>
              );
            })}
          </BaseContextMenu.Popup>
        </BaseContextMenu.Positioner>
      </BaseContextMenu.Portal>
    </BaseContextMenu.Root>
  );
}
export function MenuDropdown({
  gatilho,
  itens,
  rotulo,
  alinhamento = "start",
  desabilitado,
  className = "",
  classNameGatilho = "",
}: MenuDropdownProps) {
  return (
    <div className={`inline-flex ${className}`}>
      <BaseMenu.Root>
        <BaseMenu.Trigger
          disabled={desabilitado}
          aria-label={rotulo}
          className={`inline-flex h-8 items-center gap-1.5 rounded-md border border-linha-forte bg-painel px-2.5 text-[12px] text-texto outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:border-acento-borda hover:bg-acento-suave data-[popup-open]:border-acento data-[popup-open]:bg-acento-suave data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 ${classNameGatilho}`}
        >
          {gatilho}
          <span aria-hidden="true" className="text-[10px] text-texto-3">
            ▾
          </span>
        </BaseMenu.Trigger>
        <BaseMenu.Portal>
          <BaseMenu.Positioner side="bottom" align={alinhamento} sideOffset={4} className="z-[70]">
            <BaseMenu.Popup
              aria-label={rotulo}
              data-craft-overlay
              className="cr-overlay-nativo min-w-[180px] rounded-lg border border-linha-forte bg-painel p-1 text-[12px] text-texto shadow-flutuante transition-[opacity,transform] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none"
            >
              {itens.map((item, indice) => {
                const chave = item.id ?? `item-${indice}`;
                if (item.separador) {
                  return <BaseMenu.Separator key={chave} className="my-1 h-px bg-linha" />;
                }
                return (
                  <BaseMenu.Item
                    key={chave}
                    disabled={item.desabilitado}
                    data-craft-perigo={item.perigo ? "true" : undefined}
                    data-craft-marcado={item.marcado ? "true" : undefined}
                    onClick={() => {
                      if (!item.desabilitado) item.aoSelecionar?.();
                    }}
                    className={classeItem(item)}
                  >
                    {conteudoItem(item)}
                  </BaseMenu.Item>
                );
              })}
            </BaseMenu.Popup>
          </BaseMenu.Positioner>
        </BaseMenu.Portal>
      </BaseMenu.Root>
    </div>
  );
}
"use client";

import type { ReactNode } from "react";
import { Popover } from "../../core/primitivas/Popover";

export interface ItemBadgeOverflow {
  id?: string;
  rotulo: ReactNode;
  titulo?: string;
}

export interface BadgeOverflowProps {
  itens: Array<string | ItemBadgeOverflow>;
  maxVisiveis?: number;
  rotulo?: string;
  className?: string;
  "data-testid"?: string;
}

const CLASSE_BADGE =
  "inline-flex max-w-40 items-center rounded-full border border-linha bg-painel-2 px-2 py-0.5 text-[11px] text-texto-2";

export function BadgeOverflow({
  itens,
  maxVisiveis = 3,
  rotulo = "Itens ocultos",
  className = "",
  "data-testid": dataTestId,
}: BadgeOverflowProps) {
  const normalizados = itens.map((item, indice) =>
    typeof item === "string"
      ? { id: `item-${indice}`, rotulo: item, titulo: item }
      : {
          id: item.id ?? `item-${indice}`,
          rotulo: item.rotulo,
          titulo: item.titulo ?? (typeof item.rotulo === "string" ? item.rotulo : undefined),
        },
  );
  const limite = Math.max(0, maxVisiveis);
  const visiveis = normalizados.slice(0, limite);
  const ocultos = normalizados.slice(limite);

  return (
    <div data-testid={dataTestId} className={`flex flex-wrap items-center gap-1 ${className}`}>
      {visiveis.map((item) => (
        <span key={item.id} title={item.titulo} className={CLASSE_BADGE}>
          <span className="truncate">{item.rotulo}</span>
        </span>
      ))}
      {ocultos.length > 0 && (
        <Popover
          gatilho={<span className="tabular-nums">+{ocultos.length}</span>}
          rotulo={rotulo}
          classNameGatilho="rounded-full border-linha bg-painel-2 px-2 text-[11px] text-texto-2"
        >
          <ul className="flex max-w-[240px] flex-col gap-1">
            {ocultos.map((item) => (
              <li key={item.id} title={item.titulo} className="truncate rounded px-1.5 py-0.5 text-[12px] text-texto hover:bg-painel-2">
                {item.rotulo}
              </li>
            ))}
          </ul>
        </Popover>
      )}
    </div>
  );
}
/**
 * Quadro Kanban — fluxo de trabalho por colunas (ex.: revisão de memoriais,
 * aprováveis, pendências de projeto). Movimentação SEM biblioteca de drag:
 *  - caminho principal é o menu "Mover para" em cada cartão: botão nativo,
 *    itens de menu tecláveis (Tab/Enter/Esc), funciona sem mouse e sem DnD;
 *  - bônus: drag nativo HTML5 (draggable/onDragStart + onDrop por coluna)
 *    para quem prefere arrastar.
 * O estado dos cartões é do host — mover apenas informa via onMover.
 */
import { useState } from "react";

export interface ColunaKanban {
  id: string;
  titulo: string;
}
export interface CartaoKanban {
  id: string;
  coluna: string;
  titulo: string;
  tags?: string[];
}

export function QuadroKanban({
  colunas,
  cartoes,
  onMover,
}: {
  colunas: ColunaKanban[];
  cartoes: CartaoKanban[];
  onMover?: (cartaoId: string, colunaDestino: string) => void;
}) {
  /** id do cartão com o menu aberto (um por vez). */
  const [aberto, setAberto] = useState<string | null>(null);

  return (
    <div className="flex h-full min-h-0 items-stretch gap-2 overflow-x-auto p-2">
      {colunas.map((col) => {
        const itens = cartoes.filter((c) => c.coluna === col.id);
        return (
          <section
            key={col.id}
            aria-label={col.titulo}
            data-coluna={col.id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain");
              if (id) onMover?.(id, col.id);
            }}
            className="flex w-56 shrink-0 flex-col border border-linha bg-painel-2"
          >
            <header className="flex h-7 shrink-0 items-center gap-2 border-b border-linha bg-painel px-2">
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold uppercase tracking-wide text-texto-2">{col.titulo}</span>
              <span className="font-mono text-[10px] text-texto-3">{itens.length}</span>
            </header>
            <ul className="flex min-h-16 flex-1 flex-col gap-1.5 overflow-y-auto p-1.5">
              {itens.map((c) => {
                const outras = colunas.filter((x) => x.id !== c.coluna);
                return (
                  <li
                    key={c.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                    className="border border-linha bg-painel px-2 py-1.5"
                  >
                    <div className="flex items-start gap-1">
                      <span className="min-w-0 flex-1 text-[12px] text-texto">{c.titulo}</span>
                      <div
                        className="relative shrink-0"
                        onBlur={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAberto(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") setAberto(null);
                        }}
                      >
                        <button
                          type="button"
                          aria-haspopup="menu"
                          aria-expanded={aberto === c.id}
                          aria-label={`Mover ${c.titulo}`}
                          onClick={() => setAberto(aberto === c.id ? null : c.id)}
                          className="flex h-5 items-center px-1 text-[10px] text-texto-3 hover:text-texto"
                        >
                          Mover para ▾
                        </button>
                        {aberto === c.id && (
                          <div
                            role="menu"
                            aria-label={`Mover ${c.titulo} para`}
                            className="absolute right-0 z-10 mt-1 min-w-40 border border-linha-forte bg-painel shadow-flutuante"
                          >
                            {outras.length ? (
                              outras.map((x) => (
                                <button
                                  key={x.id}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setAberto(null);
                                    onMover?.(c.id, x.id);
                                  }}
                                  className="block w-full px-2 py-1 text-left text-[12px] text-texto hover:bg-acento-suave"
                                >
                                  {x.titulo}
                                </button>
                              ))
                            ) : (
                              <span className="block px-2 py-1 text-[12px] text-texto-3">Nenhuma outra coluna</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    {!!c.tags?.length && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {c.tags.map((t) => (
                          <span key={t} className="border border-linha px-1 font-mono text-[10px] text-texto-2">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
              {!itens.length && <li className="border border-dashed border-linha px-2 py-3 text-center text-[11px] text-texto-3">Solte um cartão aqui</li>}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

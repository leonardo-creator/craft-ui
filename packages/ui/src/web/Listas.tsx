/**
 * Navegar em listas: Abas, BarraFiltros (busca + filtros ativos) e Paginacao.
 * Vistos em: conformidade (dashboard-filters), intelectus (FilterSection*, RankingFilters),
 * gestaooficina (clients-search/pagination), enem (study-filters), rdo (SearchBar),
 * saneacontrol (MapFilters, Tabs), controle-pessoal (filtros, subabas).
 */
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icone } from "../base/icones";
import { paginasVisiveis } from "./logica";

export interface Aba {
  id: string;
  rotulo: ReactNode;
  /** Número ao lado do rótulo (itens na aba). */
  contagem?: number;
  desabilitada?: boolean;
}

/** Abas com ←/→/Home/End (U11). O conteúdo de cada aba fica com o app (`children` do painel). */
export function Abas({ abas, valor, onChange, rotulo, children }: { abas: Aba[]; valor: string; onChange: (id: string) => void; rotulo?: string; children?: ReactNode }) {
  const base = useId();
  const lista = useRef<HTMLDivElement>(null);
  const ativas = abas.filter((a) => !a.desabilitada);
  function tecla(e: KeyboardEvent) {
    const i = ativas.findIndex((a) => a.id === valor);
    let n: Aba | undefined;
    if (e.key === "ArrowRight") n = ativas[(i + 1) % ativas.length];
    else if (e.key === "ArrowLeft") n = ativas[(i - 1 + ativas.length) % ativas.length];
    else if (e.key === "Home") n = ativas[0];
    else if (e.key === "End") n = ativas[ativas.length - 1];
    if (!n) return;
    e.preventDefault();
    onChange(n.id);
    setTimeout(() => lista.current?.querySelector<HTMLElement>("[aria-selected='true']")?.focus(), 0);
  }
  return (
    <div>
      <div ref={lista} role="tablist" aria-label={rotulo} onKeyDown={tecla} className="flex gap-0.5 overflow-x-auto border-b border-linha">
        {abas.map((a) => {
          const sel = a.id === valor;
          return (
            <button
              key={a.id}
              type="button"
              role="tab"
              id={`${base}-${a.id}`}
              aria-selected={sel}
              aria-controls={`${base}-painel`}
              tabIndex={sel ? 0 : -1}
              disabled={a.desabilitada}
              onClick={() => onChange(a.id)}
              className={`-mb-px inline-flex h-8 shrink-0 items-center gap-1.5 border-b-2 px-3 text-[12px] disabled:opacity-40 ${
                sel ? "border-acento font-semibold text-texto" : "border-transparent text-texto-2 hover:text-texto"
              }`}
            >
              {a.rotulo}
              {a.contagem !== undefined && (
                <span className={`min-w-5 px-1 font-mono text-[10.5px] ${sel ? "bg-acento-suave text-acento" : "bg-painel-2 text-texto-3"}`}>{a.contagem}</span>
              )}
            </button>
          );
        })}
      </div>
      {children !== undefined && (
        <div role="tabpanel" id={`${base}-painel`} aria-labelledby={`${base}-${valor}`} className="pt-3">
          {children}
        </div>
      )}
    </div>
  );
}

export interface FiltroAtivo {
  id: string;
  /** Ex.: "Status: Aberta" */
  rotulo: string;
}

/**
 * Busca + controles de filtro (slot) + chips dos filtros ativos com "Limpar".
 * Regra: o total filtrado aparece sempre, para o usuário saber que a lista mudou.
 */
export function BarraFiltros({
  busca,
  onBusca,
  placeholder = "Buscar",
  filtros = [],
  onRemover,
  onLimpar,
  total,
  children,
}: {
  busca: string;
  onBusca: (v: string) => void;
  placeholder?: string;
  filtros?: FiltroAtivo[];
  onRemover?: (id: string) => void;
  onLimpar?: () => void;
  /** Quantidade de itens após filtrar. */
  total?: number;
  /** Selects, Segmentado etc. */
  children?: ReactNode;
}) {
  const algum = filtros.length > 0 || busca.length > 0;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-7 min-w-48 flex-1 items-center gap-1.5 border border-linha-forte bg-painel px-2 focus-within:border-acento">
          <Icone nome="buscar" tamanho={14} className="text-texto-3" />
          <input
            type="search"
            value={busca}
            onChange={(e) => onBusca(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && busca && (e.stopPropagation(), onBusca(""))}
            placeholder={placeholder}
            aria-label={placeholder}
            className="min-w-0 flex-1 bg-transparent text-[12px] text-texto outline-none placeholder:text-texto-3"
          />
        </label>
        {children}
      </div>
      {(algum || total !== undefined) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
          {total !== undefined && (
            <span className="mr-1 text-texto-2" aria-live="polite">
              {total.toLocaleString("pt-BR")} {total === 1 ? "resultado" : "resultados"}
            </span>
          )}
          {filtros.map((f) => (
            <span key={f.id} className="inline-flex h-6 items-center gap-1 border border-acento-borda bg-acento-suave pr-0.5 pl-2 text-acento">
              {f.rotulo}
              {onRemover && (
                <button type="button" onClick={() => onRemover(f.id)} aria-label={`Remover filtro ${f.rotulo}`} className="flex h-5 w-5 items-center justify-center hover:bg-acento-borda">
                  <Icone nome="fechar" tamanho={12} />
                </button>
              )}
            </span>
          ))}
          {algum && onLimpar && (
            <button type="button" onClick={onLimpar} className="ml-1 text-texto-2 underline underline-offset-2 hover:text-texto">
              Limpar tudo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Paginação com "…" e o intervalo mostrado ("21–40 de 312"). */
export function Paginacao({ pagina, porPagina, total, onChange }: { pagina: number; porPagina: number; total: number; onChange: (p: number) => void }) {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const ini = total ? (pagina - 1) * porPagina + 1 : 0;
  const fim = Math.min(total, pagina * porPagina);
  const btn = "flex h-7 min-w-7 items-center justify-center border px-1.5 text-[12px] disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-[11.5px] text-texto-2">
        {ini.toLocaleString("pt-BR")}–{fim.toLocaleString("pt-BR")} de {total.toLocaleString("pt-BR")}
      </span>
      <div className="flex items-center gap-0.5">
        <button type="button" className={`${btn} border-linha-forte bg-painel text-texto hover:bg-acento-suave`} disabled={pagina <= 1} onClick={() => onChange(pagina - 1)} aria-label="Página anterior">
          <Icone nome="voltar" tamanho={14} />
        </button>
        {paginasVisiveis(pagina, paginas).map((p, i) =>
          p === "…" ? (
            <span key={`r${i}`} className="px-1 text-texto-3">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              aria-current={p === pagina ? "page" : undefined}
              onClick={() => onChange(p)}
              className={`${btn} font-mono ${p === pagina ? "border-acento bg-acento text-white" : "border-linha-forte bg-painel text-texto hover:bg-acento-suave"}`}
            >
              {p}
            </button>
          ),
        )}
        <button type="button" className={`${btn} border-linha-forte bg-painel text-texto hover:bg-acento-suave`} disabled={pagina >= paginas} onClick={() => onChange(pagina + 1)} aria-label="Próxima página">
          <Icone nome="seta" tamanho={14} />
        </button>
      </div>
    </nav>
  );
}

/**
 * Abas de documento — a fileira de arquivos abertos na área central (o par
 * das abas de DOCK do AreaTrabalho, que são painéis fixos). Regras:
 *  - aba ativa "conectada" ao painel (borda inferior interrompida, fundo do
 *    painel), inativas discretas — leitura de onde se está em 1 olhar;
 *  - "•" na aba com alteração não salva (ecoa o GuardaAlteracoes);
 *  - Ctrl+PageDown/PageUp alterna abas, como nos editores desktop — ignorado
 *    quando o foco está em campo editável (o editor dono do atalho vence);
 *  - fechar aba suja chama onFechar normal: a confirmação de perda é do host.
 */
import { useEffect } from "react";
import { Icone } from "../base/icones";

export interface AbaDocumento {
  id: string;
  titulo: string;
  /** Há alteração não salva (mostra "•"). */
  sujo?: boolean;
}

/** Campo editável tem seus próprios atalhos de navegação por página. */
function eEditavel(alvo: EventTarget | null): boolean {
  const el = alvo as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
}

export function AbasDocumento({
  abas,
  ativa,
  onAtivar,
  onFechar,
  onNovo,
}: {
  abas: AbaDocumento[];
  /** Omitida = primeira aba. */
  ativa?: string;
  onAtivar: (id: string) => void;
  onFechar: (id: string) => void;
  /** Presente = mostra o botão "+". */
  onNovo?: () => void;
}) {
  const atual = ativa ?? abas[0]?.id;

  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (!e.ctrlKey || (e.key !== "PageDown" && e.key !== "PageUp")) return;
      if (eEditavel(e.target)) return;
      const i = abas.findIndex((a) => a.id === atual);
      if (i < 0) return;
      e.preventDefault();
      onAtivar(abas[(i + (e.key === "PageDown" ? 1 : -1) + abas.length) % abas.length].id);
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [abas, atual, onAtivar]);

  return (
    <div role="tablist" aria-label="Documentos abertos" className="flex h-8 shrink-0 items-end gap-0.5 border-b border-linha bg-painel-2 px-1 pt-1">
      {abas.map((a) => {
        const sel = a.id === atual;
        return (
          <div
            key={a.id}
            className={`group/tab flex items-center border px-2 text-[12px] transition-all duration-[var(--cr-dur-base)] ease-[var(--cr-ease-spring-snappy)] motion-reduce:transition-none ${
              sel
                ? "-mb-px border-linha-forte border-b-0 bg-painel text-texto"
                : "border-transparent text-texto-2 hover:bg-painel hover:text-texto"
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={sel}
              title={a.sujo ? `${a.titulo} (não salvo)` : a.titulo}
              onClick={() => onAtivar(a.id)}
              className="flex h-7 max-w-56 items-center gap-1 truncate"
            >
              {a.sujo && (
                <span aria-hidden="true" className="font-bold">
                  •
                </span>
              )}
              <span className="truncate">{a.titulo}</span>
            </button>
            <button
              type="button"
              aria-label={`Fechar ${a.titulo}`}
              title={`Fechar ${a.titulo}`}
              onClick={(e) => {
                e.stopPropagation();
                onFechar(a.id);
              }}
              className="ml-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-texto-3 opacity-0 hover:bg-linha hover:text-texto focus-visible:opacity-100 group-hover/tab:opacity-100"
            >
              <Icone nome="fechar" tamanho={12} />
            </button>
          </div>
        );
      })}
      {onNovo && (
        <button
          type="button"
          aria-label="Novo documento"
          title="Novo documento"
          onClick={onNovo}
          className="mb-0.5 ml-1 flex h-6 w-6 shrink-0 items-center justify-center text-texto-2 hover:text-texto"
        >
          <Icone nome="mais" tamanho={16} />
        </button>
      )}
    </div>
  );
}

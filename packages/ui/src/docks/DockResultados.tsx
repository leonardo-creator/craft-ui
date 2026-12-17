/**
 * Painel de resultados ancorado na base da área de trabalho (lacuna L06).
 * Antes cada resultado era um `absolute` que empilhava sobre o anterior e
 * os painéis se sobrepunham; aqui N resultados = N abas num dock único,
 * com altura arrastável, recolhimento e indicador de desatualizado.
 * Funciona sozinho (estado interno) ou controlado (`ativa`/`altura`/
 * `colapsado` + callbacks). Para hospedar no `AreaTrabalho`, use-o como
 * `conteudo` de um `PainelDock` do slot "baixo" — não depende dele.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icone } from "../base/icones";

export interface ResultadoPainel {
  id: string;
  titulo: string;
  conteudo: ReactNode;
  /** A fonte mudou depois de gerar este resultado — ponto âmbar na aba. */
  desatualizado?: boolean;
}

const ALTURA_MIN = 120;
const ALTURA_MAX = 600;
const ALTURA_PADRAO = 240;

export function DockResultados({
  resultados,
  ativa,
  onAtivar,
  onFechar,
  altura = ALTURA_PADRAO,
  onAltura,
  colapsado = false,
  onColapsar,
}: {
  /** Resultados abertos — cada um vira uma aba. Vazio = o painel some. */
  resultados: ResultadoPainel[];
  /** Aba ativa; padrão = a primeira. */
  ativa?: string;
  onAtivar?: (id: string) => void;
  onFechar?: (id: string) => void;
  /** Altura do painel em px (padrão 240; arrasto limita a 120–600). */
  altura?: number;
  onAltura?: (px: number) => void;
  colapsado?: boolean;
  onColapsar?: (recolher: boolean) => void;
}) {
  const uid = useId();
  const [aba, setAba] = useState<string | undefined>(ativa);
  const [h, setH] = useState(altura);
  const [recolhido, setRecolhido] = useState(colapsado);
  const refsAbas = useRef(new Map<string, HTMLDivElement>());

  // Controlado quando o dono passa a prop; sem prop, o estado interno manda.
  useEffect(() => setAba(ativa), [ativa]);
  useEffect(() => setH(altura), [altura]);
  useEffect(() => setRecolhido(colapsado), [colapsado]);

  if (!resultados.length) return null;

  const atual = resultados.find((r) => r.id === aba) ?? resultados[0];

  function limitar(px: number) {
    return Math.max(ALTURA_MIN, Math.min(ALTURA_MAX, Math.round(px)));
  }

  function ativar(id: string) {
    setAba(id);
    onAtivar?.(id);
  }

  function fechar(id: string) {
    const i = resultados.findIndex((r) => r.id === id);
    const vizinha = resultados[i + 1] ?? resultados[i - 1];
    onFechar?.(id);
    if (id !== atual.id) return;
    if (vizinha) ativar(vizinha.id); // fechar a ativa passa o bastão à vizinha
    else setAba(undefined);
  }

  // Alça na borda superior: arrastar para CIMA aumenta a altura (dock na base).
  function arrastar(e: React.MouseEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    const y0 = e.clientY;
    const base = h;
    const mover = (ev: MouseEvent) => {
      const nova = limitar(base + (y0 - ev.clientY));
      setH(nova);
      onAltura?.(nova);
    };
    const soltar = () => {
      window.removeEventListener("mousemove", mover);
      window.removeEventListener("mouseup", soltar);
    };
    window.addEventListener("mousemove", mover);
    window.addEventListener("mouseup", soltar);
  }

  function alternarRecolher(recolher: boolean) {
    setRecolhido(recolher);
    onColapsar?.(recolher);
  }

  function teclas(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      // Esc nas abas NÃO fecha o painel — só devolve o foco à página.
      e.stopPropagation();
      e.currentTarget.blur();
      return;
    }
    if (e.altKey && /^[1-9]$/.test(e.key)) {
      const r = resultados[Number(e.key) - 1];
      if (r) {
        e.preventDefault();
        ativar(r.id);
        refsAbas.current.get(r.id)?.focus();
      }
      return;
    }
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const i = resultados.indexOf(atual);
      const prox = resultados[(i + (e.key === "ArrowRight" ? 1 : resultados.length - 1)) % resultados.length];
      ativar(prox.id);
      refsAbas.current.get(prox.id)?.focus();
    }
  }

  if (recolhido) {
    return (
      <div className="flex h-7 shrink-0 items-center gap-1.5 border-t border-linha bg-painel-2 px-2">
        <button
          type="button"
          title="Expandir painel de resultados"
          aria-label="Expandir painel de resultados"
          aria-expanded={false}
          onClick={() => alternarRecolher(false)}
          className="flex items-center gap-1 text-[11px] text-texto-2 hover:text-acento transition-colors duration-[var(--cr-dur-base)] ease-[var(--cr-ease-spring-snappy)] motion-reduce:transition-none"
        >
          <Icone nome="setaBaixo" tamanho={13} className="rotate-180" />
          {atual.titulo}
          {resultados.length > 1 && <span className="text-texto-3">({resultados.length})</span>}
        </button>
        {atual.desatualizado && <span title="Resultado desatualizado" className="h-1.5 w-1.5 rounded-full bg-alerta" />}
      </div>
    );
  }

  return (
    <section aria-label="Resultados" className="flex shrink-0 flex-col border-t border-linha bg-painel" style={{ height: limitar(h) }}>
      <div
        role="separator"
        aria-orientation="horizontal"
        title="Arraste para redimensionar (duplo clique restaura)"
        onMouseDown={arrastar}
        onDoubleClick={() => {
          setH(ALTURA_PADRAO);
          onAltura?.(ALTURA_PADRAO);
        }}
        className="h-1 shrink-0 cursor-row-resize bg-linha hover:bg-acento"
      />
      <div className="flex h-7 shrink-0 items-stretch border-b border-linha bg-painel-2">
        <div role="tablist" aria-label="Resultados" className="flex min-w-0 flex-1 overflow-x-auto">
          {resultados.map((r) => (
            <div
              key={r.id}
              ref={(el) => {
                if (el) refsAbas.current.set(r.id, el);
                else refsAbas.current.delete(r.id);
              }}
              role="tab"
              id={`${uid}-aba-${r.id}`}
              aria-selected={r.id === atual.id}
              aria-controls={`${uid}-painel`}
              tabIndex={r.id === atual.id ? 0 : -1}
              onClick={() => ativar(r.id)}
              onKeyDown={teclas}
              className={`group flex shrink-0 cursor-default select-none items-center gap-1.5 border-r border-linha px-2 text-[11px] outline-none transition-[color,background-color,box-shadow] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-spring-snappy)] motion-reduce:transition-none ${
                r.id === atual.id ? "bg-painel font-semibold text-texto shadow-[inset_0_2px_0_var(--cr-acento)]" : "text-texto-2 hover:text-texto"
              }`}
            >
              {r.desatualizado && <span title="Resultado desatualizado" className="h-1.5 w-1.5 shrink-0 rounded-full bg-alerta" />}
              <span className="whitespace-nowrap">{r.titulo}</span>
              <button
                type="button"
                title={`Fechar ${r.titulo}`}
                aria-label={`Fechar ${r.titulo}`}
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  fechar(r.id);
                }}
                className="flex h-4 w-4 items-center justify-center text-texto-3 opacity-0 hover:text-erro focus-visible:opacity-100 group-hover:opacity-100"
              >
                <Icone nome="fechar" tamanho={11} />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          title="Recolher painel de resultados"
          aria-label="Recolher painel de resultados"
          aria-expanded
          onClick={() => alternarRecolher(true)}
          className="flex w-7 shrink-0 items-center justify-center text-texto-3 hover:text-texto"
        >
          <Icone nome="setaBaixo" tamanho={14} />
        </button>
      </div>
      <div
        role="tabpanel"
        id={`${uid}-painel`}
        aria-labelledby={`${uid}-aba-${atual.id}`}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-auto p-2 text-[12px] text-texto tabular-nums transition-opacity duration-[var(--cr-dur-base)] ease-[var(--cr-ease-spring-snappy)] motion-reduce:transition-none"
      >
        {atual.conteudo}
      </div>
    </section>
  );
}

import { useMemo, useState } from "react";
import { EstadoVazio, Icone } from "@craft/ui/core";
import registryJson from "@craft/ui/registry.json";
import { CabecalhoPagina } from "../vitrine";

interface ComponenteCatalogo {
  name: string;
  entrypoint: string;
  category: string;
  description: string;
  props: string[];
  tokensUsed: string[];
  snippet: string;
}

const registry = registryJson as unknown as {
  version: string;
  components: ComponenteCatalogo[];
};

const ENTRYPOINTS = ["core", "motion", "app", "marketing", "engineering", "viewport"] as const;
type Entrypoint = (typeof ENTRYPOINTS)[number];

const ROTA_VITRINE: Record<string, string> = {
  core: "primitivas",
  motion: "motion",
  app: "app",
  marketing: "efeitos",
  engineering: "workbench",
  viewport: "viewport3d",
};

function textoUso(componente: ComponenteCatalogo) {
  return `import { ${componente.name} } from "@craft/ui/${componente.entrypoint}";\n${componente.snippet}`;
}
function BotaoCopiarUso({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  function marcar() {
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 1600);
  }

  function copiar() {
    const fallback = () => {
      const area = document.createElement("textarea");
      area.value = texto;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        if (document.execCommand("copy")) marcar();
      } finally {
        document.body.removeChild(area);
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(texto).then(marcar, fallback);
    } else {
      fallback();
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-linha bg-painel px-2 text-[11.5px] text-texto-2 transition-colors hover:border-acento hover:text-acento"
    >
      <Icone nome={copiado ? "ok" : "copiar"} tamanho={13} />
      {copiado ? "Copiado!" : "Copiar uso"}
    </button>
  );
}
export function CatalogoUniversal() {
  const [busca, setBusca] = useState("");
  const [camada, setCamada] = useState<"todos" | Entrypoint>("todos");

  const contagem = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const c of registry.components) mapa[c.entrypoint] = (mapa[c.entrypoint] ?? 0) + 1;
    return mapa;
  }, []);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return registry.components.filter((c) => {
      if (camada !== "todos" && c.entrypoint !== camada) return false;
      if (!termo) return true;
      const alvo = [c.name, c.description, c.category, c.entrypoint, ...c.props, ...c.tokensUsed]
        .join(" ")
        .toLocaleLowerCase("pt-BR");
      return alvo.includes(termo);
    });
  }, [busca, camada]);

  const limpar = () => {
    setBusca("");
    setCamada("todos");
  };

  const total = registry.components.length;

  return (
    <article className="mx-auto w-full min-w-0 max-w-[1180px] overflow-x-clip px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Visão geral · Catálogo Universal"
        titulo="Todos os componentes reais do @craft/ui"
        resumo="Explore o catálogo completo do design system com busca instantânea por nome, descrição, categoria, props e tokens --cr-*, filtros por entrypoint e código de uso copiável."
        complemento={
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-acento-borda bg-acento-suave px-3 py-1 font-mono text-[10px] leading-relaxed font-semibold uppercase tracking-[0.08em] text-acento">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-acento" />
            <span className="min-w-0">
              {registry.components.length} componentes reais em 6 entrypoints · v{registry.version}
            </span>
          </span>
        }
      />
      <div className="mt-6 grid min-w-0 max-w-full gap-3">
        <div className="flex h-9 min-w-0 items-center gap-2 rounded-md border border-linha bg-painel px-2.5 focus-within:border-acento">
          <Icone nome="buscar" tamanho={14} className="shrink-0 text-texto-3" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, descrição, categoria, prop ou token --cr-*…"
            aria-label="Buscar componente no catálogo"
            className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-texto-3"
          />
          {busca && (
            <button
              type="button"
              onClick={() => setBusca("")}
              aria-label="Limpar busca"
              className="shrink-0 text-texto-3 hover:text-texto"
            >
              <Icone nome="fechar" tamanho={13} />
            </button>
          )}
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por entrypoint">
          <button
            type="button"
            aria-pressed={camada === "todos"}
            onClick={() => setCamada("todos")}
            className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] transition-colors ${
              camada === "todos"
                ? "border-acento bg-acento-suave font-semibold text-acento"
                : "border-linha bg-painel text-texto-2 hover:border-acento-borda"
            }`}
          >
            Todos
            <span className="font-mono text-[10px] opacity-75">{total}</span>
          </button>
          {ENTRYPOINTS.map((ep) => (
            <button
              key={ep}
              type="button"
              aria-pressed={camada === ep}
              onClick={() => setCamada(ep)}
              className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 font-mono text-[11px] transition-colors ${
                camada === ep
                  ? "border-acento bg-acento-suave font-semibold text-acento"
                  : "border-linha bg-painel text-texto-2 hover:border-acento-borda"
              }`}
            >
              {ep}
              <span className="text-[10px] opacity-75">{contagem[ep] ?? 0}</span>
            </button>
          ))}
          <span className="ml-auto shrink-0 font-mono text-[10.5px] text-texto-3">
            {filtrados.length} de {total}
          </span>
        </div>
      </div>
      {filtrados.length === 0 ? (
        <div className="mt-6 min-w-0 overflow-hidden rounded-xl border border-linha bg-painel">
          <EstadoVazio
            icone="buscar"
            titulo="Nenhum componente encontrado"
            acao={
              <button
                type="button"
                onClick={limpar}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-linha-forte bg-painel px-3 text-[12px] text-texto transition-colors hover:border-acento-borda hover:bg-acento-suave hover:text-acento"
              >
                <Icone nome="fechar" tamanho={13} /> Limpar filtros
              </button>
            }
          >
            Nada corresponde à busca atual. Tente outro termo ou remova o filtro de entrypoint.
          </EstadoVazio>
        </div>
      ) : (
        <div className="mt-6 grid min-w-0 max-w-full grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((c, i) => {
            const rota = ROTA_VITRINE[c.entrypoint] ?? "primitivas";
            return (
              <article
                key={`${c.entrypoint}-${c.name}-${i}`}
                className="cartao-elevado flex min-w-0 flex-col rounded-xl bg-painel p-4"
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <h2 className="min-w-0 break-words text-[14px] font-semibold leading-tight tracking-[-0.01em] text-texto">
                    {c.name}
                  </h2>
                  <span className="shrink-0 rounded-md border border-acento-borda bg-acento-suave px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-acento">
                    @craft/ui/{c.entrypoint}
                  </span>
                </div>
                <span className="mt-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-texto-3">
                  {c.category}
                </span>
                <p className="mt-2 min-w-0 flex-1 break-words text-[12px] leading-relaxed text-texto-2">{c.description}</p>
                {c.props.length > 0 && (
                  <div className="mt-3 flex min-w-0 flex-wrap gap-1">
                    {c.props.slice(0, 5).map((p) => (
                      <span
                        key={p}
                        className="max-w-full truncate rounded-full border border-linha bg-painel-2 px-2 py-0.5 font-mono text-[9.5px] text-texto-3"
                      >
                        {p}
                      </span>
                    ))}
                    {c.props.length > 5 && (
                      <span className="rounded-full border border-linha bg-painel-2 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-acento">
                        +{c.props.length - 5}
                      </span>
                    )}
                  </div>
                )}
                <div className="mt-3 flex min-w-0 flex-wrap items-center gap-1.5 border-t border-linha pt-3">
                  <BotaoCopiarUso texto={textoUso(c)} />
                  <a
                    href={`#/${rota}`}
                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-linha-forte bg-painel px-2 text-[11.5px] font-medium text-texto transition-colors hover:border-acento-borda hover:bg-acento-suave hover:text-acento"
                  >
                    Ver ao vivo <span aria-hidden="true">→</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </article>
  );
}

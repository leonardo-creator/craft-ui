import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  Avisos,
  DENSIDADES,
  DISCIPLINAS,
  Icone,
  METADADOS_DISCIPLINAS,
  PRODUTOS,
  PaletaComandos,
  ProvedorComandos,
  aplicarTema,
  useComandos,
  type Comando,
  type DensidadeTema,
  type Disciplina,
  type Produto,
} from "@craft/ui";
import { GRUPOS, ROTAS, rotaPorId, type Tema } from "./rotas";

const CHAVE_TEMA = "galeria:tema";
const CHAVE_DISCIPLINA = "galeria:disciplina";
const CHAVE_DENSIDADE = "galeria:densidade";
const CHAVE_PRODUTO = "galeria:produto";

const LINKS_HOME: { rotulo: string; href: string }[] = [
  { rotulo: "Catálogo 120+", href: "#/catalogo" },
  { rotulo: "Efeitos", href: "#/efeitos" },
  { rotulo: "Primitivas", href: "#/primitivas" },
  { rotulo: "SaaS & IA", href: "#/app" },
  { rotulo: "Engenharia", href: "#/workbench" },
];

interface Preferencias {
  tema: Tema;
  disciplina: Disciplina;
  produto: Produto | null;
  densidade: DensidadeTema;
}

function lerHash() {
  const id = location.hash.replace("#/", "");
  return rotaPorId(id) ? id : "inicio";
}

function lerPreferencias(): Preferencias {
  let tema: Tema = "escuro";
  let disciplina: Disciplina = "atlas";
  let produto: Produto | null = null;
  let densidade: DensidadeTema = "confortavel";
  try {
    const salvoTema = localStorage.getItem(CHAVE_TEMA);
    if (salvoTema === "claro" || salvoTema === "escuro") tema = salvoTema;
    const salvaDisciplina = localStorage.getItem(CHAVE_DISCIPLINA);
    if (salvaDisciplina && (DISCIPLINAS as readonly string[]).includes(salvaDisciplina)) {
      disciplina = salvaDisciplina as Disciplina;
    }
    const salvoProduto = localStorage.getItem(CHAVE_PRODUTO);
    if (salvoProduto && (PRODUTOS as readonly string[]).includes(salvoProduto)) {
      produto = salvoProduto as Produto;
    }
    const salvaDensidade = localStorage.getItem(CHAVE_DENSIDADE);
    if (salvaDensidade && (DENSIDADES as readonly string[]).includes(salvaDensidade)) {
      densidade = salvaDensidade as DensidadeTema;
    }
  } catch {
    /* sem storage: preferências padrão */
  }
  return { tema, disciplina, produto, densidade };
}

/** Marca da vitrine: prancha quadriculada com diagonal e nós. */
function Marca() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="var(--cr-acento)" />
      <path d="M8 1.5v21M16 1.5v21M1.5 8h21M1.5 16h21" stroke="var(--cr-painel)" strokeOpacity=".32" strokeWidth="1" />
      <path d="M5.5 18.5L18.5 5.5" stroke="var(--cr-painel)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="5.5" cy="18.5" r="2" fill="var(--cr-painel)" />
      <circle cx="18.5" cy="5.5" r="2" fill="var(--cr-painel)" />
    </svg>
  );
}

function IconeSol() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function IconeLua() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

function BotaoPaleta() {
  const { abrirPaleta } = useComandos();
  return (
    <button
      type="button"
      onClick={() => abrirPaleta(true)}
      aria-label="Abrir paleta de comandos (Ctrl+K)"
      title="Abrir paleta de comandos (Ctrl+K)"
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-linha bg-painel-2 px-2 text-[11px] text-texto-3 transition-colors hover:border-acento-borda hover:text-acento"
    >
      <Icone nome="buscar" tamanho={13} />
      <kbd className="border-0 bg-transparent p-0">Ctrl+K</kbd>
    </button>
  );
}

export function App() {
  const [prefs] = useState(() => {
    const p = lerPreferencias();
    if (typeof document !== "undefined") {
      if (p.produto) aplicarTema({ modo: p.tema, produto: p.produto, densidade: p.densidade });
      else aplicarTema({ modo: p.tema, disciplina: p.disciplina, densidade: p.densidade });
    }
    return p;
  });
  const [tema, setTemaEstado] = useState<Tema>(prefs.tema);
  const [disciplina, setDisciplinaEstado] = useState<Disciplina>(prefs.disciplina);
  const [produto, setProdutoEstado] = useState<Produto | null>(prefs.produto);
  const [densidade, setDensidadeEstado] = useState<DensidadeTema>(prefs.densidade);
  const [pag, setPag] = useState(lerHash);
  const [aberto, setAberto] = useState(false);
  const [filtro, setFiltro] = useState("");
  const busca = useRef<HTMLInputElement>(null);
  const definirTema = (novo: Tema) => {
    if (produto) aplicarTema({ modo: novo, produto, densidade });
    else aplicarTema({ modo: novo, disciplina, densidade });
    try {
      localStorage.setItem(CHAVE_TEMA, novo);
    } catch {
      /* ok */
    }
    setTemaEstado(novo);
  };

  const definirDisciplina = (nova: Disciplina) => {
    aplicarTema({ modo: tema, disciplina: nova, densidade });
    try {
      localStorage.setItem(CHAVE_DISCIPLINA, nova);
      localStorage.removeItem(CHAVE_PRODUTO);
    } catch {
      /* ok */
    }
    setProdutoEstado(null);
    setDisciplinaEstado(nova);
  };

  const definirProduto = (novo: Produto) => {
    aplicarTema({ modo: tema, produto: novo, densidade });
    try {
      localStorage.setItem(CHAVE_PRODUTO, novo);
    } catch {
      /* ok */
    }
    setProdutoEstado(novo);
  };

  const definirDensidade = (nova: DensidadeTema) => {
    if (produto) aplicarTema({ modo: tema, produto, densidade: nova });
    else aplicarTema({ modo: tema, disciplina, densidade: nova });
    try {
      localStorage.setItem(CHAVE_DENSIDADE, nova);
    } catch {
      /* ok */
    }
    setDensidadeEstado(nova);
  };
  useEffect(() => {
    const aoMudarHash = () => {
      setPag(lerHash());
      setAberto(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", aoMudarHash);
    return () => window.removeEventListener("hashchange", aoMudarHash);
  }, []);

  // "/" leva à busca global, como em toda documentação
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
      if (e.key !== "/" || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const alvo = e.target as HTMLElement | null;
      if (alvo?.closest("input, textarea, select, [contenteditable=true], canvas, svg")) return;
      if (document.querySelector('[aria-modal="true"], [role="dialog"]')) return;
      e.preventDefault();
      busca.current?.focus();
      busca.current?.select();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);
  const ir = (id: string) => {
    const destino = rotaPorId(id) ? id : "inicio";
    if (location.hash !== `#/${destino}`) location.hash = `#/${destino}`;
    setPag(destino);
    setAberto(false);
    window.scrollTo(0, 0);
  };

  const rota = rotaPorId(pag) ?? ROTAS[0];

  useEffect(() => {
    document.title = rota.id === "inicio" ? "craft/ui — Vitrine de componentes" : `${rota.titulo} · craft/ui`;
  }, [rota]);

  const termo = filtro.trim().toLocaleLowerCase("pt-BR");
  const visiveis = useMemo(
    () =>
      ROTAS.filter(
        (r) =>
          !termo ||
          `${r.titulo} ${r.descricao} ${r.grupo} ${(r.componentes ?? []).join(" ")}`
            .toLocaleLowerCase("pt-BR")
            .includes(termo),
      ),
    [termo],
  );
  const comandos = useMemo<Comando[]>(() => {
    const navegacao: Comando[] = ROTAS.map((r) => ({
      id: `ir-${r.id}`,
      rotulo: `Ir para ${r.titulo}`,
      icone: r.icone,
      categoria: "Navegação",
      descricao: r.descricao,
      ativo: pag === r.id,
      executar: () => ir(r.id),
    }));
    const temaComandos: Comando[] = [
      { id: "tema-claro", rotulo: "Tema claro", categoria: "Tema", ativo: tema === "claro", executar: () => definirTema("claro") },
      { id: "tema-escuro", rotulo: "Tema escuro", categoria: "Tema", ativo: tema === "escuro", executar: () => definirTema("escuro") },
    ];
    const densidadeComandos: Comando[] = DENSIDADES.map((d) => ({
      id: `densidade-${d}`,
      rotulo: `Densidade ${d}`,
      icone: "grade",
      categoria: "Densidade",
      ativo: densidade === d,
      executar: () => definirDensidade(d),
    }));    const disciplinaComandos: Comando[] = DISCIPLINAS.map((d) => ({
      id: `disciplina-${d}`,
      rotulo: `Disciplina ${METADADOS_DISCIPLINAS[d].rotuloCurto}`,
      descricao: METADADOS_DISCIPLINAS[d].nome,
      icone: "camadas",
      categoria: "Disciplina",
      ativo: !produto && disciplina === d,
      executar: () => definirDisciplina(d),
    }));
    const produtoComandos: Comando[] = PRODUTOS.map((p) => ({
      id: `produto-${p}`,
      rotulo: `Produto ${p}`,
      icone: "projetos",
      categoria: "Produto",
      ativo: produto === p,
      executar: () => definirProduto(p),
    }));
    return [...navegacao, ...temaComandos, ...densidadeComandos, ...disciplinaComandos, ...produtoComandos];
  }, [tema, disciplina, produto, densidade, pag]);

  const Componente = rota.Componente;
  const corIdentidade = produto
    ? "var(--cr-acento)"
    : tema === "claro"
      ? METADADOS_DISCIPLINAS[disciplina].corClaro
      : METADADOS_DISCIPLINAS[disciplina].corEscuro;
  const identidadeValor = produto ? `produto:${produto}` : `disciplina:${disciplina}`;
  const nomeIdentidade = produto ? `Produto ${produto}` : METADADOS_DISCIPLINAS[disciplina].nome;
  const ehInicio = pag === "inicio";
  return (
    <ProvedorComandos comandos={comandos}>
      <div className="flex min-h-screen flex-col overflow-x-clip bg-fundo text-texto">
        <header className={`sticky z-30 flex h-[52px] shrink-0 items-center gap-2 px-3 sm:gap-3 sm:px-4 ${ehInicio ? "vidro-flutuante top-2 mx-2 rounded-xl sm:mx-3" : "top-0 border-b border-linha bg-painel/95 backdrop-blur"}`}>
          <button
            type="button"
            onClick={() => setAberto(true)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-texto-2 hover:bg-painel-2 hover:text-texto md:hidden"
            aria-label="Abrir menu"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>

          <a href="#/inicio" className="flex shrink-0 items-center gap-2" aria-label="craft/ui — início">
            <Marca />
            <span className="hidden flex-col leading-none sm:flex">
              <span className="titulo-vitrine text-[14px] font-bold">craft/ui</span>
              <span className="mt-0.5 font-mono text-[9.5px] text-texto-3">Design System Universal</span>
            </span>
          </a>
          {ehInicio && (
            <nav aria-label="Navegação principal" className="hidden min-w-0 items-center gap-0.5 lg:flex">
              {LINKS_HOME.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="rounded-md px-2 py-1.5 text-[12px] font-medium text-texto-2 transition-colors hover:bg-painel-2 hover:text-texto"
                >
                  {l.rotulo}
                </a>
              ))}
            </nav>
          )}
          <div className={`flex min-w-0 flex-1 items-center gap-1.5 sm:mx-2 sm:max-w-md sm:gap-2 ${ehInicio ? "lg:hidden" : ""}`}>
            <div className="flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-linha bg-painel-2 px-2 focus-within:border-acento sm:gap-2">
              <Icone nome="buscar" tamanho={14} className="shrink-0 text-texto-3" />
              <input
                ref={busca}
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && visiveis[0]) {
                    ir(visiveis[0].id);
                    setFiltro("");
                    busca.current?.blur();
                  } else if (e.key === "Escape") {
                    setFiltro("");
                    busca.current?.blur();
                  }
                }}
                placeholder="Buscar componente…"
                aria-label="Buscar componente na vitrine"
                className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-texto-3"
              />
              <kbd className="shrink-0 sm:hidden">/</kbd>
            </div>
            <div className="hidden shrink-0 sm:block">
              <BotaoPaleta />
            </div>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            {ehInicio && (
              <div className="hidden lg:block">
                <BotaoPaleta />
              </div>
            )}
            <label
              className="relative hidden h-8 items-center gap-1.5 rounded-md border border-linha bg-painel-2 px-2 focus-within:border-acento sm:flex"
              title="Densidade da interface — compacta, confortavel ou editorial"
            >
              <span className="pointer-events-none font-mono text-[10px] uppercase tracking-wide text-texto-3">Den</span>
              <select
                aria-label="Densidade"
                value={densidade}
                onChange={(e) => definirDensidade(e.target.value as DensidadeTema)}
                className="w-[86px] cursor-pointer appearance-none truncate bg-transparent pr-4 text-[12px] font-medium text-texto outline-none"
              >
                {DENSIDADES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <Icone nome="setaBaixo" tamanho={12} className="pointer-events-none absolute right-1.5 text-texto-3" />
            </label>
            <div role="group" aria-label="Tema" className="flex h-8 overflow-hidden rounded-md border border-linha bg-painel-2">
              <button
                type="button"
                aria-pressed={tema === "claro"}
                aria-label="Tema claro"
                title="Tema claro"
                onClick={() => definirTema("claro")}
                className={`flex h-full w-8 items-center justify-center transition-colors ${tema === "claro" ? "bg-acento-suave text-acento" : "text-texto-3 hover:text-texto"}`}
              >
                <IconeSol />
              </button>
              <button
                type="button"
                aria-pressed={tema === "escuro"}
                aria-label="Tema escuro"
                title="Tema escuro"
                onClick={() => definirTema("escuro")}
                className={`flex h-full w-8 items-center justify-center border-l border-linha transition-colors ${tema === "escuro" ? "bg-acento-suave text-acento" : "text-texto-3 hover:text-texto"}`}
              >
                <IconeLua />
              </button>
            </div>
            <label
              className="relative flex h-8 items-center gap-1.5 rounded-md border border-linha bg-painel-2 px-2 focus-within:border-acento"
              title={`${nomeIdentidade} — identidade visual de toda a vitrine`}
            >
              <span className="pointer-events-none h-2.5 w-2.5 shrink-0 rounded-full border border-linha-forte" style={{ background: corIdentidade }} />
              <select
                aria-label="Identidade visual"
                value={identidadeValor}
                onChange={(e) => {
                  const [tipo, valor] = e.target.value.split(":");
                  if (tipo === "produto") definirProduto(valor as Produto);
                  else definirDisciplina(valor as Disciplina);
                }}
                className="w-[86px] cursor-pointer appearance-none truncate bg-transparent pr-4 text-[12px] font-medium text-texto outline-none sm:w-[116px]"
              >
                <optgroup label="Produtos SaaS">
                  {PRODUTOS.map((p) => (
                    <option key={p} value={`produto:${p}`}>
                      {p}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Disciplinas Craft">
                  {DISCIPLINAS.map((d) => (
                    <option key={d} value={`disciplina:${d}`}>
                      {METADADOS_DISCIPLINAS[d].rotuloCurto}
                    </option>
                  ))}
                </optgroup>
              </select>
              <Icone nome="setaBaixo" tamanho={12} className="pointer-events-none absolute right-1.5 text-texto-3" />
            </label>
          </div>
        </header>

        <div className="flex min-w-0 flex-1">
          {aberto && <div className="veu fixed inset-0 z-40 md:hidden" onClick={() => setAberto(false)} aria-hidden="true" />}

          {(!ehInicio || aberto) && (
          <aside
            aria-label="Seções da vitrine"
            className={`gaveta fixed inset-y-0 left-0 z-50 flex w-64 max-w-[84vw] flex-col border-r border-linha bg-painel ${
              ehInicio
                ? "md:hidden"
                : "md:sticky md:top-[52px] md:z-10 md:h-[calc(100vh-52px)] md:w-[236px] md:shrink-0 md:translate-x-0"
            } ${aberto ? "translate-x-0" : "-translate-x-full max-md:invisible"}`}
          >
            <div className="flex items-center justify-between px-4 pt-4 pb-2 md:hidden">
              <a href="#/inicio" onClick={() => setAberto(false)} className="flex items-center gap-2">
                <Marca />
                <span className="titulo-vitrine text-[15px] font-bold">craft/ui</span>
              </a>
              <button
                type="button"
                onClick={() => setAberto(false)}
                aria-label="Fechar menu"
                className="flex h-8 w-8 items-center justify-center rounded-md text-texto-2 hover:bg-painel-2"
              >
                <Icone nome="fechar" tamanho={16} />
              </button>
            </div>

            <nav aria-label="Navegação da vitrine" className="min-h-0 flex-1 overflow-y-auto px-2.5 pt-3 pb-4 md:pt-4">
              {termo && (
                <p className="px-2 pb-2 font-mono text-[10.5px] text-texto-3">
                  {visiveis.length} resultado(s) para “{filtro}”
                </p>
              )}
              {GRUPOS.map((g) => {
                const itens = visiveis.filter((r) => r.grupo === g);
                if (!itens.length) return null;
                return (
                  <div key={g} className="mt-4 first:mt-0">
                    <div className="px-2 pb-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-texto-3">{g}</div>
                    <ul>                      {itens.map((r) => {
                        const atual = pag === r.id;
                        return (
                          <li key={r.id}>
                            <a
                              href={`#/${r.id}`}
                              aria-current={atual ? "page" : undefined}
                              onClick={() => {
                                setFiltro("");
                                setAberto(false);
                              }}
                              className={`flex items-center gap-2.5 rounded-md border-l-2 px-2.5 py-1.5 text-[13px] transition-colors ${
                                atual
                                  ? "border-acento bg-acento-suave font-semibold text-acento"
                                  : "border-transparent text-texto-2 hover:bg-painel-2 hover:text-texto"
                              }`}
                            >
                              <Icone nome={r.icone} tamanho={15} className={atual ? "" : "text-texto-3"} />
                              <span className="min-w-0 truncate">{r.titulo}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
              {!visiveis.length && (
                <p className="px-2 py-4 text-[12px] leading-relaxed text-texto-3">
                  Nada com “{filtro}”. Tente “tabela”, “3D” ou “diálogo”.
                </p>
              )}
            </nav>

            <div className="flex items-center justify-between border-t border-linha px-4 py-2.5 font-mono text-[10.5px] text-texto-3">
              <span>@craft/ui · v2.4</span>
              <a href="https://github.com/leonardo-creator/craft-ui" target="_blank" rel="noreferrer" className="hover:text-acento">
                GitHub
              </a>
            </div>
          </aside>
          )}
          <main className="min-w-0 flex-1 overflow-x-clip">
            <Suspense fallback={<div className="px-6 py-10 font-mono text-[11.5px] text-texto-3">Carregando…</div>}>
              <Componente
                key={rota.id}
                tema={tema}
                disciplina={disciplina}
                definirTema={definirTema}
                definirDisciplina={definirDisciplina}
                ir={ir}
              />
            </Suspense>
          </main>
        </div>

        <PaletaComandos />
        <Avisos />
      </div>
    </ProvedorComandos>
  );
}
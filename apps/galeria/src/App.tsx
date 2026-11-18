import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Icone } from "@craft/ui";
import { GRUPOS, ROTAS, rotaPorId, type Tema } from "./rotas";

function lerHash() {
  const id = location.hash.replace("#/", "");
  return rotaPorId(id) ? id : "inicio";
}

const PAGINAS_COM_DESENHO = new Set(["vista3d", "prancheta", "area", "comandos", "app"]);

function lerTema(): Tema {
  let t: Tema = "claro";
  try {
    const salvo = localStorage.getItem("galeria:tema");
    if (salvo === "claro" || salvo === "escuro") t = salvo;
    else if (matchMedia("(prefers-color-scheme: dark)").matches) t = "escuro";
  } catch {
    /* sem storage: claro */
  }
  return t;
}

/** Marca da galeria: um quadrado de prancha com grade e uma barra. */
function Marca() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="3" fill="var(--cr-acento)" />
      <path d="M8 1.5v21M16 1.5v21M1.5 8h21M1.5 16h21" stroke="var(--cr-painel)" strokeOpacity=".35" strokeWidth="1" />
      <path d="M5.5 18.5L18.5 5.5" stroke="var(--cr-painel)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="5.5" cy="18.5" r="2" fill="var(--cr-painel)" />
      <circle cx="18.5" cy="5.5" r="2" fill="var(--cr-painel)" />
    </svg>
  );
}

function IconeTema({ tema }: { tema: Tema }) {
  return tema === "escuro" ? (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

export function App() {
  const [pag, setPag] = useState(lerHash);
  const [aberto, setAberto] = useState(false);
  const [filtro, setFiltro] = useState("");
  const busca = useRef<HTMLInputElement>(null);
  const [tema, setTemaEstado] = useState<Tema>(() => {
    const t = lerTema();
    document.documentElement.dataset.tema = t; // síncrono: os tokens já valem no 1º render
    return t;
  });
  const setTema = (t: Tema) => {
    document.documentElement.dataset.tema = t; // antes do render, para o 3D ler as cores certas
    try {
      localStorage.setItem("galeria:tema", t);
    } catch {
      /* ok */
    }
    setTemaEstado(t);
  };

  useEffect(() => {
    const f = () => {
      setPag(lerHash());
      setAberto(false);
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);

  // "/" leva à busca do menu, como em toda documentação
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (e.key === "Escape") setAberto(false);
      if (e.key !== "/" || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      // não rouba o foco de campo, de diálogo aberto nem da prancheta/3D (onde "/" é fração digitada)
      if (alvo.closest("input, textarea, select, [contenteditable=true], canvas, svg") || document.querySelector('[aria-modal="true"], [role="dialog"]')) return;
      if (PAGINAS_COM_DESENHO.has(lerHash())) return; // o editor escuta a janela inteira
      e.preventDefault();
      setAberto(true);
      busca.current?.focus();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  const ir = (p: string) => {
    location.hash = `#/${p}`;
    window.scrollTo(0, 0);
  };

  const rota = rotaPorId(pag)!;
  useEffect(() => {
    document.title = rota.id === "inicio" ? "Galeria @craft/ui" : `${rota.titulo} · @craft/ui`;
  }, [rota]);

  const termo = filtro.trim().toLocaleLowerCase("pt-BR");
  const visiveis = useMemo(
    () => ROTAS.filter((r) => !termo || `${r.titulo} ${r.descricao} ${r.grupo} ${(r.componentes ?? []).join(" ")}`.toLocaleLowerCase("pt-BR").includes(termo)),
    [termo],
  );

  const Pagina = rota.Componente;
  const telaCheia = rota.id === "app";

  return (
    <div className="flex min-h-screen">
      {/* barra superior no celular */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-12 items-center gap-2 border-b border-linha bg-painel px-3 md:hidden">
        <button onClick={() => setAberto(true)} className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-painel-2" aria-label="Abrir menu">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <Marca />
        <span className="titulo-galeria text-[15px] font-bold">craft/ui</span>
        <span className="ml-auto truncate text-[12px] text-texto-2">{rota.id === "inicio" ? "" : rota.titulo}</span>
      </header>

      {aberto && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setAberto(false)} aria-hidden="true" />}

      <nav
        aria-label="Seções da galeria"
        className={`gaveta fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-linha bg-painel md:sticky md:top-0 md:h-screen md:translate-x-0 ${aberto ? "translate-x-0" : "-translate-x-full max-md:invisible"}`}
      >
        <a href="#/inicio" className="flex items-center gap-2.5 px-4 pt-4 pb-3">
          <Marca />
          <span>
            <span className="titulo-galeria block text-[16px] leading-tight font-bold">craft/ui</span>
            <span className="block text-[11px] text-texto-3">Biblioteca de componentes</span>
          </span>
        </a>

        <div className="px-3 pb-2">
          <label className="flex h-8 items-center gap-2 rounded-md border border-linha bg-painel-2 px-2 focus-within:border-acento">
            <Icone nome="buscar" tamanho={14} className="text-texto-3" />
            <input
              ref={busca}
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && visiveis[0]) {
                  ir(visiveis[0].id);
                  setFiltro("");
                  busca.current?.blur();
                }
                if (e.key === "Escape") setFiltro("");
              }}
              placeholder="Buscar componente"
              aria-label="Buscar componente"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-texto-3"
            />
            <kbd className="rounded-sm">/</kbd>
          </label>
        </div>

        <div className="flex-1 overflow-auto px-2 pb-3">
          {GRUPOS.map((g) => {
            const itens = visiveis.filter((r) => r.grupo === g);
            if (!itens.length) return null;
            return (
              <div key={g} className="mt-3 first:mt-1">
                <div className="flex items-baseline justify-between px-2 pb-1 text-[11.5px] font-semibold text-texto-2">
                  {g}
                  <span className="font-normal text-texto-3">{itens.length}</span>
                </div>
                {itens.map((r) => {
                  const atual = pag === r.id;
                  return (
                    <a
                      key={r.id}
                      href={`#/${r.id}`}
                      aria-current={atual ? "page" : undefined}
                      onClick={() => setFiltro("")}
                      className={`flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] ${atual ? "bg-acento-suave font-semibold text-acento" : "text-texto hover:bg-painel-2"}`}
                    >
                      <Icone nome={r.icone} tamanho={16} className={atual ? "" : "text-texto-3"} />
                      {r.titulo}
                    </a>
                  );
                })}
              </div>
            );
          })}
          {!visiveis.length && <p className="px-2 py-4 text-[12px] text-texto-3">Nada com “{filtro}”. Tente “tabela”, “3D” ou “diálogo”.</p>}
        </div>

        <div className="flex items-center justify-between border-t border-linha px-4 py-2.5 text-[12px] text-texto-2">
          <a href="https://github.com/leonardo-creator/craft-ui" target="_blank" rel="noreferrer" className="hover:text-acento">
            Código no GitHub
          </a>
          <button
            onClick={() => setTema(tema === "claro" ? "escuro" : "claro")}
            className="flex h-8 items-center gap-1.5 rounded-md border border-linha px-2 hover:border-acento hover:text-acento"
            aria-label={tema === "claro" ? "Usar tema escuro" : "Usar tema claro"}
            title={tema === "claro" ? "Usar tema escuro" : "Usar tema claro"}
          >
            <IconeTema tema={tema} />
            {tema === "claro" ? "Escuro" : "Claro"}
          </button>
        </div>
      </nav>

      <main className={`min-w-0 flex-1 pt-12 md:pt-0 ${telaCheia ? "" : "pb-10"}`}>
        <Suspense fallback={<div className="h-[60vh]" aria-busy="true" />}>
          <Pagina key={rota.id} tema={tema} ir={ir} />
        </Suspense>
      </main>
    </div>
  );
}

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icone } from "@craft/ui";
import { CRITERIOS } from "./criterios";
import inventario from "./dados/inventario.json";
import aplicacoes from "./dados/aplicacoes.json";
import { ROTAS } from "./rotas";

interface ItemInv {
  f: string;
  n: string;
  l: number;
  c: string;
  r: number;
  s: string[];
}
const INV = inventario as ItemInv[];
const APPS = aplicacoes as { id: string; nome: string; url: string; padroes: string[] }[];

const NOME_FRENTE: Record<string, string> = {
  "01": "Eberick",
  "03": "QiBuilder",
  "04": "Project",
  "05": "WaterGEMS",
  "06": "SAP2000",
  "07": "SewerGEMS",
  "08": "CYPE 3D",
};

/** Quantos componentes atuais das frentes usam estas peças como base. */
export function usoNoInventario(componentes: string[]) {
  return INV.filter((i) => i.s.some((s) => componentes.includes(s)));
}

function rotaAtual() {
  const id = location.hash.replace("#/", "");
  const i = ROTAS.findIndex((r) => r.id === id);
  return { rota: ROTAS[i], ant: i > 1 ? ROTAS[i - 1] : undefined, prox: i >= 0 ? ROTAS[i + 1] : undefined };
}

/** Cabeçalho comum (título grande + resumo) — também usado pelas páginas sem demonstração. */
export function Cabecalho({ titulo, resumo, grupo }: { titulo: string; resumo?: ReactNode; grupo?: string }) {
  return (
    <header className="max-w-3xl">
      {grupo && <p className="text-[13px] text-texto-3">{grupo}</p>}
      <h1 className="titulo-galeria mt-1 text-[30px] leading-[1.1] font-bold text-texto sm:text-[36px]">{titulo}</h1>
      {resumo && <p className="mt-3 text-[15px] leading-relaxed text-texto-2">{resumo}</p>}
    </header>
  );
}

function BotaoCopiar({ texto }: { texto: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(texto).then(
          () => {
            setOk(true);
            setTimeout(() => setOk(false), 1500);
          },
          () => {},
        );
      }}
      className="absolute top-2 right-2 flex h-7 items-center gap-1 rounded-md border border-linha bg-painel px-2 text-[11.5px] text-texto-2 hover:border-acento hover:text-acento"
    >
      <Icone nome={ok ? "ok" : "copiar"} tamanho={13} />
      {ok ? "Copiado" : "Copiar"}
    </button>
  );
}

/** Moldura padrão de cada página: cabeçalho, palco da demonstração e abas de referência. */
export function Pagina({
  titulo,
  resumo,
  componentes,
  criterios,
  uso,
  children,
}: {
  titulo: string;
  resumo: ReactNode;
  /** Nomes do @craft/ui demonstrados (para cruzar com o inventário). */
  componentes: string[];
  criterios: string[];
  uso?: string;
  children: ReactNode;
}) {
  const { rota, ant, prox } = rotaAtual();
  const substitui = usoNoInventario(componentes);
  const porFrente = new Map<string, number>();
  substitui.forEach((i) => porFrente.set(i.f, (porFrente.get(i.f) ?? 0) + 1));
  const crit = CRITERIOS.filter((c) => criterios.includes(c.id));
  const apps = rota ? APPS.filter((a) => a.padroes.includes(rota.id)) : [];

  const abas = [
    uso ? { id: "codigo", rotulo: "Código" } : null,
    { id: "criterios", rotulo: `Critérios (${crit.length})` },
    { id: "uso", rotulo: `Onde é usado (${substitui.length + apps.length})` },
  ].filter(Boolean) as { id: string; rotulo: string }[];
  const [aba, setAba] = useState(abas[0].id);
  const base = useId();
  const teclaAba = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = abas.findIndex((a) => a.id === aba);
    const n = abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length];
    setAba(n.id);
    document.getElementById(`${base}-tab-${n.id}`)?.focus();
  };

  return (
    <article className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-8 sm:pt-10">
      <Cabecalho titulo={titulo} resumo={resumo} grupo={rota?.grupo} />
      {componentes.length > 0 && (
        <p className="mt-4 flex flex-wrap gap-1.5">
          {componentes.map((c) => (
            <code key={c} className="rounded-md border border-linha bg-painel px-1.5 py-0.5 font-mono text-[12px] text-texto-2">
              {c}
            </code>
          ))}
        </p>
      )}

      <section aria-label="Demonstração" className="papel mt-6 rounded-xl border border-linha p-3 sm:p-6">
        {children}
      </section>

      <section className="mt-8">
        <div role="tablist" aria-label="Referência" className="flex gap-1 overflow-x-auto border-b border-linha" onKeyDown={teclaAba}>
          {abas.map((a) => (
            <button
              key={a.id}
              id={`${base}-tab-${a.id}`}
              role="tab"
              aria-selected={aba === a.id}
              aria-controls={`${base}-painel`}
              tabIndex={aba === a.id ? 0 : -1}
              onClick={() => setAba(a.id)}
              className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-[13px] ${aba === a.id ? "border-acento font-semibold text-texto" : "border-transparent text-texto-2 hover:text-texto"}`}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
        <div id={`${base}-painel`} role="tabpanel" aria-labelledby={`${base}-tab-${aba}`} className="pt-4">
          {aba === "codigo" && uso && (
            <div className="relative">
              <pre className="overflow-auto rounded-lg border border-linha bg-painel p-4 pr-24 font-mono text-[12.5px] leading-relaxed text-texto">{uso.trim()}</pre>
              <BotaoCopiar texto={uso.trim()} />
            </div>
          )}
          {aba === "criterios" && (
            <ul className="grid gap-3 md:grid-cols-2">
              {crit.map((c) => (
                <li key={c.id} className="rounded-lg border border-linha bg-painel p-4">
                  <div className="flex items-start gap-2">
                    <Icone nome="ok" tamanho={16} className="mt-0.5 shrink-0 text-sucesso" />
                    <div>
                      <div className="text-[13.5px] font-semibold">
                        {c.titulo} <span className="font-mono text-[11.5px] font-normal text-texto-3">{c.id}</span>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-texto-2">{c.regra}</p>
                      <p className="mt-2 text-[12.5px] text-texto-2">
                        <span className="font-semibold text-texto">Como testar:</span> {c.verificar}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {aba === "uso" && (
            <div>
              {apps.length > 0 && (
                <div className="mb-6">
                  <p className="text-[13.5px] text-texto-2">Aparece em {apps.length} {apps.length === 1 ? "aplicação web" : "aplicações web"}:</p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {apps.map((a) => (
                      <li key={a.id}>
                        <a href={a.url} target="_blank" rel="noreferrer" className="inline-block rounded-md border border-linha bg-painel px-2.5 py-1.5 text-[13px] hover:border-acento hover:text-acento">
                          {a.nome}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-[13.5px] text-texto-2">
                {substitui.length
                  ? `No projeto REA, estas peças servem de base para ${substitui.length} componentes que hoje existem copiados nas frentes.`
                  : "No projeto REA, nenhum componente usa estas peças como base."}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[...porFrente].map(([f, n]) => (
                  <div key={f} className="rounded-lg border border-linha bg-painel p-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[13px] font-semibold">
                        {f.slice(0, 2)} {NOME_FRENTE[f.slice(0, 2)] ?? f}
                      </span>
                      <span className="font-mono text-[12px] text-texto-3">{n}</span>
                    </div>
                    <p className="mt-1.5 font-mono text-[11.5px] leading-relaxed text-texto-2">
                      {substitui
                        .filter((i) => i.f === f)
                        .map((i) => i.n)
                        .join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <NavegacaoPaginas ant={ant} prox={prox} />
    </article>
  );
}

export function NavegacaoPaginas({ ant, prox }: { ant?: (typeof ROTAS)[number]; prox?: (typeof ROTAS)[number] }) {
  if (!ant && !prox) return null;
  return (
    <nav aria-label="Páginas vizinhas" className="mt-12 grid gap-3 border-t border-linha pt-6 sm:grid-cols-2">
      {ant ? (
        <a href={`#/${ant.id}`} className="rounded-lg border border-linha bg-painel p-4 hover:border-acento">
          <span className="block text-[12px] text-texto-3">Anterior</span>
          <span className="block text-[15px] font-semibold">{ant.titulo}</span>
        </a>
      ) : (
        <span />
      )}
      {prox && (
        <a href={`#/${prox.id}`} className="rounded-lg border border-linha bg-painel p-4 text-right hover:border-acento">
          <span className="block text-[12px] text-texto-3">Próxima</span>
          <span className="block text-[15px] font-semibold">{prox.titulo}</span>
        </a>
      )}
    </nav>
  );
}

export function Demo({ children, altura, className = "" }: { children: ReactNode; altura?: number; className?: string }) {
  return (
    <div className={`rounded-lg border border-linha-forte bg-painel shadow-[0_1px_2px_rgb(0_0_0/0.06)] ${className}`} style={altura ? { height: altura } : undefined}>
      {children}
    </div>
  );
}

export function useLog() {
  const [itens, setItens] = useState<string[]>([]);
  const log = (t: string) => setItens((x) => [`${new Date().toLocaleTimeString("pt-BR")}  ${t}`, ...x].slice(0, 6));
  const painel = (
    <div className="mt-3 rounded-lg border border-linha bg-painel px-3 py-2 font-mono text-[11.5px] text-texto-2" aria-live="polite">
      {itens.length ? itens.map((t, i) => <div key={i}>{t}</div>) : <span className="text-texto-3">Execute um comando (clique, atalho ou Ctrl+K)…</span>}
    </div>
  );
  return { log, painel };
}

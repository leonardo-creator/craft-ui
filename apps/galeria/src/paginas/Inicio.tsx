import { useState } from "react";
import { CRITERIOS } from "../criterios";
import { Previa } from "../Previas";
import { GRUPOS, ROTAS, type PropsPagina } from "../rotas";

const VITRINE = ROTAS.filter((r) => r.vitrine);
const FILTROS = ["Todos", ...GRUPOS.filter((g) => VITRINE.some((r) => r.grupo === g))];

export function Inicio({ ir }: PropsPagina) {
  const [filtro, setFiltro] = useState("Todos");
  const lista = VITRINE.filter((r) => filtro === "Todos" || r.grupo === filtro);

  return (
    <article className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-8 sm:pt-14">
      <header className="max-w-[46rem]">
        <h1 className="titulo-galeria text-[38px] leading-[1.02] font-extrabold text-texto sm:text-[56px]">Componentes para todas as minhas aplicações</h1>
        <p className="mt-5 max-w-[38rem] text-[16px] leading-relaxed text-texto-2">
          Vista 3D, prancheta, ribbon, diálogos, campos com unidade, tabelas e gráficos. Cada peça existe uma vez só, testada contra{" "}
          <a href="#/sobre" className="text-acento underline decoration-acento-borda underline-offset-2 hover:decoration-acento">
            {CRITERIOS.length} critérios de uso
          </a>
          . Toda aplicação em React 19 e Tailwind 4 importa daqui em vez de copiar. Abra uma prancha para mexer na peça ao vivo.
        </p>
      </header>

      <div role="group" aria-label="Filtrar por grupo" className="mt-10 flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            aria-pressed={filtro === f}
            className={`h-8 rounded-full border px-3.5 text-[13px] ${filtro === f ? "border-texto bg-texto font-semibold text-painel" : "border-linha-forte text-texto-2 hover:border-texto hover:text-texto"}`}
          >
            {f}
          </button>
        ))}
      </div>

      <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {lista.map((r, i) => {
          const n = r.componentes?.length ?? 0;
          return (
            <li key={r.id}>
              <a href={`#/${r.id}`} className="prancha group block overflow-hidden rounded-lg border border-linha-forte bg-painel">
                <div className="papel aspect-[16/10] border-b border-linha-forte p-3">
                  <Previa id={r.id} />
                </div>
                {/* carimbo da prancha */}
                <div className="grid grid-cols-[1fr_auto]">
                  <div className="p-3.5 pr-3">
                    <h2 className="prancha-titulo titulo-galeria text-[17px] leading-tight font-bold">{r.titulo}</h2>
                    <p className="mt-1 text-[13px] leading-snug text-texto-2">{r.descricao}</p>
                  </div>
                  <dl className="flex w-24 flex-col border-l border-linha text-[11px]">
                    <div className="flex-1 border-b border-linha px-2.5 py-1.5">
                      <dt className="text-texto-3">Folha</dt>
                      <dd className="font-mono text-[13px] text-texto">{String(VITRINE.indexOf(r) + 1).padStart(2, "0")}</dd>
                    </div>
                    <div className="flex-1 px-2.5 py-1.5" title={n ? `${n} componentes exportados nesta prancha` : undefined}>
                      <dt className="text-texto-3">Peças</dt>
                      <dd className="font-mono text-[13px] text-texto">{n || "—"}</dd>
                    </div>
                  </dl>
                </div>
                <span className="sr-only">{i + 1} de {lista.length}</span>
              </a>
            </li>
          );
        })}
      </ul>

      <section className="mt-16 grid gap-4 border-t border-linha pt-8 md:grid-cols-3">
        <button onClick={() => ir("sobre")} className="rounded-lg border border-linha bg-painel p-5 text-left hover:border-acento">
          <span className="titulo-galeria block text-[18px] font-bold">Sobre a biblioteca</span>
          <span className="mt-1 block text-[13.5px] text-texto-2">De onde ela veio, como uma aplicação passa a usar e os critérios de UX que toda peça cumpre.</span>
        </button>
        <button onClick={() => ir("aplicacoes")} className="rounded-lg border border-linha bg-painel p-5 text-left hover:border-acento">
          <span className="titulo-galeria block text-[18px] font-bold">Projeto: aplicações web</span>
          <span className="mt-1 block text-[13.5px] text-texto-2">Os 15 apps com deploy na Vercel, o que cada um usa daqui e o que ainda não tem padrão.</span>
        </button>
        <button onClick={() => ir("catalogo")} className="rounded-lg border border-linha bg-painel p-5 text-left hover:border-acento">
          <span className="titulo-galeria block text-[18px] font-bold">Projeto: frentes REA</span>
          <span className="mt-1 block text-[13.5px] text-texto-2">Inventário dos 7 programas de engenharia que estão migrando para a biblioteca, com a peça-base de cada componente.</span>
        </button>
      </section>
    </article>
  );
}

import {
  DISCIPLINAS,
  GraficoXY,
  Icone,
  METADADOS_DISCIPLINAS,
  Segmentado,
  Sparkline,
  intersecoes,
  type NomeIcone,
} from "@craft/ui";
import { CRITERIOS } from "../criterios";
import { ROTAS, type PropsPagina, type Tema } from "../rotas";

const BOMBA: [number, number][] = Array.from({ length: 31 }, (_, i) => [i * 2, 52 - 0.012 * (i * 2) ** 2]);
const SISTEMA: [number, number][] = Array.from({ length: 31 }, (_, i) => [i * 2, 12 + 0.009 * (i * 2) ** 2]);
const OPERACAO = intersecoes(BOMBA, SISTEMA)[0];

const FERRAMENTAS_MINI: NomeIcone[] = ["selecionar", "mover", "tubo", "no", "cota", "grade"];
const ARVORE_MINI = ["Rede hidráulica", "Reservatório R-01", "Bomba B-01", "Válvula V-01", "Nós J-01…J-06"];

function MiniWorkbench() {
  return (
    <div className="papel p-2.5 sm:p-4">
      <div className="overflow-hidden rounded border border-linha-forte bg-painel shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
        <div className="flex items-center gap-0.5 border-b border-linha bg-painel-2 px-1.5 pt-1 font-mono text-[9.5px]">
          {["ARQUIVO", "DESENHAR", "MODIFICAR", "EXIBIR"].map((t, i) => (
            <span
              key={t}
              className={`-mb-px border border-b-0 px-2 py-1 ${
                i === 1 ? "border-linha bg-painel font-semibold text-texto" : "border-transparent text-texto-3"
              }`}
            >
              {t}
            </span>
          ))}
          <span className="ml-auto hidden pr-1 text-[8.5px] text-texto-3 sm:inline">Ctrl+K</span>
        </div>
        <div className="flex items-center gap-0.5 border-b border-linha px-2 py-1">
          {FERRAMENTAS_MINI.map((n, i) => (
            <span
              key={n}
              className={`flex h-6 w-6 items-center justify-center rounded-sm border ${
                i === 0 ? "border-acento-borda bg-acento-suave text-acento" : "border-transparent text-texto-2"
              }`}
            >
              <Icone nome={n} tamanho={13} />
            </span>
          ))}
          <span className="ml-auto font-mono text-[9px] text-texto-3">B-01 selecionada</span>
        </div>
        <div className="flex h-[236px] sm:h-[258px]">
          <div className="hidden w-[118px] shrink-0 border-r border-linha p-2 text-[10px] sm:block">
            <div className="mb-1.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-texto-3">Projeto</div>
            {ARVORE_MINI.map((t, i) => (
              <div
                key={t}
                className={`mb-0.5 truncate rounded-sm px-1.5 py-0.5 ${
                  i === 2 ? "bg-acento-suave font-semibold text-acento" : i === 0 ? "font-semibold text-texto" : "pl-3 text-texto-2"
                }`}
              >
                {t}
              </div>
            ))}
          </div>

          <div className="relative min-w-0 flex-1">
            <svg viewBox="0 0 420 230" className="block h-full w-full" role="img" aria-label="Rede hidráulica de exemplo">
              <defs>
                <pattern id="mini-grade" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M20 0H0V20" fill="none" stroke="var(--cr-grade-fina)" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="420" height="230" fill="url(#mini-grade)" opacity="0.5" />

              {/* tubulações */}
              <g fill="none" stroke="var(--cr-acento)" strokeLinecap="round">
                <path d="M80 124H98" strokeWidth="4" />
                <path d="M129 124H162" strokeWidth="4" />
                <path d="M181 124H236" strokeWidth="3.4" />
                <path d="M236 124V76M236 124V176" strokeWidth="2.6" />
                <path d="M236 76H312M236 176H312" strokeWidth="2.2" />
              </g>
              <g fill="none" stroke="var(--cr-painel)" strokeWidth="1.3" strokeLinecap="round">
                <path d="M129 124H162" />
              </g>

              {/* fluxo */}
              {[[143, 124], [208, 124], [236, 98], [274, 76], [274, 176]].map(([x, y], i) => (
                <path
                  key={i}
                  d={`M${x - 3} ${y - 3.5}L${x + 3} ${y}L${x - 3} ${y + 3.5}Z`}
                  fill="var(--cr-painel)"
                  opacity="0.9"
                />
              ))}

              {/* reservatório */}
              <rect x="30" y="92" width="50" height="66" rx="3" fill="var(--cr-acento-suave)" stroke="var(--cr-acento)" strokeWidth="2" />
              <path d="M31 116H79V157H31Z" fill="var(--cr-acento)" opacity="0.32" />
              <path d="M31 116q12-3 24 0t24 0" fill="none" stroke="var(--cr-acento)" strokeWidth="1.5" />
              <path d="M70 106l6 6-6 6z" fill="var(--cr-acento)" />
              <text x="55" y="178" textAnchor="middle" fill="var(--cr-texto)" fontFamily="var(--font-mono)" fontSize="8.5" fontWeight="600">
                R-01 · 78%
              </text>
              <text x="55" y="190" textAnchor="middle" fill="var(--cr-texto-3)" fontFamily="var(--font-mono)" fontSize="7.5">
                cota 312,40 m
              </text>

              {/* bomba */}
              <circle cx="114" cy="124" r="15" fill="var(--cr-acento-suave)" stroke="var(--cr-acento)" strokeWidth="2" />
              <g stroke="var(--cr-acento)" strokeWidth="1.6" strokeLinecap="round">
                <path d="M114 124l6-6M114 124l-2 8M114 124l-7-4" />
              </g>
              <circle cx="114" cy="124" r="2.6" fill="var(--cr-acento)" />
              <text x="114" y="158" textAnchor="middle" fill="var(--cr-texto)" fontFamily="var(--font-mono)" fontSize="8.5" fontWeight="600">
                B-01 · 42 L/s
              </text>

              {/* válvula */}
              <g>
                <path d="M163 112V136L181 124ZM181 112V136L163 124Z" fill="var(--cr-acento-suave)" stroke="var(--cr-acento)" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M172 124V104" stroke="var(--cr-acento)" strokeWidth="1.8" />
                <path d="M165 104H179" stroke="var(--cr-acento)" strokeWidth="2.4" strokeLinecap="round" />
                <text x="172" y="158" textAnchor="middle" fill="var(--cr-texto)" fontFamily="var(--font-mono)" fontSize="8.5" fontWeight="600">
                  V-01 DN 200
                </text>
              </g>

              {/* nós */}
              {[
                [236, 124, "J-01 · 26 bar", 146],
                [236, 76, "J-02 · 23 bar", 58],
                [236, 176, "J-03 · 24 bar", 198],
                [312, 76, "J-04 · 21 bar", 58],
                [312, 176, "J-05 · 22 bar", 198],
              ].map(([x, y, rotulo, ty]) => (
                <g key={rotulo as string}>
                  <circle cx={x as number} cy={y as number} r="4.5" fill="var(--cr-painel)" stroke="var(--cr-acento)" strokeWidth="1.8" />
                  <circle cx={x as number} cy={y as number} r="1.6" fill="var(--cr-acento)" />
                  <text x={x as number} y={ty as number} textAnchor="middle" fill="var(--cr-texto-2)" fontFamily="var(--font-mono)" fontSize="7.8">
                    {rotulo as string}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="hidden w-[128px] shrink-0 border-l border-linha p-2 text-[10px] lg:block">
            <div className="mb-1.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-texto-3">Propriedades</div>
            <div className="mb-1 bg-painel-2 px-1 py-0.5 font-mono text-[8px] uppercase tracking-wide text-texto-3">Seção</div>
            {[
              ["Largura b", "0,20 m"],
              ["Altura h", "0,50 m"],
              ["Material", "C30"],
              ["DN", "200"],
              ["Pressão", "26,0 bar"],
            ].map(([r, v]) => (
              <div key={r} className="flex items-center justify-between border-b border-linha py-1">
                <span className="text-texto-2">{r}</span>
                <span className="font-mono text-texto">{v}</span>
              </div>
            ))}
            <div className="mt-2 rounded-sm border border-acento-borda bg-acento-suave px-1.5 py-1 text-[9px] text-acento">Ponto de operação atualizado</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 overflow-hidden border-t border-linha bg-painel px-2 py-1 font-mono text-[8.5px] text-texto-2">
          <span>m · kN · L/s</span>
          <span className="ml-auto">GRADE</span>
          <span className="font-semibold text-acento">SNAP</span>
          <span>ORTO</span>
        </div>
      </div>
    </div>
  );
}

export function Inicio({ tema, disciplina, definirTema, definirDisciplina }: PropsPagina) {
  const metaDisciplina = METADADOS_DISCIPLINAS[disciplina];
  const outras = ROTAS.filter((r) => r.id !== "inicio");

  return (
    <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-12">
      <section className="border-b border-linha pb-9">
        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-acento">@craft/ui · Plataforma Universal v2.4</p>
        <h1 className="titulo-vitrine mt-4 max-w-[24ch] text-[38px] leading-[1.01] font-extrabold text-texto sm:text-[54px] lg:text-[62px]">
          Uma base universal para engenharia, produto e IA.
        </h1>
        <p className="mt-5 max-w-[64ch] text-[15px] leading-relaxed text-texto-2 sm:text-[16px]">
          Biblioteca React 19 + Tailwind 4 em cinco camadas — Core, Motion, App/SaaS &amp; IA, Marketing/Landing e Engenharia —
          com workbench, canvas 2D/3D, formulários técnicos, gráficos e primitivas acessíveis testadas contra {CRITERIOS.length} critérios de UI/UX.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] text-texto-3">
          <span>React 19</span>
          <span>Tailwind 4</span>
          <span>Base UI + Motion</span>
          <span>v2.4 · 5 camadas</span>
          <span>7 disciplinas</span>
        </div>
      </section>

      <section aria-label="Camadas da plataforma" className="mt-8 border-b border-linha pb-8">
        <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-texto-3">Atalhos por camada</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {[
            { id: "primitivas", camada: "Core", titulo: "Primitivas Base UI", desc: "Popover, Select, Combobox, menus e abas." },
            { id: "motion", camada: "Motion", titulo: "Motion & Micro-interações", desc: "NumeroAnimado, abas deslizantes e scrubbing." },
            { id: "app", camada: "App/SaaS", titulo: "App / SaaS & IA", desc: "Sidebar, KPIs, seleção em lote e PromptComposer." },
            { id: "marketing", camada: "Marketing", titulo: "Marketing & Landing", desc: "Hero, bento, planos e comparação." },
            { id: "workbench", camada: "Engenharia", titulo: "Workbench", desc: "Ribbon, docks, comandos e tabela de dados." },
          ].map((atalho) => (
            <a
              key={atalho.id}
              href={`#/${atalho.id}`}
              className="group min-w-0 rounded-md border border-linha bg-painel p-3 transition-colors hover:border-acento-borda hover:bg-acento-suave/40"
            >
              <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-acento">{atalho.camada}</span>
              <span className="mt-1 block text-[13px] font-semibold text-texto group-hover:text-acento">{atalho.titulo}</span>
              <span className="mt-1 block text-[11.5px] leading-relaxed text-texto-2">{atalho.desc}</span>
            </a>
          ))}
        </div>
      </section>

      <section aria-label="Tema e disciplina" className="mt-8 border-b border-linha pb-8">
        <div className="grid gap-4 rounded-md border border-linha bg-painel p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">Tema</span>
              <Segmentado<Tema>
                rotulo="Tema da vitrine"
                valor={tema}
                onChange={definirTema}
                opcoes={[
                  { valor: "claro", rotulo: "Claro" },
                  { valor: "escuro", rotulo: "Escuro" },
                ]}
              />
            </div>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">Disciplina</span>
              <span className="truncate text-[12.5px] text-texto-2">{metaDisciplina.nome}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Trocar disciplina em um clique">
            {DISCIPLINAS.map((d) => {
              const meta = METADADOS_DISCIPLINAS[d];
              const ativa = d === disciplina;
              const cor = tema === "claro" ? meta.corClaro : meta.corEscuro;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={ativa}
                  onClick={() => definirDisciplina(d)}
                  title={meta.nome}
                  className={`inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-[12px] transition-colors ${
                    ativa
                      ? "border-acento bg-acento-suave font-semibold text-acento"
                      : "border-linha bg-painel text-texto-2 hover:border-acento-borda hover:bg-acento-suave hover:text-acento"
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full border border-linha-forte" style={{ background: cor }} />
                  {meta.rotuloCurto}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-label="Prévia viva da vitrine" className="mt-8 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 overflow-hidden rounded-md border border-linha bg-painel">
          <div className="flex items-center justify-between gap-2 border-b border-linha bg-painel-2 px-3 py-1.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Workbench · prévia ao vivo</span>
            <span className="font-mono text-[10px] text-texto-3">{metaDisciplina.rotuloCurto}</span>
          </div>
          <MiniWorkbench />
        </div>

        <div className="grid min-w-0 gap-4">
          <div className="min-w-0 overflow-hidden rounded-md border border-linha bg-painel p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Gráfico XY · bomba × sistema</span>
              {OPERACAO && (
                <span className="font-mono text-[10px] text-acento">
                  Q {OPERACAO[0].toFixed(1).replace(".", ",")} · H {OPERACAO[1].toFixed(1).replace(".", ",")}
                </span>
              )}
            </div>
            <GraficoXY
              altura={172}
              zoom={false}
              yComZero
              tituloX="Vazão"
              unidadeX="L/s"
              tituloY="Altura"
              unidadeY="m.c.a."
              series={[
                { id: "bomba", nome: "Bomba", pontos: BOMBA, cor: "var(--cr-acento)" },
                { id: "sistema", nome: "Sistema", pontos: SISTEMA, cor: "var(--cr-texto-3)" },
              ]}
              pontos={OPERACAO ? [{ x: OPERACAO[0], y: OPERACAO[1], rotulo: "operação", cor: "var(--cr-texto)" }] : []}
              referencias={[{ eixo: "y", valor: 15, rotulo: "mín. 15 m.c.a.", cor: "var(--cr-alerta)" }]}
            />
          </div>

          <div className="min-w-0 rounded-md border border-linha bg-painel p-3">
            <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Sparklines · pressão por nó</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-texto-2">J-12</div>
                <div className="mt-1">
                  <Sparkline valores={[22, 21, 20, 18, 17, 18, 20, 21]} limite={{ valor: 15, tipo: "min" }} largura={92} />
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-texto-2">J-30</div>
                <div className="mt-1">
                  <Sparkline valores={[17, 16, 15, 13, 12, 14, 15, 16]} limite={{ valor: 15, tipo: "min" }} largura={92} />
                </div>
              </div>
            </div>
            <p className="mt-2.5 border-t border-linha pt-2 text-[11px] leading-relaxed text-texto-3">
              O tema e a disciplina mudam os tokens e o acento de toda a vitrine na hora — inclusive desta prévia.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Seções da vitrine" className="mt-10">
        <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-texto-3">Percorrer a vitrine</p>
        <div className="border-t border-linha">
          {outras.map((r, i) => (
            <a
              key={r.id}
              href={`#/${r.id}`}
              className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-4 border-b border-linha py-4 transition-colors hover:bg-painel-2/70 sm:gap-x-8"
            >
              <span className="font-mono text-[11px] text-texto-3">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-[16px] font-semibold text-texto transition-colors group-hover:text-acento">{r.titulo}</span>
                  <span className="font-mono text-[10.5px] text-texto-3">{r.grupo}</span>
                </span>
                <span className="mt-1 block max-w-[78ch] text-[13px] leading-relaxed text-texto-2">{r.descricao}</span>
                {r.componentes && (
                  <span className="mt-1.5 block truncate font-mono text-[10.5px] text-texto-3">{r.componentes.join(" · ")}</span>
                )}
              </span>
              <Icone nome="seta" tamanho={16} className="text-texto-3 transition-transform group-hover:translate-x-0.5 group-hover:text-acento" />
            </a>
          ))}
        </div>
      </section>
    </article>
  );
}

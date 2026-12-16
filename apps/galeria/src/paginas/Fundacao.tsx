import {
  DISCIPLINAS,
  ICONES,
  Icone,
  METADADOS_DISCIPLINAS,
  type NomeIcone,
} from "@craft/ui";
import { type PropsPagina } from "../rotas";
import { BlocoCodigo, CabecalhoPagina, Secao } from "../vitrine";

const TOKENS = [
  "fundo",
  "painel",
  "painel-2",
  "area",
  "linha",
  "linha-forte",
  "texto",
  "texto-2",
  "texto-3",
  "acento",
  "acento-suave",
  "acento-borda",
  "ribbon",
  "sucesso",
  "alerta",
  "erro",
  "erro-suave",
  "contexto",
  "contexto-suave",
  "eixo-x",
  "eixo-y",
  "eixo-z",
  "grade-fina",
  "grade-forte",
];

const CODIGO_TOKENS = `/* app.css */
@import "tailwindcss";
@import "@craft/ui/styles.css";

/* tema e disciplina em <html> */
aplicarTema({ modo: "escuro", disciplina: "nereu" });`;

const CODIGO_DISCIPLINAS = `import { DISCIPLINAS, METADADOS_DISCIPLINAS, aplicarTema } from "@craft/ui";

aplicarTema({ modo: "claro", disciplina: "krono" });
// dataset.disciplina = "krono" → --cr-acento, --cr-acento-suave, --cr-acento-borda e --cr-ribbon mudam`;

const CODIGO_ICONES = `import { Icone } from "@craft/ui";

<Icone nome="tubo" tamanho={18} />
<Icone nome="vista3d" tamanho={20} className="text-acento" />`;

export function Fundacao({ disciplina, definirDisciplina }: PropsPagina) {
  return (
    <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Fundação"
        titulo="Tokens, disciplinas e tipografia"
        resumo="Toda cor de componente vem de um token --cr-*, e cada disciplina troca o acento de toda a vitrine via aplicarTema. A tipografia combina Inter para interface e JetBrains Mono com tabular-nums para números de engenharia."
      />

      <div className="mt-8 space-y-8">
        <Secao
          titulo="Tokens --cr-*"
          descricao="Base “Technical Engineering Workbench” + tema escuro. Trocar o tema ou a disciplina não exige mexer em nenhum componente."
        >
          <div className="overflow-hidden rounded-md border border-linha">
            <div className="grid grid-cols-2 gap-px bg-linha sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {TOKENS.map((t) => (
                <div key={t} className="min-w-0 bg-painel p-2.5">
                  <div
                    className="h-9 w-full rounded-sm border border-linha-forte"
                    style={{ background: `var(--cr-${t})` }}
                    title={`--cr-${t}`}
                  />
                  <div className="mt-1.5 truncate font-mono text-[10px] text-texto-2">--cr-{t}</div>
                </div>
              ))}
            </div>
          </div>
          <BlocoCodigo className="mt-4" codigo={CODIGO_TOKENS} legenda="setup no app" />
        </Secao>

        <Secao
          titulo="Paleta das 7 disciplinas"
          descricao="Clique numa disciplina para aplicar em um clique — o acento, os destaques e o ribbon da vitrine inteira mudam na hora."
        >
          <div className="overflow-hidden rounded-md border border-linha">
            {DISCIPLINAS.map((d) => {
              const meta = METADADOS_DISCIPLINAS[d];
              const ativa = d === disciplina;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={ativa}
                  onClick={() => definirDisciplina(d)}
                  className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-linha px-3 py-2.5 text-left last:border-b-0 ${
                    ativa ? "bg-acento-suave" : "bg-painel hover:bg-painel-2"
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      className="h-5 w-5 rounded-sm border border-linha-forte"
                      style={{ background: meta.corClaro }}
                      title={`claro: ${meta.corClaro}`}
                    />
                    <span
                      className="h-5 w-5 rounded-sm border border-linha-forte"
                      style={{ background: meta.corEscuro }}
                      title={`escuro: ${meta.corEscuro}`}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className={`text-[13px] font-semibold ${ativa ? "text-acento" : "text-texto"}`}>{meta.rotuloCurto}</span>
                      <code className="font-mono text-[10.5px] text-texto-3">data-disciplina="{d}"</code>
                    </span>
                    <span className="block truncate text-[12px] text-texto-2">{meta.nome}</span>
                  </span>
                  <span className="hidden items-center gap-2 font-mono text-[10px] text-texto-3 sm:flex">
                    {meta.corClaro} / {meta.corEscuro}
                    {ativa && <Icone nome="ok" tamanho={14} className="text-acento" />}
                  </span>
                </button>
              );
            })}
          </div>
          <BlocoCodigo className="mt-4" codigo={CODIGO_DISCIPLINAS} legenda="aplicarTema" />
        </Secao>

        <Secao
          titulo="Tipografia"
          descricao="Inter para interface (400–800) e JetBrains Mono para código, dados e números — com tabular-nums global para colunas alinhadas."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="min-w-0 rounded-md border border-linha bg-painel p-4 sm:p-5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Inter · --font-sans</div>
              <p className="titulo-vitrine mt-3 text-[26px] leading-tight font-extrabold text-texto sm:text-[30px]">
                Sete disciplinas, uma interface.
              </p>
              <p className="mt-2 text-[15px] font-semibold text-texto">Título de seção — 15px / 600</p>
              <p className="mt-1 text-[13px] leading-relaxed text-texto-2">
                Corpo de texto — 13px / 1.4. Interface técnica para leitura densa e precisa, com hierarquia clara e rótulos curtos.
              </p>
              <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.08em] text-texto-3">Rótulo auxiliar · 11px</p>
            </div>
            <div className="min-w-0 rounded-md border border-linha bg-painel p-4 sm:p-5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">
                JetBrains Mono · --font-mono · tabular-nums
              </div>
              <div className="mt-3 space-y-2 font-mono">
                <div className="text-[22px] leading-none font-semibold text-texto">1.234,56 kN</div>
                <div className="text-[13px] text-texto">x 12,500 · y 3,000 · z 6,000</div>
                <div className="text-[12px] text-texto-2">DN 200 · 26,5 bar · 42,0 L/s</div>
                <div className="text-[11px] text-texto-3">ES 2026-11-12 · EF 2026-12-01</div>
              </div>
              <table className="mt-4 w-full border-collapse font-mono text-[11.5px]">
                <tbody>
                  {[
                    ["P1", "-812,40", "1,08"],
                    ["P2", "-655,00", "0,87"],
                    ["V1", "-124,60", "0,62"],
                    ["V2", "-98,10", "0,71"],
                  ].map(([n, a, b]) => (
                    <tr key={n} className="border-t border-linha">
                      <td className="py-1 text-texto-2">{n}</td>
                      <td className="py-1 text-right text-texto">{a}</td>
                      <td className="py-1 text-right text-texto-2">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Secao>

        <Secao
          titulo={`Ícones (${Object.keys(ICONES).length})`}
          descricao="Conjunto único de traço 24×24 com stroke currentColor — o mesmo para as 7 frentes."
        >
          <div className="overflow-hidden rounded-md border border-linha">
            <div className="grid grid-cols-4 gap-px bg-linha sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
              {(Object.keys(ICONES) as NomeIcone[]).map((n) => (
                <div
                  key={n}
                  title={`<Icone nome="${n}" />`}
                  className="flex min-w-0 flex-col items-center justify-center gap-1 bg-painel px-1 py-2.5 text-texto-2 transition-colors hover:bg-acento-suave hover:text-acento"
                >
                  <Icone nome={n} tamanho={20} />
                  <span className="max-w-full truncate font-mono text-[9px] text-texto-3">{n}</span>
                </div>
              ))}
            </div>
          </div>
          <BlocoCodigo className="mt-4" codigo={CODIGO_ICONES} legenda="Icone" />
        </Secao>
      </div>
    </article>
  );
}

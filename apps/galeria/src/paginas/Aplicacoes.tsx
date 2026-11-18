import { Etiqueta, type Tom } from "@craft/ui";
import aplicacoes from "../dados/aplicacoes.json";
import { Cabecalho } from "../Pagina";
import { rotaPorId } from "../rotas";

interface App {
  id: string;
  nome: string;
  url: string;
  repo: string;
  next: string;
  react: string;
  tailwind: string;
  status: "ok" | "login" | "protegido" | "404";
  componentes: number;
  padroes: string[];
  sem: string[];
  nota?: string;
}
const APPS = aplicacoes as App[];
const ATIVOS = APPS.filter((a) => a.id !== "galeria");

const SEM_PADRAO: Record<string, [string, string]> = {
  mapa: ["Mapa", "Precisa de biblioteca de mapas (Leaflet já está em 4 apps): decidir antes de criar a peça."],
  landing: ["Seções de landing page", "Hero, recursos, preços e chamada final. Cada produto tem identidade própria; candidato a kit separado."],
  pdf: ["Documento PDF", "Gerado com jsPDF ou react-pdf. É saída de impressão, não tela: modelo comum de cabeçalho e tabela."],
  calendario: ["Calendário e seletor de data", "Usado no TaskFlow e no ProjectObra; precisa de regra de feriados e fuso."],
  assinatura: ["Assinatura", "RNC e RDO pedem assinatura na tela; precisa de canvas e validade jurídica definida."],
  fotos: ["Galeria de fotos", "Lightbox com legenda e coordenada (RDO, controle de pendências)."],
  "texto-rico": ["Editor de texto rico", "Notas do TaskFlow e editor de cartões do FlashMind."],
};

const STATUS: Record<App["status"], [string, Tom]> = {
  ok: ["No ar", "sucesso"],
  login: ["No ar, com login", "sucesso"],
  protegido: ["Protegido pela Vercel", "alerta"],
  "404": ["Responde 404", "erro"],
};

function compatibilidade(a: App): [string, Tom] {
  if (a.react !== "19") return [`Subir para React 19 e Tailwind 4`, "alerta"];
  if (a.tailwind === "3") return ["Subir para Tailwind 4", "alerta"];
  if (a.tailwind === "-") return ["Tailwind não está no package.json raiz: conferir", "info"];
  return ["Stack compatível (React 19 + TW 4)", "sucesso"];
}

export function Aplicacoes() {
  const freq = new Map<string, number>();
  ATIVOS.forEach((a) => a.padroes.forEach((p) => freq.set(p, (freq.get(p) ?? 0) + 1)));
  const semFreq = new Map<string, number>();
  ATIVOS.forEach((a) => a.sem.forEach((p) => semFreq.set(p, (semFreq.get(p) ?? 0) + 1)));
  const max = Math.max(...freq.values());
  const prontos = ATIVOS.filter((a) => compatibilidade(a)[1] === "sucesso").length;

  return (
    <article className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-8 sm:pt-10">
      <Cabecalho
        grupo="Projetos"
        titulo="Aplicações"
        resumo={`Os ${ATIVOS.length} apps com deploy na Vercel (fora as frentes REA), mapeados pelo código de cada repositório: quais peças da galeria cada um usa e o que ainda não tem padrão. Levantamento de 18/11/2026.`}
      />

      <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-linha bg-linha lg:grid-cols-4">
        {[
          [String(ATIVOS.length), "aplicações", "com deploy na Vercel"],
          [ATIVOS.reduce((s, a) => s + a.componentes, 0).toLocaleString("pt-BR"), "componentes .tsx", "somados nos repositórios"],
          [String(freq.size), "padrões com peça", "cobertos pela galeria"],
          [`${prontos} de ${ATIVOS.length}`, "com stack compatível", "React 19 e Tailwind 4"],
        ].map(([v, t, s]) => (
          <div key={t} className="bg-painel p-4">
            <div className="titulo-galeria text-[28px] leading-none font-bold">{v}</div>
            <div className="mt-2 text-[13px] font-semibold">{t}</div>
            <div className="text-[12px] text-texto-3">{s}</div>
          </div>
        ))}
      </div>

      <p className="mt-4 max-w-3xl border-l-2 border-alerta bg-painel px-3 py-2 text-[13px] text-texto-2">
        Stack compatível ainda não é “importar e pronto”: hoje o <code className="font-mono text-[12px]">styles.css</code> do pacote também define o corpo da página (fundo, fonte de 13px e foco). Num app Next com shadcn, isso troca a tipografia do app inteiro. A pendência é separar um <code className="font-mono text-[12px]">tokens.css</code> só com as variáveis.
      </p>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="titulo-galeria text-[22px] font-bold">Padrões e quantos apps usam</h2>
          <ul className="mt-4 space-y-1.5">
            {[...freq].sort((a, b) => b[1] - a[1]).map(([p, n]) => {
              const r = rotaPorId(p);
              return (
                <li key={p}>
                  <a href={`#/${p}`} className="group grid grid-cols-[10rem_1fr_2rem] items-center gap-3 text-[13px]">
                    <span className="truncate group-hover:text-acento">{r?.titulo ?? p}</span>
                    <span className="h-2.5 bg-linha">
                      <span className="block h-full bg-acento" style={{ width: `${(n / max) * 100}%` }} />
                    </span>
                    <span className="text-right font-mono text-[12px] text-texto-2">{n}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <h2 className="titulo-galeria text-[22px] font-bold">Ainda sem padrão</h2>
          <p className="mt-1 text-[13px] text-texto-2">Aparecem nos apps, mas pedem uma decisão antes de virar peça.</p>
          <ul className="mt-4 divide-y divide-linha rounded-lg border border-linha bg-painel">
            {[...semFreq].sort((a, b) => b[1] - a[1]).map(([p, n]) => (
              <li key={p} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13.5px] font-semibold">{SEM_PADRAO[p]?.[0] ?? p}</span>
                  <span className="shrink-0 font-mono text-[12px] text-texto-3">{n} apps</span>
                </div>
                <p className="mt-0.5 text-[12.5px] text-texto-2">{SEM_PADRAO[p]?.[1]}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <h2 className="titulo-galeria mt-12 text-[22px] font-bold">App por app</h2>
      <div className="mt-4 overflow-x-auto rounded-lg border border-linha bg-painel">
        <table className="w-full min-w-[1120px] text-[12.5px]">
          <thead className="bg-painel-2 text-left text-[12px] text-texto-2">
            <tr>
              <th className="px-3 py-2 font-semibold">Aplicação</th>
              <th className="px-3 py-2 font-semibold">Situação</th>
              <th className="px-3 py-2 font-semibold">Stack</th>
              <th className="px-3 py-2 font-semibold">Usa da galeria</th>
              <th className="px-3 py-2 font-semibold">Sem padrão</th>
            </tr>
          </thead>
          <tbody>
            {APPS.map((a) => {
              const [st, tom] = STATUS[a.status];
              const [cp, tomCp] = compatibilidade(a);
              return (
                <tr key={a.id} className="border-t border-linha align-top">
                  <td className="px-3 py-2.5">
                    <a href={a.url} target="_blank" rel="noreferrer" className="font-semibold text-texto hover:text-acento">
                      {a.nome}
                    </a>
                    <div className="font-mono text-[11px] text-texto-3">{a.repo}</div>
                    {a.nota && <div className="mt-1 max-w-64 text-[11.5px] text-texto-2">{a.nota}</div>}
                  </td>
                  <td className="px-3 py-2.5">
                    <Etiqueta tom={tom}>{st}</Etiqueta>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-mono text-[11.5px] text-texto-2">
                      Next {a.next} · React {a.react} · TW {a.tailwind}
                    </div>
                    {a.id !== "galeria" && (
                      <div className="mt-1">
                        <Etiqueta tom={tomCp} ponto={false}>
                          {cp}
                        </Etiqueta>
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex min-w-72 flex-wrap gap-1">
                      {a.padroes.map((p) => (
                        <a key={p} href={`#/${p}`} className="border border-acento-borda bg-acento-suave px-1.5 py-0.5 text-[11.5px] text-acento hover:border-acento">
                          {rotaPorId(p)?.titulo ?? p}
                        </a>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[11.5px] text-texto-2">{a.sem.map((s) => SEM_PADRAO[s]?.[0] ?? s).join(", ") || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </article>
  );
}

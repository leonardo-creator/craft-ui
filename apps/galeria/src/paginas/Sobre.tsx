import { CRITERIOS } from "../criterios";
import aplicacoes from "../dados/aplicacoes.json";
import inventario from "../dados/inventario.json";
import { Cabecalho } from "../Pagina";

const INV = inventario as { f: string; c: string; l: number; r: number; s: string[] }[];
const APPS = (aplicacoes as { id: string }[]).filter((a) => a.id !== "galeria");

export function Sobre() {
  const cobertos = INV.filter((i) => i.s.length).length;
  const numeros: [string, string, string][] = [
    [String(APPS.length + 7), "aplicações", `7 frentes REA e ${APPS.length} apps web`],
    [INV.length.toLocaleString("pt-BR"), "componentes nas frentes REA", "o primeiro inventário"],
    [`${Math.round((cobertos / INV.length) * 100)}%`, "deles já têm peça-base", `${cobertos} de ${INV.length}`],
    [`${CRITERIOS.length}`, "critérios de UX", "cada um com teste"],
  ];
  return (
    <article className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-8 sm:pt-10">
      <Cabecalho
        grupo="Visão geral"
        titulo="Sobre a biblioteca"
        resumo={
          <>
            O <code className="font-mono text-[14px]">@craft/ui</code> é o conjunto único de peças de interface de todas as aplicações: os programas de engenharia (vista 3D,
            prancheta, ribbon) e os apps web (acesso, painéis, listas, envio de arquivo). Cada peça existe uma vez, melhorada e testada, e as aplicações passam a importar em
            vez de copiar.
          </>
        }
      />

      <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-linha bg-linha lg:grid-cols-4">
        {numeros.map(([v, t, s]) => (
          <div key={t} className="bg-painel p-4">
            <div className="titulo-galeria text-[28px] leading-none font-bold">{v}</div>
            <div className="mt-2 text-[13px] font-semibold">{t}</div>
            <div className="text-[12px] text-texto-3">{s}</div>
          </div>
        ))}
      </div>

      <h2 className="titulo-galeria mt-12 text-[22px] font-bold">De onde veio: as frentes REA</h2>
      <p className="mt-2 max-w-3xl text-[14px] text-texto-2">
        A biblioteca nasceu nos sete programas de engenharia REA, que cresceram copiando as mesmas telas uns dos outros. O mesmo problema aparece nos apps web, cada um com o seu
        login, o seu filtro e o seu envio de arquivo (veja{" "}
        <a href="#/aplicacoes" className="text-acento underline underline-offset-2">
          Aplicações
        </a>
        ).
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {[
          ["Cópias divergentes", "Ribbon.tsx existe em 6 frentes (252 a 1.815 linhas), Docks.tsx em 5, Visao3D.tsx em 5, ícones em 6. Melhorar um não melhora os outros."],
          ["Barra engessada", "Cada Ribbon recebe um callback por botão (a da 04 tem 50+ props onXxx). Mudar a barra = mudar código; o usuário não pode ajustar nada."],
          ["Grade e desenho fracos", "Grades 3D com GridHelper fixo (20 ou 30 divisões), sem passo adaptativo, sem guias, sem plano de trabalho — barra em Z ou inclinada não sai."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-lg border border-linha bg-painel p-4">
            <div className="text-[14px] font-semibold">{t}</div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-texto-2">{d}</p>
          </div>
        ))}
      </div>

      <h2 className="titulo-galeria mt-12 text-[22px] font-bold">Critérios de UX</h2>
      <p className="mt-2 max-w-3xl text-[14px] text-texto-2">Toda peça e toda tela nova cumpre os que se aplicam. Cada página da galeria mostra quais atende e como testar.</p>
      <div className="mt-4 overflow-x-auto rounded-lg border border-linha bg-painel">
        <table className="w-full min-w-[560px] text-[13px]">
          <tbody>
            {CRITERIOS.map((c) => (
              <tr key={c.id} className="border-b border-linha align-top last:border-0">
                <td className="w-14 px-3 py-2.5 font-mono text-[12px] text-texto-3">{c.id}</td>
                <td className="w-52 px-3 py-2.5 font-semibold">{c.titulo}</td>
                <td className="px-3 py-2.5 leading-relaxed text-texto-2">{c.regra}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="titulo-galeria mt-12 text-[22px] font-bold">Como uma aplicação usa</h2>
      <p className="mt-2 max-w-3xl text-[14px] text-texto-2">
        O repositório é público: basta adicionar e fixar por tag. Requer React 19 e Tailwind 4. Atenção: hoje o <code className="font-mono text-[13px]">styles.css</code> também
        define o corpo da página (fundo, fonte de 13px e foco). Num app com tipografia própria, isso muda o app inteiro até sair o{" "}
        <code className="font-mono text-[13px]">tokens.css</code> só com variáveis.
      </p>
      <pre className="mt-4 overflow-auto rounded-lg border border-linha bg-painel p-4 font-mono text-[12.5px] leading-relaxed">{`git submodule add https://github.com/leonardo-creator/craft-ui vendor/craft-ui
npm i ./vendor/craft-ui/packages/ui

/* app.css */
@import "tailwindcss";
@import "@craft/ui/styles.css";

import { FormularioAcesso, BarraFiltros, Indicador, TabelaDados, Dialogo } from "@craft/ui";
import { Viewport3D } from "@craft/ui/viewport";   // só quem usa 3D`}</pre>
    </article>
  );
}

import { CRITERIOS } from "../criterios";
import inventario from "../dados/inventario.json";
import { Cabecalho } from "../Pagina";

const INV = inventario as { f: string; c: string; l: number; r: number; s: string[] }[];

export function Sobre() {
  const frentes = [...new Set(INV.map((i) => i.f))];
  const cobertos = INV.filter((i) => i.s.length).length;
  const numeros: [string, string, string][] = [
    [INV.length.toLocaleString("pt-BR"), "componentes mapeados", "nas 7 frentes"],
    [INV.reduce((s, i) => s + i.l, 0).toLocaleString("pt-BR"), "linhas de interface", "em arquivos .tsx hoje"],
    [`${Math.round((cobertos / INV.length) * 100)}%`, "já têm peça-base", `${cobertos} de ${INV.length}`],
    [`${CRITERIOS.length}`, "critérios de UX", "cada um com teste"],
  ];
  return (
    <article className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-8 sm:pt-10">
      <Cabecalho
        grupo="Visão geral"
        titulo="Por que esta biblioteca existe"
        resumo={
          <>
            Os sete programas REA cresceram copiando as mesmas peças de tela uns dos outros. Aqui fica uma versão única e melhorada de cada uma, e as frentes migram depois,
            uma por vez, trocando as cópias locais por imports do <code className="font-mono text-[14px]">@craft/ui</code>.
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

      <h2 className="titulo-galeria mt-12 text-[22px] font-bold">O que dava errado</h2>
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

      <h2 className="titulo-galeria mt-12 text-[22px] font-bold">Como uma frente vai usar</h2>
      <p className="mt-2 max-w-3xl text-[14px] text-texto-2">
        O repositório é público: basta clonar e fixar por tag. Frentes: {frentes.join(", ")}. A 08 precisa subir para React 19 e Tailwind 4 antes.
      </p>
      <pre className="mt-4 overflow-auto rounded-lg border border-linha bg-painel p-4 font-mono text-[12.5px] leading-relaxed">{`git submodule add https://github.com/leonardo-creator/craft-ui vendor/craft-ui
npm i ./vendor/craft-ui/packages/ui

/* app.css */
@import "tailwindcss";
@import "@craft/ui/styles.css";

import { ProvedorComandos, BarraFerramentas, useBarraFerramentas, Dialogo, InputEngenharia } from "@craft/ui";
import { Viewport3D } from "@craft/ui/viewport";   // só quem usa 3D`}</pre>
    </article>
  );
}

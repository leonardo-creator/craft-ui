"use client";

import type { ReactNode } from "react";
import { Icone } from "../base/icones";

export interface PlanoPreco {
  id: string;
  nome: ReactNode;
  preco: ReactNode;
  periodo?: ReactNode;
  descricao?: ReactNode;
  recursos?: ReactNode[];
  cta?: ReactNode;
  destaque?: boolean;
  selo?: ReactNode;
}

export interface GradePlanosProps {
  planos: PlanoPreco[];
  titulo?: ReactNode;
  subtitulo?: ReactNode;
  colunas?: 1 | 2 | 3 | 4;
  className?: string;
  id?: string;
  "data-testid"?: string;
}

const GRADE_COLUNAS: Record<1 | 2 | 3 | 4, string> = {
  1: "",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-2 lg:grid-cols-4",
};

export function GradePlanos({
  planos,
  titulo,
  subtitulo,
  colunas,
  className = "",
  id,
  "data-testid": dataTestId,
}: GradePlanosProps) {
  const quantidade = Math.min(Math.max(planos.length, 1), 4) as 1 | 2 | 3 | 4;
  const colunasFinais = colunas ?? quantidade;

  return (
    <section
      id={id}
      data-testid={dataTestId}
      className={`bg-fundo px-[var(--cr-densidade-espaco)] py-12 text-texto ${className}`}
    >
      {(titulo || subtitulo) && (
        <header className="mx-auto mb-8 max-w-2xl text-center">
          {titulo && <h2 className="text-2xl font-semibold tracking-tight text-texto sm:text-3xl">{titulo}</h2>}
          {subtitulo && <p className="mt-2 text-[13.5px] leading-relaxed text-texto-2">{subtitulo}</p>}
        </header>
      )}
      <ul className={`mx-auto grid max-w-5xl list-none grid-cols-1 gap-4 p-0 ${GRADE_COLUNAS[colunasFinais]}`}>
        {planos.map((plano) => (
          <li key={plano.id} className="flex">
            <article
              data-destaque={plano.destaque ? "true" : "false"}
              className={`flex w-full flex-col border bg-painel p-5 ${
                plano.destaque
                  ? "border-acento ring-1 ring-acento-borda"
                  : "border-linha"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[15px] font-semibold text-texto">{plano.nome}</h3>
                {(plano.selo || plano.destaque) && (
                  <span className="shrink-0 rounded-full border border-acento-borda bg-acento-suave px-2 py-0.5 text-[10.5px] font-medium text-acento">
                    {plano.selo ?? "Mais popular"}
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-[30px] leading-none font-semibold tabular-nums text-texto">
                  {plano.preco}
                </span>
                {plano.periodo && <span className="text-[12px] text-texto-3">{plano.periodo}</span>}
              </div>
              {plano.descricao && <p className="mt-2 text-[12.5px] leading-relaxed text-texto-2">{plano.descricao}</p>}
              {plano.recursos && plano.recursos.length > 0 && (
                <ul className="mt-4 flex list-none flex-col gap-1.5 p-0 text-[12.5px] text-texto-2">
                  {plano.recursos.map((recurso, indice) => (
                    <li key={indice} className="flex items-start gap-1.5">
                      <span className="mt-0.5 shrink-0 text-sucesso">
                        <Icone nome="ok" tamanho={13} />
                      </span>
                      <span className="min-w-0">{recurso}</span>
                    </li>
                  ))}
                </ul>
              )}
              {plano.cta && <div className="mt-5 pt-1">{plano.cta}</div>}
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

export type ValorCelula = boolean | "parcial" | ReactNode;

export interface ColunaComparativa {
  id: string;
  nome: ReactNode;
  destaque?: boolean;
}

export interface LinhaComparativa {
  id?: string;
  nome: ReactNode;
  descricao?: ReactNode;
  valores: Record<string, ValorCelula>;
}

export interface TabelaComparativaProps {
  planos: ColunaComparativa[];
  recursos: LinhaComparativa[];
  rotulo?: string;
  legenda?: ReactNode;
  className?: string;
  "data-testid"?: string;
}

function CelulaValor({ valor }: { valor: ValorCelula }) {
  if (typeof valor === "boolean") {
    return valor ? (
      <span className="inline-flex items-center justify-center text-sucesso" data-valor="incluido">
        <Icone nome="ok" tamanho={15} />
        <span className="sr-only">Incluído</span>
      </span>
    ) : (
      <span className="inline-flex items-center justify-center text-texto-3" data-valor="ausente">
        <Icone nome="fechar" tamanho={13} />
        <span className="sr-only">Não incluído</span>
      </span>
    );
  }
  if (valor === "parcial") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-alerta" data-valor="parcial">
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-alerta" />
        Parcial
      </span>
    );
  }
  return (
    <span className="text-[12px] text-texto-2" data-valor="personalizado">
      {valor ?? "—"}
    </span>
  );
}

export function TabelaComparativa({
  planos,
  recursos,
  rotulo = "Comparação de recursos",
  legenda,
  className = "",
  "data-testid": dataTestId,
}: TabelaComparativaProps) {
  return (
    <div data-testid={dataTestId} className={`w-full min-w-0 max-w-full overflow-x-auto ${className}`}>
      <table className="w-full sm:min-w-[520px] border-collapse text-left text-[12.5px] text-texto">
        <caption className="sr-only">{rotulo}</caption>
        <thead>
          <tr className="border-b border-linha-forte">
            <th scope="col" className="px-2 py-2.5 text-[11.5px] font-semibold text-texto-2 sm:px-3">
              Recurso
            </th>
            {planos.map((plano) => (
              <th
                key={plano.id}
                scope="col"
                data-destaque={plano.destaque ? "true" : "false"}
                className={`px-2 py-2.5 text-center text-[11.5px] font-semibold sm:px-3 ${
                  plano.destaque ? "bg-acento-suave text-acento" : "text-texto-2"
                }`}
              >
                {plano.nome}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {recursos.map((recurso, indiceLinha) => (
            <tr key={recurso.id ?? indiceLinha} className="border-b border-linha last:border-b-0">
              <th scope="row" className="px-2 py-2.5 font-normal sm:px-3">
                <span className="block font-medium text-texto">{recurso.nome}</span>
                {recurso.descricao && <span className="mt-0.5 block text-[11px] text-texto-3">{recurso.descricao}</span>}
              </th>
              {planos.map((plano) => (
                <td
                  key={plano.id}
                  className={`px-2 py-2.5 text-center align-middle sm:px-3 ${plano.destaque ? "bg-acento-suave/40" : ""}`}
                >
                  <CelulaValor valor={recurso.valores[plano.id]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {legenda && <p className="mt-2 text-[11px] text-texto-3">{legenda}</p>}
    </div>
  );
}
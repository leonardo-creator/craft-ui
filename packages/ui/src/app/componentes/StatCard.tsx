"use client";

import type { ReactNode } from "react";
import { Icone, type NomeIcone } from "../../base/icones";
import { variacao } from "../../web/logica";

export interface StatCardProps {
  rotulo: ReactNode;
  valor: number;
  unidade?: string;
  casas?: number;
  anterior?: number;
  melhorQuando?: "maior" | "menor";
  comparadoA?: string;
  serie?: number[];
  icone?: NomeIcone;
  ajuda?: ReactNode;
  carregando?: boolean;
  onClick?: () => void;
  className?: string;
  "data-testid"?: string;
}

function SparklineMini({ valores }: { valores: number[] }) {
  const largura = 72;
  const altura = 20;
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const faixa = maximo - minimo || 1;
  const pontos = valores
    .map((valor, indice) => {
      const x = (indice / (valores.length - 1)) * largura;
      const y = altura - 1 - ((valor - minimo) / faixa) * (altura - 2);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${largura} ${altura}`} width={largura} height={altura} className="shrink-0 overflow-visible" aria-hidden="true">
      <polyline points={pontos} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StatCard({
  rotulo,
  valor,
  unidade,
  casas = 0,
  anterior,
  melhorQuando = "maior",
  comparadoA = "período anterior",
  serie,
  icone,
  ajuda,
  carregando = false,
  onClick,
  className = "",
  "data-testid": dataTestId,
}: StatCardProps) {  if (carregando) {
    return (
      <div
        data-testid={dataTestId}
        data-carregando="true"
        aria-busy="true"
        className={`block w-full border border-linha bg-painel p-3 ${className}`}
      >
        <div className="h-3 w-24 animate-pulse rounded bg-painel-2 motion-reduce:animate-none" />
        <div className="mt-2 h-6 w-32 animate-pulse rounded bg-painel-2 motion-reduce:animate-none" />
        <div className="mt-2 h-3 w-20 animate-pulse rounded bg-painel-2 motion-reduce:animate-none" />
      </div>
    );
  }

  const v = variacao(valor, anterior, melhorQuando);
  const cor = v.boa === null ? "text-texto-2" : v.boa ? "text-sucesso" : "text-erro";
  const seta = v.sentido === "subiu" ? "▲" : v.sentido === "caiu" ? "▼" : "■";
  const formatado = valor.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

  const corpo = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11.5px] text-texto-2">{rotulo}</span>
        {icone && (
          <span className="shrink-0 text-texto-3">
            <Icone nome={icone} tamanho={15} />
          </span>
        )}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="font-mono text-[24px] leading-none font-semibold tabular-nums text-texto">{formatado}</span>
        {unidade && <span className="text-[12px] text-texto-3">{unidade}</span>}
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        {anterior !== undefined ? (
          <span data-variacao={v.boa === null ? "neutro" : v.boa ? "boa" : "ruim"} className={`text-[11px] tabular-nums ${cor}`}>
            <span aria-hidden="true">{seta}</span>{" "}
            {v.relativa === null
              ? "—"
              : `${Math.abs(v.relativa * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}
            <span className="text-texto-3"> vs {comparadoA}</span>
            <span className="sr-only">{v.sentido === "igual" ? ", sem mudança" : v.boa ? ", melhorou" : ", piorou"}</span>
          </span>
        ) : (
          ajuda && <span className="text-[11px] text-texto-3">{ajuda}</span>
        )}
        {serie && serie.length > 1 && (
          <span className={cor}>
            <SparklineMini valores={serie} />
          </span>
        )}
      </div>
      {anterior !== undefined && ajuda && <div className="mt-1 text-[11px] text-texto-3">{ajuda}</div>}
    </>
  );
  const classesBase = `block w-full border border-linha bg-painel p-3 text-left transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none ${className}`;
  if (onClick) {
    return (
      <button type="button" onClick={onClick} data-testid={dataTestId} className={`${classesBase} hover:border-acento-borda hover:bg-acento-suave`}>
        {corpo}
      </button>
    );
  }
  return (
    <div data-testid={dataTestId} className={classesBase}>
      {corpo}
    </div>
  );
}
/**
 * Indicador (KPI) — número principal, unidade, variação contra o período anterior
 * e tendência. Visto em: projectobra (EvmKpiCards, StatusCards, dashboard-stats-grid),
 * gestaooficina (caixa-stats), controle-pessoal (estatisticas), conformidade
 * (dashboard), enem (stat-charts), rdo (CountUp).
 *
 * Regra: a seta diz o sentido; a cor diz se é bom ou ruim (`melhorQuando`), porque
 * "atraso subiu" é ruim mesmo sendo seta para cima.
 */
import type { ReactNode } from "react";
import { Sparkline } from "../graficos/Sparkline";
import { variacao } from "./logica";

export function Indicador({
  rotulo,
  valor,
  unidade,
  casas = 0,
  anterior,
  melhorQuando = "maior",
  comparadoA = "mês anterior",
  serie,
  ajuda,
  onClick,
}: {
  rotulo: ReactNode;
  valor: number;
  unidade?: string;
  casas?: number;
  anterior?: number;
  melhorQuando?: "maior" | "menor";
  comparadoA?: string;
  serie?: number[];
  ajuda?: ReactNode;
  /** Torna o cartão clicável (ex.: abrir a lista filtrada). */
  onClick?: () => void;
}) {
  const v = variacao(valor, anterior, melhorQuando);
  const cor = v.boa === null ? "text-texto-2" : v.boa ? "text-sucesso" : "text-erro";
  const seta = v.sentido === "subiu" ? "▲" : v.sentido === "caiu" ? "▼" : "■";
  const corpo = (
    <>
      <div className="text-[11.5px] text-texto-2">{rotulo}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="font-mono text-[24px] leading-none font-semibold text-texto">{valor.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}</span>
        {unidade && <span className="text-[12px] text-texto-3">{unidade}</span>}
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        {anterior !== undefined ? (
          <span className={`text-[11px] ${cor}`}>
            <span aria-hidden="true">{seta}</span> {v.relativa === null ? "—" : `${Math.abs(v.relativa * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}
            <span className="text-texto-3"> vs {comparadoA}</span>
            <span className="sr-only">{v.sentido === "igual" ? ", sem mudança" : v.boa ? ", melhorou" : ", piorou"}</span>
          </span>
        ) : (
          <span className="text-[11px] text-texto-3">{ajuda}</span>
        )}
        {serie && serie.length > 1 && <Sparkline valores={serie} largura={72} altura={20} mostrarUltimo={false} />}
      </div>
      {anterior !== undefined && ajuda && <div className="mt-1 text-[11px] text-texto-3">{ajuda}</div>}
    </>
  );
  const cls = "block w-full border border-linha bg-painel p-3 text-left";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} hover:border-acento-borda hover:bg-acento-suave`}>
      {corpo}
    </button>
  ) : (
    <div className={cls}>{corpo}</div>
  );
}

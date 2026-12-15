/**
 * Barra rápida discreta de OSNAP + Passo de Grade (@craft/ui).
 * Permite ligar/desligar individualmente Endpoint, Midpoint, Intersection,
 * Perpendicular, On-Member, Auto-subdividir e escolher o passo da grade.
 */

import type { ConfigOsnap } from "./types";
import { CORES_OSNAP } from "./types";

export interface BarraSnapCadProps {
  config: ConfigOsnap;
  onChange: (novo: ConfigOsnap) => void;
  className?: string;
}

const PASSOS: { label: string; valor: number | null }[] = [
  { label: "0,1m", valor: 0.1 },
  { label: "0,25m", valor: 0.25 },
  { label: "0,5m", valor: 0.5 },
  { label: "1,0m", valor: 1.0 },
  { label: "Livre", valor: null },
];

type ChaveToggle =
  | "endpoint"
  | "midpoint"
  | "intersection"
  | "perpendicular"
  | "onMember"
  | "grid"
  | "autoSubdividir";

const ITENS_SNAP: { key: ChaveToggle; label: string; titulo: string; cor: string }[] = [
  { key: "endpoint", label: "Nó", titulo: "OSNAP Endpoint (nó existente)", cor: CORES_OSNAP.endpoint },
  { key: "midpoint", label: "Meio", titulo: "OSNAP Midpoint (ponto médio de barra)", cor: CORES_OSNAP.midpoint },
  { key: "intersection", label: "Inter", titulo: "OSNAP Intersection (cruzamento de barras)", cor: CORES_OSNAP.intersection },
  { key: "perpendicular", label: "⊥", titulo: "OSNAP Perpendicular sobre barra", cor: CORES_OSNAP.perpendicular },
  { key: "onMember", label: "Barra", titulo: "OSNAP On-Member (ponto sobre barra)", cor: CORES_OSNAP["on-member"] },
  { key: "autoSubdividir", label: "Div", titulo: "Auto-subdividir barra ao clicar em ponto intermediário", cor: "#fb923c" },
  { key: "grid", label: "Grade", titulo: "Snap na grade", cor: CORES_OSNAP.grid },
];

export function BarraSnapCad({ config, onChange, className = "" }: BarraSnapCadProps) {
  return (
    <div
      data-testid="barra-osnap"
      className={`flex flex-wrap items-center gap-1 rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-1 text-[10px] text-slate-200 shadow-lg backdrop-blur-xs ${className}`}
    >
      <span className="mr-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-slate-400">
        OSNAP
      </span>
      {ITENS_SNAP.map((item) => {
        const ativo = config[item.key];
        return (
          <button
            key={item.key}
            type="button"
            data-testid={`osnap-${item.key}`}
            title={item.titulo}
            onClick={() => onChange({ ...config, [item.key]: !ativo })}
            className={`flex items-center gap-1 rounded px-1.5 py-0.5 font-medium transition-colors ${
              ativo
                ? "bg-slate-800 text-white ring-1 ring-slate-600"
                : "text-slate-500 hover:bg-slate-800/60 hover:text-slate-300"
            }`}
          >
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: ativo ? item.cor : "#475569" }}
            />
            <span>{item.label}</span>
          </button>
        );
      })}

      <span className="mx-0.5 h-3 w-px bg-slate-700" />

      <div className="flex items-center gap-0.5" title="Passo da grade de snap">
        {PASSOS.map((p) => {
          const ativo = config.passoGrade === p.valor;
          return (
            <button
              key={p.label}
              type="button"
              data-testid={`grade-passo-${p.valor ?? "livre"}`}
              onClick={() =>
                onChange({
                  ...config,
                  passoGrade: p.valor,
                  grid: p.valor !== null ? true : config.grid,
                })
              }
              className={`rounded px-1 py-0.5 font-mono text-[9.5px] transition-colors ${
                ativo
                  ? "bg-sky-600 font-bold text-white"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

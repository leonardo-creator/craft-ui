"use client";

import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { Icone } from "../../base/icones";
import { Popover } from "../../core/primitivas/Popover";

export interface IntervaloDatas {
  inicio: Date | null;
  fim: Date | null;
}

export interface PresetIntervaloDatas {
  rotulo: string;
  intervalo: IntervaloDatas;
}

function formatarData(data: Date | null): string {
  return data ? data.toLocaleDateString("pt-BR") : "—";
}

function formatarIntervalo(intervalo: IntervaloDatas): string {
  if (!intervalo.inicio && !intervalo.fim) return "";
  if (intervalo.inicio && intervalo.fim) return `${formatarData(intervalo.inicio)} – ${formatarData(intervalo.fim)}`;
  if (intervalo.inicio) return `${formatarData(intervalo.inicio)} – …`;
  return `… – ${formatarData(intervalo.fim)}`;
}

function paraISO(data: Date | null): string {
  if (!data || Number.isNaN(data.getTime())) return "";
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function deISO(valor: string): Date | null {
  if (!valor) return null;
  const [ano, mes, dia] = valor.split("-").map(Number);
  if (!ano || !mes || !dia) return null;
  const data = new Date(ano, mes - 1, dia);
  return Number.isNaN(data.getTime()) ? null : data;
}

export function presetsIntervaloDatas(hoje = new Date()): PresetIntervaloDatas[] {
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const ultimosSete = new Date(base);
  ultimosSete.setDate(ultimosSete.getDate() - 6);
  const inicioMes = new Date(base.getFullYear(), base.getMonth(), 1);
  return [
    { rotulo: "Hoje", intervalo: { inicio: new Date(base), fim: new Date(base) } },
    { rotulo: "Últimos 7 dias", intervalo: { inicio: ultimosSete, fim: new Date(base) } },
    { rotulo: "Este mês", intervalo: { inicio: inicioMes, fim: new Date(base) } },
  ];
}
export interface DateRangePickerProps {
  valor?: IntervaloDatas;
  valorInicial?: IntervaloDatas;
  onChange?: (intervalo: IntervaloDatas) => void;
  presets?: PresetIntervaloDatas[];
  rotulo?: string;
  placeholder?: string;
  className?: string;
  "data-testid"?: string;
}

export function DateRangePicker({
  valor,
  valorInicial,
  onChange,
  presets,
  rotulo = "Selecionar intervalo de datas",
  placeholder = "Selecionar período",
  className = "",
  "data-testid": dataTestId,
}: DateRangePickerProps) {
  const [interno, setInterno] = useState<IntervaloDatas>(valorInicial ?? { inicio: null, fim: null });
  const atual = valor ?? interno;
  const idInicio = useId();
  const idFim = useId();
  const presetsDisponiveis = useMemo(() => presets ?? presetsIntervaloDatas(), [presets]);

  function aplicar(novo: IntervaloDatas) {
    if (valor === undefined) setInterno(novo);
    onChange?.(novo);
  }

  const texto = formatarIntervalo(atual) || placeholder;

  return (
    <Popover
      rotulo={rotulo}
      data-testid={dataTestId}
      classNameGatilho={`tabular-nums ${className}`}
      gatilho={
        <>
          <Icone nome="calendario" tamanho={14} className="shrink-0 text-texto-3" />
          <span className={atual.inicio || atual.fim ? "text-texto" : "text-texto-3"}>{texto}</span>
        </>
      }
    >
      <div className="w-[280px] space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {presetsDisponiveis.map((preset) => (
            <button
              key={preset.rotulo}
              type="button"
              onClick={() => aplicar(preset.intervalo)}
              className="inline-flex h-7 items-center rounded-md border border-linha bg-painel-2 px-2 text-[11px] text-texto-2 transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:border-acento-borda hover:bg-acento-suave hover:text-acento"
            >
              {preset.rotulo}
            </button>
          ))}
        </div>        <div className="grid grid-cols-2 gap-2">
          <label htmlFor={idInicio} className="flex flex-col gap-1 text-[11px] text-texto-2">
            Início
            <input
              id={idInicio}
              type="date"
              value={paraISO(atual.inicio)}
              onChange={(e) => aplicar({ ...atual, inicio: deISO(e.target.value) })}
              className="h-8 w-full rounded-md border border-linha-forte bg-painel px-2 text-[12px] text-texto outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none focus:border-acento"
            />
          </label>
          <label htmlFor={idFim} className="flex flex-col gap-1 text-[11px] text-texto-2">
            Fim
            <input
              id={idFim}
              type="date"
              value={paraISO(atual.fim)}
              onChange={(e) => aplicar({ ...atual, fim: deISO(e.target.value) })}
              className="h-8 w-full rounded-md border border-linha-forte bg-painel px-2 text-[12px] text-texto outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none focus:border-acento"
            />
          </label>
        </div>
        <p className="text-[11px] tabular-nums text-texto-3">{formatarIntervalo(atual) || "Nenhum período selecionado"}</p>
      </div>
    </Popover>
  );
}

export interface TimePickerProps {
  valor?: string;
  valorInicial?: string;
  onChange?: (valor: string) => void;
  passo?: number;
  rotulo?: string;
  disabled?: boolean;
  className?: string;
  "data-testid"?: string;
}

function normalizarHora(texto: string): string | null {
  const encontro = /^(\d{1,2}):(\d{2})/.exec(texto.trim());
  if (!encontro) return null;
  const horas = Number(encontro[1]);
  const minutos = Number(encontro[2]);
  if (horas > 23 || minutos > 59) return null;
  return `${String(horas).padStart(2, "0")}:${String(minutos).padStart(2, "0")}`;
}

function somarMinutos(hora: string, delta: number): string {
  const [horas, minutos] = hora.split(":").map(Number);
  const total = (((horas * 60 + minutos + delta) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
export function TimePicker({
  valor,
  valorInicial = "09:00",
  onChange,
  passo = 15,
  rotulo = "Horário",
  disabled = false,
  className = "",
  "data-testid": dataTestId,
}: TimePickerProps) {
  const [interno, setInterno] = useState(valorInicial);
  const atual = valor ?? interno;

  function aplicar(hora: string) {
    if (valor === undefined) setInterno(hora);
    onChange?.(hora);
  }

  function teclas(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const base = normalizarHora(atual) ?? "00:00";
    aplicar(somarMinutos(base, e.key === "ArrowUp" ? passo : -passo));
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border border-linha-forte bg-painel px-2 transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none focus-within:border-acento ${className}`}>
      <Icone nome="relogio" tamanho={14} className="shrink-0 text-texto-3" />
      <input
        type="time"
        value={normalizarHora(atual) ?? ""}
        step={passo * 60}
        disabled={disabled}
        aria-label={rotulo}
        data-testid={dataTestId}
        onChange={(e) => {
          const normalizada = normalizarHora(e.target.value);
          if (normalizada) aplicar(normalizada);
        }}
        onKeyDown={teclas}
        className="h-8 min-w-0 bg-transparent text-[12px] tabular-nums text-texto outline-none disabled:cursor-not-allowed disabled:opacity-50"
      />
    </span>
  );
}
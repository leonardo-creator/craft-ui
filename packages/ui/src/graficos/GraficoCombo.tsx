/**
 * Gráficos executivos combinados do `@craft/ui`:
 *  - `GraficoBarrasEmpilhadas`: barras empilhadas ou agrupadas multi-série com
 *    linha de capacidade máxima (destaque de sobrealocação), série acumulada
 *    opcional no eixo direito, legenda clicável e tooltip interativo.
 *  - `GraficoParetoABC`: barras decrescentes coloridas por Classe A (≤80%),
 *    B (80–95%) e C (>95%) + curva de % acumulada no eixo direito.
 */
import { useMemo, useState } from "react";
import { CORES_SERIE, useTamanho } from "./GraficoXY";

export interface SerieBarra {
  id: string;
  nome: string;
  cor?: string;
}

export interface PontoBarraEmpilhada {
  chave: string;
  rotulo: string;
  /** Mapa serieId -> valor numérico. */
  valores: Record<string, number>;
  /** Linha de capacidade máxima no período (opcional). */
  capacidade?: number | null;
  /** Valor acumulado opcional no eixo direito (ex.: curva acumulada de suprimentos). */
  acumulado?: number | null;
  /** Detalhes extras exibidos no tooltip (ex.: tarefas ativas no período). */
  detalhes?: string[];
}

export function GraficoBarrasEmpilhadas({
  series,
  pontos,
  modo = "empilhado",
  altura = 280,
  unidade = "",
  formatarValor = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }),
  rotuloCapacidade = "Capacidade",
  mostrarAcumulado = false,
  formatarAcumulado,
}: {
  series: SerieBarra[];
  pontos: PontoBarraEmpilhada[];
  modo?: "empilhado" | "agrupado";
  altura?: number;
  unidade?: string;
  formatarValor?: (v: number) => string;
  rotuloCapacidade?: string;
  mostrarAcumulado?: boolean;
  formatarAcumulado?: (v: number) => string;
}) {
  const [ref, tam] = useTamanho<HTMLDivElement>();
  const [ocultas, setOcultas] = useState<Set<string>>(() => new Set());
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const visiveis = useMemo(
    () => series.filter((s) => !ocultas.has(s.id)),
    [series, ocultas],
  );

  const M = { esq: 62, dir: mostrarAcumulado ? 58 : 18, topo: 16, base: 36 };
  const W = Math.max(320, tam.w);
  const H = altura;
  const areaW = Math.max(80, W - M.esq - M.dir);
  const areaH = Math.max(80, H - M.topo - M.base);

  const { maxVal, maxAcum } = useMemo(() => {
    let mv = 0;
    let ma = 0;
    for (const p of pontos) {
      if (modo === "empilhado") {
        const soma = visiveis.reduce((acc, s) => acc + (p.valores[s.id] ?? 0), 0);
        mv = Math.max(mv, soma);
      } else {
        for (const s of visiveis) mv = Math.max(mv, p.valores[s.id] ?? 0);
      }
      if (p.capacidade != null) mv = Math.max(mv, p.capacidade);
      if (p.acumulado != null) ma = Math.max(ma, p.acumulado);
    }
    return { maxVal: mv > 0 ? mv * 1.12 : 1, maxAcum: ma > 0 ? ma * 1.08 : 1 };
  }, [pontos, visiveis, modo]);

  const yPos = (v: number) => M.topo + areaH - (v / maxVal) * areaH;
  const yAcum = (v: number) => M.topo + areaH - (v / maxAcum) * areaH;
  const n = Math.max(1, pontos.length);
  const passoX = areaW / n;
  const barLarg = Math.max(4, Math.min(44, passoX * 0.72));
  const pularRotulo = Math.max(1, Math.ceil(n / Math.max(4, Math.floor(areaW / 62))));
  const ticksY = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxVal);

  const hoverPonto = hoverIdx != null ? pontos[hoverIdx] ?? null : null;

  return (
    <div className="flex flex-col gap-2">
      <div ref={ref} className="relative w-full select-none" style={{ height: H }}>
        <svg width={W} height={H} className="block overflow-visible">
          {ticksY.map((v, i) => {
            const y = yPos(v);
            return (
              <g key={i}>
                <line
                  x1={M.esq}
                  x2={W - M.dir}
                  y1={y}
                  y2={y}
                  stroke="var(--cr-linha)"
                  strokeDasharray={i === 0 ? undefined : "3 3"}
                />
                <text
                  x={M.esq - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-texto-3 font-mono text-[10px]"
                >
                  {formatarValor(v)}
                </text>
              </g>
            );
          })}

          {pontos.map((p, idx) => {
            const cx = M.esq + idx * passoX + passoX / 2;
            const total = visiveis.reduce((acc, s) => acc + (p.valores[s.id] ?? 0), 0);
            const sobre = p.capacidade != null && p.capacidade > 0 && total > p.capacidade + 1e-6;
            let acum = 0;

            return (
              <g
                key={p.chave}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx((cur) => (cur === idx ? null : cur))}
                className="cursor-pointer"
              >
                <rect
                  x={M.esq + idx * passoX}
                  y={M.topo}
                  width={passoX}
                  height={areaH}
                  fill={hoverIdx === idx ? "var(--cr-acento)" : "transparent"}
                  opacity={hoverIdx === idx ? 0.06 : 0}
                />
                {modo === "empilhado"
                  ? visiveis.map((s) => {
                      const val = p.valores[s.id] ?? 0;
                      if (val <= 0) return null;
                      const y1 = yPos(acum + val);
                      const y0 = yPos(acum);
                      acum += val;
                      const cor = s.cor ?? CORES_SERIE[series.indexOf(s) % CORES_SERIE.length];
                      return (
                        <rect
                          key={s.id}
                          x={cx - barLarg / 2}
                          y={y1}
                          width={barLarg}
                          height={Math.max(1, y0 - y1)}
                          fill={cor}
                          rx={1}
                        />
                      );
                    })
                  : visiveis.map((s, si) => {
                      const val = p.valores[s.id] ?? 0;
                      if (val <= 0) return null;
                      const subW = Math.max(2, barLarg / Math.max(1, visiveis.length) - 1);
                      const x = cx - barLarg / 2 + si * (subW + 1);
                      const y1 = yPos(val);
                      const cor = s.cor ?? CORES_SERIE[series.indexOf(s) % CORES_SERIE.length];
                      return (
                        <rect
                          key={s.id}
                          x={x}
                          y={y1}
                          width={subW}
                          height={Math.max(1, yPos(0) - y1)}
                          fill={cor}
                          rx={1}
                        />
                      );
                    })}

                {sobre && (
                  <rect
                    x={cx - barLarg / 2 - 1}
                    y={yPos(total) - 2}
                    width={barLarg + 2}
                    height={3}
                    fill="var(--cr-erro)"
                    rx={1}
                  />
                )}

                {idx % pularRotulo === 0 && (
                  <text
                    x={cx}
                    y={H - 12}
                    textAnchor="middle"
                    className="fill-texto-3 font-mono text-[10px]"
                  >
                    {p.rotulo}
                  </text>
                )}
              </g>
            );
          })}

          {/* Linha de capacidade máxima */}
          {pontos.some((p) => p.capacidade != null && p.capacidade > 0) && (
            <path
              d={pontos
                .map((p, idx) => {
                  const x = M.esq + idx * passoX + passoX / 2;
                  const y = yPos(p.capacidade ?? 0);
                  return `${idx === 0 ? "M" : "L"}${x} ${y}`;
                })
                .join(" ")}
              fill="none"
              stroke="var(--cr-erro)"
              strokeWidth={1.75}
              strokeDasharray="5 3"
            />
          )}

          {/* Curva acumulada opcional (eixo direito) */}
          {mostrarAcumulado && pontos.some((p) => p.acumulado != null) && (
            <g>
              <path
                d={pontos
                  .map((p, idx) => {
                    const x = M.esq + idx * passoX + passoX / 2;
                    const y = yAcum(p.acumulado ?? 0);
                    return `${idx === 0 ? "M" : "L"}${x} ${y}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="var(--cr-alerta)"
                strokeWidth={2}
              />
              {[0, 0.5, 1].map((f, i) => {
                const v = f * maxAcum;
                const y = yAcum(v);
                return (
                  <text
                    key={i}
                    x={W - M.dir + 6}
                    y={y + 3.5}
                    textAnchor="start"
                    className="fill-alerta font-mono text-[10px]"
                  >
                    {(formatarAcumulado ?? formatarValor)(v)}
                  </text>
                );
              })}
            </g>
          )}
        </svg>

        {hoverPonto && hoverIdx != null && (
          <div
            className="pointer-events-none absolute z-20 min-w-[190px] max-w-[280px] rounded border border-linha-forte bg-painel px-2.5 py-2 text-[11px] shadow-flutuante"
            style={{
              left: Math.min(M.esq + hoverIdx * passoX + passoX / 2 + 12, W - 260),
              top: M.topo + 4,
            }}
          >
            <div className="mb-1 flex items-center justify-between gap-2 border-b border-linha pb-1 font-semibold text-texto">
              <span>{hoverPonto.rotulo}</span>
              {hoverPonto.capacidade != null && hoverPonto.capacidade > 0 && (
                <span className="font-mono text-[10px] font-normal text-texto-3">
                  {rotuloCapacidade}: {formatarValor(hoverPonto.capacidade)} {unidade}
                </span>
              )}
            </div>
            <div className="space-y-0.5 font-mono">
              {visiveis
                .filter((s) => (hoverPonto.valores[s.id] ?? 0) > 0)
                .map((s) => {
                  const cor = s.cor ?? CORES_SERIE[series.indexOf(s) % CORES_SERIE.length];
                  return (
                    <div key={s.id} className="flex items-center gap-1.5">
                      <span className="inline-block h-2 w-2 shrink-0 rounded-xs" style={{ background: cor }} />
                      <span className="truncate font-sans text-texto-2">{s.nome}</span>
                      <span className="ml-auto pl-2 text-texto">
                        {formatarValor(hoverPonto.valores[s.id] ?? 0)} {unidade}
                      </span>
                    </div>
                  );
                })}
            </div>
            {hoverPonto.detalhes && hoverPonto.detalhes.length > 0 && (
              <div className="mt-1.5 border-t border-linha pt-1 text-[10px] text-texto-3">
                {hoverPonto.detalhes.slice(0, 4).map((d, i) => (
                  <div key={i} className="truncate">• {d}</div>
                ))}
                {hoverPonto.detalhes.length > 4 && (
                  <div>+{hoverPonto.detalhes.length - 4} tarefa(s)</div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {series.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[11px]">
          {series.map((s, i) => {
            const cor = s.cor ?? CORES_SERIE[i % CORES_SERIE.length];
            const off = ocultas.has(s.id);
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={!off}
                onClick={() =>
                  setOcultas((prev) => {
                    const next = new Set(prev);
                    if (next.has(s.id)) next.delete(s.id);
                    else next.add(s.id);
                    return next;
                  })
                }
                className={`flex items-center gap-1.5 transition-opacity ${off ? "text-texto-3 line-through opacity-55" : "text-texto-2 hover:text-texto"}`}
              >
                <span className="inline-block h-2.5 w-2.5 rounded-xs" style={{ background: cor }} />
                <span>{s.nome}</span>
              </button>
            );
          })}
          {pontos.some((p) => p.capacidade != null && p.capacidade > 0) && (
            <span className="ml-auto flex items-center gap-1.5 text-erro">
              <svg width="16" height="8"><line x1="0" y1="4" x2="16" y2="4" stroke="var(--cr-erro)" strokeWidth="2" strokeDasharray="4 2" /></svg>
              {rotuloCapacidade}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export interface ItemParetoABC {
  id: string;
  nome: string;
  valor: number;
  pctIndividual: number;
  pctAcumulado: number;
  classe: "A" | "B" | "C";
  subtipo?: string;
}

const COR_CLASSE: Record<"A" | "B" | "C", string> = {
  A: "var(--cr-acento)",
  B: "var(--cr-alerta)",
  C: "var(--cr-texto-3)",
};

export function GraficoParetoABC({
  itens,
  altura = 260,
  formatarValor = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
}: {
  itens: ItemParetoABC[];
  altura?: number;
  formatarValor?: (v: number) => string;
}) {
  const [ref, tam] = useTamanho<HTMLDivElement>();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const M = { esq: 72, dir: 46, topo: 16, base: 44 };
  const W = Math.max(320, tam.w);
  const H = altura;
  const areaW = Math.max(80, W - M.esq - M.dir);
  const areaH = Math.max(80, H - M.topo - M.base);
  const maxVal = Math.max(1, ...itens.map((i) => i.valor)) * 1.1;
  const n = Math.max(1, itens.length);
  const passoX = areaW / n;
  const barLarg = Math.max(8, Math.min(48, passoX * 0.68));
  const yVal = (v: number) => M.topo + areaH - (v / maxVal) * areaH;
  const yPct = (p: number) => M.topo + areaH - (Math.min(100, Math.max(0, p)) / 100) * areaH;

  const hoverItem = hoverIdx != null ? itens[hoverIdx] ?? null : null;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height: H }}>
      <svg width={W} height={H} className="block overflow-visible">
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
          const y = yVal(f * maxVal);
          return (
            <g key={i}>
              <line x1={M.esq} x2={W - M.dir} y1={y} y2={y} stroke="var(--cr-linha)" strokeDasharray={i === 0 ? undefined : "3 3"} />
              <text x={M.esq - 6} y={y + 3.5} textAnchor="end" className="fill-texto-3 font-mono text-[10px]">
                {formatarValor(f * maxVal)}
              </text>
            </g>
          );
        })}

        {/* Linhas de corte 80% (Classe A) e 95% (Classe B) */}
        {[80, 95].map((corte) => (
          <g key={corte}>
            <line
              x1={M.esq}
              x2={W - M.dir}
              y1={yPct(corte)}
              y2={yPct(corte)}
              stroke={corte === 80 ? "var(--cr-acento)" : "var(--cr-alerta)"}
              strokeDasharray="4 3"
              opacity={0.7}
            />
            <text
              x={W - M.dir + 6}
              y={yPct(corte) + 3.5}
              className="font-mono text-[10px]"
              fill={corte === 80 ? "var(--cr-acento)" : "var(--cr-alerta)"}
            >
              {corte}%
            </text>
          </g>
        ))}

        {itens.map((item, idx) => {
          const cx = M.esq + idx * passoX + passoX / 2;
          const y1 = yVal(item.valor);
          return (
            <g
              key={item.id}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx((cur) => (cur === idx ? null : cur))}
              className="cursor-pointer"
            >
              <rect
                x={cx - barLarg / 2}
                y={y1}
                width={barLarg}
                height={Math.max(1, yVal(0) - y1)}
                fill={COR_CLASSE[item.classe]}
                opacity={hoverIdx === idx ? 1 : 0.85}
                rx={2}
              />
              <text
                x={cx}
                y={H - 14}
                textAnchor="middle"
                className="fill-texto-3 text-[10px]"
              >
                {item.nome.length > 10 ? `${item.nome.slice(0, 9)}…` : item.nome}
              </text>
            </g>
          );
        })}

        {/* Linha de % acumulado */}
        {itens.length > 0 && (
          <g>
            <path
              d={itens
                .map((item, idx) => {
                  const cx = M.esq + idx * passoX + passoX / 2;
                  return `${idx === 0 ? "M" : "L"}${cx} ${yPct(item.pctAcumulado)}`;
                })
                .join(" ")}
              fill="none"
              stroke="var(--cr-erro)"
              strokeWidth={2}
            />
            {itens.map((item, idx) => {
              const cx = M.esq + idx * passoX + passoX / 2;
              return (
                <circle
                  key={item.id}
                  cx={cx}
                  cy={yPct(item.pctAcumulado)}
                  r={3}
                  fill="var(--cr-painel)"
                  stroke="var(--cr-erro)"
                  strokeWidth={1.75}
                />
              );
            })}
          </g>
        )}
      </svg>

      {hoverItem && hoverIdx != null && (
        <div
          className="pointer-events-none absolute z-20 min-w-[200px] rounded border border-linha-forte bg-painel px-2.5 py-2 text-[11px] shadow-flutuante"
          style={{
            left: Math.min(M.esq + hoverIdx * passoX + passoX / 2 + 12, W - 230),
            top: M.topo + 4,
          }}
        >
          <div className="font-semibold text-texto">{hoverItem.nome}</div>
          <div className="mt-1 space-y-0.5 font-mono text-texto-2">
            <div>Valor: <strong className="text-texto">{formatarValor(hoverItem.valor)}</strong></div>
            <div>Participação: <strong className="text-texto">{hoverItem.pctIndividual.toFixed(1)}%</strong></div>
            <div>Acumulado: <strong className="text-texto">{hoverItem.pctAcumulado.toFixed(1)}%</strong> · Classe <strong className="text-acento">{hoverItem.classe}</strong></div>
          </div>
        </div>
      )}
    </div>
  );
}

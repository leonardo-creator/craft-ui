"use client";

import { useId, type CSSProperties } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export interface AnimatedBeamNo {
  id: string;
  rotulo: string;
  tag?: string;
}

export interface AnimatedBeamProps {
  centro: { rotulo: string; subtitulo?: string };
  esquerda: AnimatedBeamNo[];
  direita: AnimatedBeamNo[];
  className?: string;
  "data-testid"?: string;
}

const LARGURA = 600;
const ALTURA = 320;
const CENTRO_X = 300;
const CENTRO_Y = 160;
const ESQUERDA_X = 100;
const DIREITA_X = 500;

const KEYFRAMES =
  "@keyframes cr-animated-beam{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}" +
  "@media (prefers-reduced-motion:reduce){.cr-animated-beam-path{animation:none!important;stroke-dasharray:none!important;opacity:0.65}}";

function posicaoY(indice: number, total: number): number {
  if (total <= 1) return CENTRO_Y;
  return 34 + (indice * (ALTURA - 68)) / (total - 1);
}

function caminhoEsquerda(y: number): string {
  return `M ${ESQUERDA_X} ${y} C ${ESQUERDA_X + 84} ${y}, ${CENTRO_X - 92} ${CENTRO_Y}, ${CENTRO_X} ${CENTRO_Y}`;
}

function caminhoDireita(y: number): string {
  return `M ${CENTRO_X} ${CENTRO_Y} C ${CENTRO_X + 92} ${CENTRO_Y}, ${DIREITA_X - 84} ${y}, ${DIREITA_X} ${y}`;
}

export function AnimatedBeam({
  centro,
  esquerda,
  direita,
  className = "",
  "data-testid": dataTestId,
}: AnimatedBeamProps) {
  const reduzido = useMovimentoReduzido();
  const gradienteId = `cr-beam-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const curvas = [
    ...esquerda.map((no, indice) => ({
      id: `e-${no.id}`,
      d: caminhoEsquerda(posicaoY(indice, esquerda.length)),
      atraso: indice * 0.28,
    })),
    ...direita.map((no, indice) => ({
      id: `d-${no.id}`,
      d: caminhoDireita(posicaoY(indice, direita.length)),
      atraso: 0.14 + indice * 0.28,
    })),
  ];

  const estiloFeixe = (atraso: number): CSSProperties => ({
    stroke: `url(#${gradienteId})`,
    strokeWidth: 2,
    fill: "none",
    strokeLinecap: "round",
    strokeDasharray: "0.16 0.84",
    animationName: "cr-animated-beam",
    animationDuration: "2.8s",
    animationDelay: `${atraso}s`,
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  });

  return (
    <div
      role="group"
      aria-label="Mapa de arquitetura conectada"
      data-testid={dataTestId}
      data-animated-beam={reduzido ? "estatico" : "animado"}
      data-motion={reduzido ? "reduzido" : undefined}
      className={`relative w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-linha bg-painel p-4 text-texto ${className}`}
    >
      <style>{KEYFRAMES}</style>
      <div className="relative mx-auto w-full min-w-0" style={{ aspectRatio: `${LARGURA} / ${ALTURA}` }}>
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox={`0 0 ${LARGURA} ${ALTURA}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id={gradienteId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--cr-acento)" />
              <stop offset="1" stopColor="var(--cr-contexto)" />
            </linearGradient>
          </defs>
          {curvas.map((curva) => (
            <path
              key={`base-${curva.id}`}
              d={curva.d}
              fill="none"
              stroke="var(--cr-linha-forte)"
              strokeWidth={1.25}
              opacity={0.65}
            />
          ))}
          {curvas.map((curva) =>
            reduzido ? (
              <path
                key={`estatico-${curva.id}`}
                d={curva.d}
                pathLength={1}
                fill="none"
                stroke={`url(#${gradienteId})`}
                strokeWidth={1.5}
                opacity={0.65}
                data-animated-beam-curva={curva.id}
              />
            ) : (
              <path
                key={`feixe-${curva.id}`}
                d={curva.d}
                pathLength={1}
                className="cr-animated-beam-path"
                data-animated-beam-curva={curva.id}
                style={estiloFeixe(curva.atraso)}
              />
            ),
          )}
        </svg>

        <div className="absolute inset-0">
          {esquerda.map((no, indice) => (
            <NoBeam key={no.id} no={no} x={ESQUERDA_X} y={posicaoY(indice, esquerda.length)} />
          ))}
          {direita.map((no, indice) => (
            <NoBeam key={no.id} no={no} x={DIREITA_X} y={posicaoY(indice, direita.length)} />
          ))}
          <div
            data-animated-beam-centro=""
            className="absolute flex min-w-0 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 rounded-2xl border border-acento-borda bg-painel px-3 py-2 text-center shadow-sm transition-colors duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] hover:border-acento motion-reduce:transition-none"
            style={{
              left: `${(CENTRO_X / LARGURA) * 100}%`,
              top: `${(CENTRO_Y / ALTURA) * 100}%`,
              maxWidth: "36%",
            }}
          >
            <span className="min-w-0 max-w-full truncate text-[12px] font-semibold text-texto">
              {centro.rotulo}
            </span>
            {centro.subtitulo && (
              <span className="min-w-0 max-w-full truncate text-[10px] text-texto-2">{centro.subtitulo}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function NoBeam({ no, x, y }: { no: AnimatedBeamNo; x: number; y: number }) {
  return (
    <div
      data-animated-beam-no={no.id}
      title={no.rotulo}
      className="absolute flex min-w-0 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 rounded-xl border border-linha bg-painel px-2 py-1.5 text-center shadow-sm transition-colors duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] hover:border-acento-borda motion-reduce:transition-none"
      style={{
        left: `${(x / LARGURA) * 100}%`,
        top: `${(y / ALTURA) * 100}%`,
        maxWidth: "30%",
      }}
    >
      <span className="min-w-0 max-w-full truncate text-[11px] font-semibold text-texto">{no.rotulo}</span>
      {no.tag && (
        <span className="min-w-0 max-w-full truncate text-[9.5px] font-medium uppercase tracking-wide text-acento">
          {no.tag}
        </span>
      )}
    </div>
  );
}

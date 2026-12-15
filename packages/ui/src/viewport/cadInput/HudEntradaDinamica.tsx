/**
 * HUD Flutuante de Dynamic Input no cursor (@craft/ui).
 * Posicionado na projeção 2D real do ponto snappado com pointer-events-none
 * (nunca bloqueia o clique do usuário).
 */

import { formatarPtBr } from "./dynamicInput";
import type { Eixo3D, ModoEntradaDinamica, Ponto3D, ResultadoSnap3D } from "./types";
import { CORES_EIXO_3D, CORES_OSNAP, ROTULOS_OSNAP } from "./types";

export interface HudEntradaDinamicaProps {
  visivel: boolean;
  snap: ResultadoSnap3D | null;
  origem?: Ponto3D | null;
  eixoTravado?: Eixo3D | null;
  shiftTravado?: boolean;
  textoDigitado?: string;
  modoCampo?: ModoEntradaDinamica;
  erroDigitado?: string | null;
  modoAcao?: "desenhar" | "mover";
  /** Dimensões do container para evitar que o HUD saia da viewport. */
  larguraContainer?: number;
  alturaContainer?: number;
}

export function HudEntradaDinamica({
  visivel,
  snap,
  origem = null,
  eixoTravado = null,
  shiftTravado = false,
  textoDigitado = "",
  modoCampo = "comprimento",
  erroDigitado = null,
  modoAcao = "desenhar",
  larguraContainer = 960,
  alturaContainer = 640,
}: HudEntradaDinamicaProps) {
  if (!visivel || !snap) return null;

  const dx = origem ? snap.ponto.x - origem.x : 0;
  const dy = origem ? snap.ponto.y - origem.y : 0;
  const dz = origem ? snap.ponto.z - origem.z : 0;
  const comp = origem ? Math.hypot(dx, dy, dz) : 0;

  const offsetX = 18;
  const offsetY = 18;
  const hudW = 228;
  const hudH = textoDigitado || erroDigitado ? 104 : 76;
  const left = Math.max(8, Math.min(snap.tela.x + offsetX, larguraContainer - hudW - 8));
  const top = Math.max(8, Math.min(snap.tela.y + offsetY, alturaContainer - hudH - 8));

  const corSnap = CORES_OSNAP[snap.tipo];
  const eixoAtivo = eixoTravado ?? snap.eixoInferido ?? null;

  return (
    <div
      data-testid="hud-entrada-dinamica"
      className="pointer-events-none absolute z-30 select-none rounded-md border border-slate-700/90 bg-slate-950/92 px-2.5 py-1.5 font-mono text-[10px] text-slate-100 shadow-xl backdrop-blur-xs"
      style={{ left, top, minWidth: 196 }}
    >
      {/* Linha 1: Badge OSNAP + Badge de Eixo Travado/Inferido */}
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-semibold" style={{ color: corSnap }}>
          <span
            className="inline-block h-2 w-2 rounded-xs"
            style={{ backgroundColor: corSnap }}
          />
          <span>{snap.rotulo || ROTULOS_OSNAP[snap.tipo]}</span>
        </span>
        {eixoAtivo && (
          <span
            data-testid="badge-eixo-travado"
            className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-950"
            style={{ backgroundColor: CORES_EIXO_3D[eixoAtivo] }}
          >
            {eixoTravado
              ? shiftTravado
                ? `SHIFT ${eixoTravado.toUpperCase()}`
                : `EIXO ${eixoTravado.toUpperCase()} TRAVADO`
              : `EIXO ${eixoAtivo.toUpperCase()}`}
          </span>
        )}
      </div>

      {/* Linha 2: Comprimento L + Deltas quando há origem */}
      {origem && (
        <div className="mt-1 flex items-center justify-between gap-2 border-t border-slate-800 pt-1">
          <span className="text-sky-300 font-bold">
            {modoAcao === "mover" ? "Δ:" : "L:"} {formatarPtBr(comp)} m
          </span>
          <span className="text-slate-400">
            ({formatarPtBr(dx, 1)}; {formatarPtBr(dy, 1)}; {formatarPtBr(dz, 1)})
          </span>
        </div>
      )}

      {/* Linha 3: Coordenadas globais */}
      <div className="mt-0.5 text-[9.5px] text-slate-300">
        X:{formatarPtBr(snap.ponto.x)} · Y:{formatarPtBr(snap.ponto.y)} · Z:{formatarPtBr(snap.ponto.z)}
      </div>

      {/* Linha 4: Buffer de entrada direta por teclado */}
      {(textoDigitado.length > 0 || erroDigitado) && (
        <div
          data-testid="hud-entrada-buffer"
          className="mt-1 flex items-center justify-between gap-1.5 rounded border border-sky-500/80 bg-slate-900 px-1.5 py-0.5 text-[11px]"
        >
          <span className="text-[9px] uppercase text-sky-400">
            {modoCampo === "comprimento" ? "L" : modoCampo.toUpperCase()}
          </span>
          <span className="font-bold text-white">{textoDigitado || "—"}</span>
          <span className="text-[9px] text-slate-400">↵</span>
        </div>
      )}
      {erroDigitado && (
        <div className="mt-0.5 text-[9px] font-semibold text-rose-400">{erroDigitado}</div>
      )}
    </div>
  );
}

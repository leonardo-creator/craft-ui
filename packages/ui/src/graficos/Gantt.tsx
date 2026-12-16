/**
 * Gantt — base da tela principal da 04 (Gantt.tsx 623 linhas + PlanilhaGantt
 * 3.076) e de cronogramas nas outras frentes. Antes: escala fixa, régua feita
 * à mão. Aqui:
 *  - coluna de tarefas FIXA à esquerda, rolagem sincronizada;
 *  - régua de tempo em 2 níveis que muda com o zoom (dias → semanas → meses);
 *  - Ctrl+roda = zoom no tempo; botões −/+ e "Hoje";
 *  - setas de dependência (TI) ortogonais; caminho crítico em vermelho;
 *  - marcos (losango), resumos (colchete) com recolher/expandir, linha de base;
 *  - progresso dentro da barra; linha "hoje";
 *  - ARRASTAR a barra move a tarefa, arrastar as bordas esquerda/direita muda
 *    a duração (encaixa em dia inteiro, mínimo 1 dia) → onAlterar(id, inicio, duracao);
 *  - alças nas bordas (Início/Término) iniciam o drag-to-link: soltar na borda
 *    de outra tarefa cria a dependência TI/II/TT/IT → onConectar(origem, destino, tipo);
 *  - máquina de estado pura (criarEstadoInteracaoGantt/reduzirInteracaoGantt)
 *    com cancelamento limpo em Esc, pointercancel e blur (sem emitir callbacks).
 * Datas são DIAS a partir de `inicio` (ISO): o motor do app continua dono do calendário.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Icone } from "../base/icones";
import { useRoda } from "../base/useRoda";
import { dataDoDia, marcasTempo, nivelTempo } from "./escalas";

export interface TarefaGantt {
  id: string;
  nome: string;
  /** Dia de início (0 = data `inicio` do projeto). */
  inicio: number;
  duracao: number;
  /** 0..1 */
  progresso?: number;
  predecessoras?: string[];
  marco?: boolean;
  resumo?: boolean;
  /** Nível de recuo (0 = raiz). Filhos de um resumo vêm logo depois dele com nível maior. */
  nivel?: number;
  linhaBase?: { inicio: number; duracao: number };
}

/** Caminho crítico por folga total zero (passagem de ida dada pelas datas, volta calculada). */
export function caminhoCritico(tarefas: Pick<TarefaGantt, "id" | "inicio" | "duracao" | "predecessoras">[]): Set<string> {
  const fim = Math.max(...tarefas.map((t) => t.inicio + t.duracao));
  const sucessoras = new Map<string, string[]>();
  tarefas.forEach((t) => t.predecessoras?.forEach((p) => sucessoras.set(p, [...(sucessoras.get(p) ?? []), t.id])));
  const porId = new Map(tarefas.map((t) => [t.id, t]));
  const ls = new Map<string, number>();
  const calcLs = (id: string): number => {
    if (ls.has(id)) return ls.get(id)!;
    const t = porId.get(id)!;
    const suc = sucessoras.get(id) ?? [];
    const lf = suc.length ? Math.min(...suc.map(calcLs)) : fim;
    const v = lf - t.duracao;
    ls.set(id, v);
    return v;
  };
  const crit = new Set<string>();
  tarefas.forEach((t) => {
    if (calcLs(t.id) - t.inicio <= 1e-9) crit.add(t.id);
  });
  return crit;
}

export type TipoDependenciaGantt = "TI" | "II" | "TT" | "IT";

/** Lado de uma barra: "I" = início (borda esquerda), "T" = término (borda direita). */
export type LadoGantt = "I" | "T";

export type ModoInteracaoGantt = "mover" | "redimensionar" | "conectar";

export type MotivoCancelamentoGantt = "esc" | "pointercancel" | "blur";

export interface AlvoConexaoGantt {
  destinoId: string;
  destinoLado: LadoGantt;
}

export interface EstadoInteracaoGantt {
  modo: ModoInteracaoGantt | null;
  id: string | null;
  borda: LadoGantt | null;
  inicioOriginal: number;
  duracaoOriginal: number;
  inicio: number;
  duracao: number;
  origemId: string | null;
  origemLado: LadoGantt | null;
  destinoId: string | null;
  destinoLado: LadoGantt | null;
  tipoDependencia: TipoDependenciaGantt | null;
  ponteiro: { x: number; y: number } | null;
  x0: number;
  pxDia: number;
}

export type EventoInteracaoGantt =
  | { tipo: "iniciar"; modo: "mover"; id: string; inicio: number; duracao: number; x: number; pxDia: number }
  | { tipo: "iniciar"; modo: "redimensionar"; id: string; borda: LadoGantt; inicio: number; duracao: number; x: number; pxDia: number }
  | { tipo: "iniciar"; modo: "conectar"; origemId: string; origemLado: LadoGantt; x: number; y: number }
  | { tipo: "mover"; x: number; y?: number; alvo?: AlvoConexaoGantt | null }
  | { tipo: "soltar"; x?: number; y?: number; alvo?: AlvoConexaoGantt | null }
  | { tipo: "cancelar"; motivo?: MotivoCancelamentoGantt };

export type EfeitoInteracaoGantt =
  | { tipo: "alterar"; id: string; inicio: number; duracao: number }
  | { tipo: "conectar"; origemId: string; destinoId: string; tipoDependencia: TipoDependenciaGantt };

export interface ResultadoInteracaoGantt {
  estado: EstadoInteracaoGantt;
  efeitos: EfeitoInteracaoGantt[];
}

export function tipoDependenciaGantt(origemLado: LadoGantt, destinoLado: LadoGantt): TipoDependenciaGantt {
  return `${origemLado}${destinoLado}` as TipoDependenciaGantt;
}

export function criarEstadoInteracaoGantt(): EstadoInteracaoGantt {
  return {
    modo: null,
    id: null,
    borda: null,
    inicioOriginal: 0,
    duracaoOriginal: 0,
    inicio: 0,
    duracao: 0,
    origemId: null,
    origemLado: null,
    destinoId: null,
    destinoLado: null,
    tipoDependencia: null,
    ponteiro: null,
    x0: 0,
    pxDia: 1,
  };
}

function geometriaInteracao(estado: EstadoInteracaoGantt, x: number): Pick<EstadoInteracaoGantt, "inicio" | "duracao"> {
  const px = estado.pxDia > 0 ? estado.pxDia : 1;
  const dias = Math.round((x - estado.x0) / px);
  if (estado.modo === "mover") {
    return { inicio: estado.inicioOriginal + dias, duracao: estado.duracaoOriginal };
  }
  if (estado.modo === "redimensionar") {
    if (estado.borda === "I") {
      const avanco = Math.min(dias, Math.max(0, estado.duracaoOriginal - 1));
      return { inicio: estado.inicioOriginal + avanco, duracao: estado.duracaoOriginal - avanco };
    }
    return { inicio: estado.inicioOriginal, duracao: Math.max(1, estado.duracaoOriginal + dias) };
  }
  return { inicio: estado.inicio, duracao: estado.duracao };
}

function normalizarAlvoConexao(
  estado: Pick<EstadoInteracaoGantt, "origemId" | "origemLado">,
  alvo: AlvoConexaoGantt | null | undefined,
): Pick<EstadoInteracaoGantt, "destinoId" | "destinoLado" | "tipoDependencia"> {
  if (!estado.origemId || !estado.origemLado || !alvo || alvo.destinoId === estado.origemId) {
    return { destinoId: null, destinoLado: null, tipoDependencia: null };
  }
  return {
    destinoId: alvo.destinoId,
    destinoLado: alvo.destinoLado,
    tipoDependencia: tipoDependenciaGantt(estado.origemLado, alvo.destinoLado),
  };
}

function alvoDoEstado(estado: EstadoInteracaoGantt): AlvoConexaoGantt | null {
  return estado.destinoId && estado.destinoLado
    ? { destinoId: estado.destinoId, destinoLado: estado.destinoLado }
    : null;
}

export function reduzirInteracaoGantt(
  estado: EstadoInteracaoGantt,
  evento: EventoInteracaoGantt,
): ResultadoInteracaoGantt {
  if (evento.tipo === "cancelar") {
    return { estado: criarEstadoInteracaoGantt(), efeitos: [] };
  }

  if (evento.tipo === "iniciar") {
    const base = criarEstadoInteracaoGantt();
    if (evento.modo === "mover") {
      return {
        estado: {
          ...base,
          modo: "mover",
          id: evento.id,
          inicioOriginal: evento.inicio,
          duracaoOriginal: evento.duracao,
          inicio: evento.inicio,
          duracao: evento.duracao,
          x0: evento.x,
          pxDia: evento.pxDia,
        },
        efeitos: [],
      };
    }
    if (evento.modo === "redimensionar") {
      return {
        estado: {
          ...base,
          modo: "redimensionar",
          id: evento.id,
          borda: evento.borda,
          inicioOriginal: evento.inicio,
          duracaoOriginal: evento.duracao,
          inicio: evento.inicio,
          duracao: evento.duracao,
          x0: evento.x,
          pxDia: evento.pxDia,
        },
        efeitos: [],
      };
    }
    return {
      estado: {
        ...base,
        modo: "conectar",
        origemId: evento.origemId,
        origemLado: evento.origemLado,
        ponteiro: { x: evento.x, y: evento.y },
      },
      efeitos: [],
    };
  }

  if (!estado.modo) {
    return { estado, efeitos: [] };
  }

  if (evento.tipo === "mover") {
    if (estado.modo === "conectar") {
      const ponteiro = evento.x != null && evento.y != null ? { x: evento.x, y: evento.y } : estado.ponteiro;
      const alvo = "alvo" in evento ? evento.alvo : alvoDoEstado(estado);
      return {
        estado: { ...estado, ponteiro, ...normalizarAlvoConexao(estado, alvo) },
        efeitos: [],
      };
    }
    if (evento.x == null) {
      return { estado, efeitos: [] };
    }
    return {
      estado: { ...estado, ...geometriaInteracao(estado, evento.x) },
      efeitos: [],
    };
  }

  if (estado.modo === "conectar") {
    const alvo = "alvo" in evento ? evento.alvo : alvoDoEstado(estado);
    const efeitos: EfeitoInteracaoGantt[] = [];
    if (estado.origemId && estado.origemLado && alvo && alvo.destinoId !== estado.origemId) {
      efeitos.push({
        tipo: "conectar",
        origemId: estado.origemId,
        destinoId: alvo.destinoId,
        tipoDependencia: tipoDependenciaGantt(estado.origemLado, alvo.destinoLado),
      });
    }
    return { estado: criarEstadoInteracaoGantt(), efeitos };
  }

  const final = evento.x != null ? { ...estado, ...geometriaInteracao(estado, evento.x) } : estado;
  const efeitos: EfeitoInteracaoGantt[] = [];
  if (estado.id && (final.inicio !== estado.inicioOriginal || final.duracao !== estado.duracaoOriginal)) {
    efeitos.push({ tipo: "alterar", id: estado.id, inicio: final.inicio, duracao: final.duracao });
  }
  return { estado: criarEstadoInteracaoGantt(), efeitos };
}

export function Gantt({
  inicio,
  tarefas,
  hoje,
  selecionada,
  onSelecionar,
  onAlterar,
  onConectar,
  onDesconectar,
  altura = 360,
  alturaLinha = 26,
  mostrarCritico = true,
  mostrarLinhaBase = true,
}: {
  inicio: string;
  tarefas: TarefaGantt[];
  hoje?: number;
  selecionada?: string | null;
  onSelecionar?: (id: string) => void;
  onAlterar?: (id: string, inicio: number, duracao: number) => void;
  onConectar?: (origemId: string, destinoId: string, tipo: TipoDependenciaGantt) => void;
  onDesconectar?: (origemId: string, destinoId: string) => void;
  altura?: number;
  /** Altura de linha — a MESMA da GradeTarefas (L04/TB-01). */
  alturaLinha?: number;
  mostrarCritico?: boolean;
  mostrarLinhaBase?: boolean;
}) {
  const ALT = alturaLinha; // mesma altura da GradeTarefas ao lado (TB-01)
  const [pxDia, setPxDia] = useState(14);
  const [recolhidos, setRecolhidos] = useState<Set<string>>(new Set());
  const [interacao, setInteracao] = useState<EstadoInteracaoGantt>(criarEstadoInteracaoGantt);
  const interacaoRef = useRef(interacao);
  const rolagem = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const limparOuvintesRef = useRef<(() => void) | null>(null);
  const callbacksRef = useRef({ onAlterar, onConectar });
  callbacksRef.current = { onAlterar, onConectar };

  useEffect(
    () => () => {
      limparOuvintesRef.current?.();
      limparOuvintesRef.current = null;
    },
    [],
  );


  const criticas = useMemo(() => (mostrarCritico ? caminhoCritico(tarefas.filter((t) => !t.resumo)) : new Set<string>()), [tarefas, mostrarCritico]);

  // visíveis (respeitando resumos recolhidos)
  const visiveis = useMemo(() => {
    const out: TarefaGantt[] = [];
    let escondeAte: number | null = null;
    for (const t of tarefas) {
      const nv = t.nivel ?? 0;
      if (escondeAte != null && nv > escondeAte) continue;
      escondeAte = null;
      out.push(t);
      if (t.resumo && recolhidos.has(t.id)) escondeAte = nv;
    }
    return out;
  }, [tarefas, recolhidos]);

  const geo = (t: TarefaGantt) =>
    interacao.id === t.id && (interacao.modo === "mover" || interacao.modo === "redimensionar")
      ? { ini: interacao.inicio, dur: interacao.duracao }
      : { ini: t.inicio, dur: t.duracao };
  const fimProj = Math.max(...tarefas.map((t) => t.inicio + t.duracao), hoje ?? 0) + 7;
  const iniProj = Math.min(0, ...tarefas.map((t) => t.inicio)) - 3;
  const X = (d: number) => (d - iniProj) * pxDia;
  const largura = X(fimProj);
  const nivel = nivelTempo(pxDia);
  const ticks = marcasTempo(inicio, iniProj, fimProj, nivel);
  const meses = marcasTempo(inicio, iniProj, fimProj, "mes");
  const linha = new Map(visiveis.map((t, i) => [t.id, i]));

  function despachar(evento: EventoInteracaoGantt) {
    const { estado, efeitos } = reduzirInteracaoGantt(interacaoRef.current, evento);
    interacaoRef.current = estado;
    setInteracao(estado);
    for (const efeito of efeitos) {
      if (efeito.tipo === "alterar") callbacksRef.current.onAlterar?.(efeito.id, efeito.inicio, efeito.duracao);
      else callbacksRef.current.onConectar?.(efeito.origemId, efeito.destinoId, efeito.tipoDependencia);
    }
  }

  function encerrarOuvintes() {
    const limpar = limparOuvintesRef.current;
    limparOuvintesRef.current = null;
    limpar?.();
  }

  function cancelarInteracao(motivo: MotivoCancelamentoGantt) {
    encerrarOuvintes();
    despachar({ tipo: "cancelar", motivo });
  }

  function pontoLocal(e: { clientX: number; clientY: number }) {
    const r = svgRef.current?.getBoundingClientRect();
    return r ? { x: e.clientX - r.left, y: e.clientY - r.top } : { x: e.clientX, y: e.clientY };
  }

  function alvoSobPonteiro(clientX: number, clientY: number, origemId: string): AlvoConexaoGantt | null {
    const r = svgRef.current?.getBoundingClientRect();
    const x = clientX - (r?.left ?? 0);
    const y = clientY - (r?.top ?? 0);
    let melhor: { alvo: AlvoConexaoGantt; distancia: number } | null = null;
    for (let i = 0; i < visiveis.length; i++) {
      const t = visiveis[i];
      if (t.id === origemId || t.resumo || t.marco) continue;
      const centroY = 42 + i * ALT + ALT / 2;
      const dy = Math.abs(y - centroY);
      if (dy > ALT / 2 + 2) continue;
      for (const lado of ["I", "T"] as const) {
        const bx = X(lado === "I" ? t.inicio : t.inicio + t.duracao);
        const dx = Math.abs(x - bx);
        if (dx > 16) continue;
        const distancia = dx * dx + dy * dy;
        if (!melhor || distancia < melhor.distancia) {
          melhor = { alvo: { destinoId: t.id, destinoLado: lado }, distancia };
        }
      }
    }
    return melhor ? melhor.alvo : null;
  }

  function instalarOuvintes() {
    const aoMover = (ev: PointerEvent) => {
      const atual = interacaoRef.current;
      if (atual.modo === "conectar") {
        const p = pontoLocal(ev);
        const alvo = atual.origemId ? alvoSobPonteiro(ev.clientX, ev.clientY, atual.origemId) : null;
        despachar({ tipo: "mover", x: p.x, y: p.y, alvo });
      } else if (atual.modo) {
        despachar({ tipo: "mover", x: ev.clientX });
      }
    };
    const aoSoltar = (ev: PointerEvent) => {
      const atual = interacaoRef.current;
      encerrarOuvintes();
      if (atual.modo === "conectar") {
        const p = pontoLocal(ev);
        const alvo = atual.origemId ? alvoSobPonteiro(ev.clientX, ev.clientY, atual.origemId) : null;
        despachar({ tipo: "soltar", x: p.x, y: p.y, alvo });
      } else {
        despachar({ tipo: "soltar", x: ev.clientX });
      }
    };
    const aoCancelar = () => cancelarInteracao("pointercancel");
    const aoTecla = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      cancelarInteracao("esc");
    };
    const aoPerderFoco = () => cancelarInteracao("blur");
    window.addEventListener("pointermove", aoMover);
    window.addEventListener("pointerup", aoSoltar);
    window.addEventListener("pointercancel", aoCancelar);
    window.addEventListener("keydown", aoTecla);
    window.addEventListener("blur", aoPerderFoco);
    limparOuvintesRef.current = () => {
      window.removeEventListener("pointermove", aoMover);
      window.removeEventListener("pointerup", aoSoltar);
      window.removeEventListener("pointercancel", aoCancelar);
      window.removeEventListener("keydown", aoTecla);
      window.removeEventListener("blur", aoPerderFoco);
    };
  }

  function iniciarArrasto(e: React.PointerEvent, t: TarefaGantt, modo: "mover" | "redimensionar", borda: LadoGantt = "T") {
    if (!onAlterar || t.resumo || t.marco) return;
    e.stopPropagation();
    e.preventDefault();
    encerrarOuvintes();
    despachar(
      modo === "mover"
        ? { tipo: "iniciar", modo, id: t.id, inicio: t.inicio, duracao: t.duracao, x: e.clientX, pxDia }
        : { tipo: "iniciar", modo, id: t.id, borda, inicio: t.inicio, duracao: t.duracao, x: e.clientX, pxDia },
    );
    instalarOuvintes();
  }

  function iniciarConexao(e: React.PointerEvent, t: TarefaGantt, lado: LadoGantt) {
    if (!onConectar || t.resumo || t.marco) return;
    e.stopPropagation();
    e.preventDefault();
    encerrarOuvintes();
    const p = pontoLocal(e);
    despachar({ tipo: "iniciar", modo: "conectar", origemId: t.id, origemLado: lado, x: p.x, y: p.y });
    instalarOuvintes();
  }

  const zoom = (f: number) => setPxDia((p) => Math.max(1.2, Math.min(60, p * f)));
  // Ctrl+roda = zoom no TEMPO (não no navegador); roda sozinha continua rolando a lista.
  useRoda(rolagem, (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2);
  });
  const irHoje = () => rolagem.current?.scrollTo({ left: Math.max(0, X(hoje ?? 0) - 120), behavior: "smooth" });

  let previaConexao: { x1: number; y1: number; x2: number; y2: number; seta: string } | null = null;
  if (interacao.modo === "conectar" && interacao.origemId != null && interacao.origemLado != null) {
    const iOrig = linha.get(interacao.origemId);
    if (iOrig != null) {
      const origem = visiveis[iOrig];
      const x1 = X(interacao.origemLado === "I" ? origem.inicio : origem.inicio + origem.duracao);
      const y1 = 42 + iOrig * ALT + ALT / 2;
      let x2: number | null = null;
      let y2: number | null = null;
      if (interacao.destinoId != null && interacao.destinoLado != null) {
        const iDest = linha.get(interacao.destinoId);
        if (iDest != null) {
          const destino = visiveis[iDest];
          x2 = X(interacao.destinoLado === "I" ? destino.inicio : destino.inicio + destino.duracao);
          y2 = 42 + iDest * ALT + ALT / 2;
        }
      }
      if (x2 == null || y2 == null) {
        x2 = interacao.ponteiro?.x ?? null;
        y2 = interacao.ponteiro?.y ?? null;
      }
      if (x2 != null && y2 != null) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const comp = Math.hypot(dx, dy);
        const ux = comp > 0 ? dx / comp : 1;
        const uy = comp > 0 ? dy / comp : 0;
        const bx = x2 - ux * 7;
        const by = y2 - uy * 7;
        const px = -uy;
        const py = ux;
        previaConexao = {
          x1,
          y1,
          x2,
          y2,
          seta: `${x2},${y2} ${bx + px * 3.5},${by + py * 3.5} ${bx - px * 3.5},${by - py * 3.5}`,
        };
      }
    }
  }

  return (
    <div className="flex flex-col border border-linha bg-painel text-[12px]">
      <div className="flex items-center gap-1 border-b border-linha px-2 py-1">
        <button type="button" title="Afastar (Ctrl+roda)" onClick={() => zoom(1 / 1.4)} className="flex h-6 w-6 items-center justify-center border border-linha-forte hover:bg-acento-suave">
          −
        </button>
        <button type="button" title="Aproximar (Ctrl+roda)" onClick={() => zoom(1.4)} className="flex h-6 w-6 items-center justify-center border border-linha-forte hover:bg-acento-suave">
          +
        </button>
        <span className="ml-1 font-mono text-[11px] text-texto-3">escala: {nivel === "dia" ? "dias" : nivel === "semana" ? "semanas" : "meses"}</span>
        {hoje != null && (
          <button type="button" onClick={irHoje} className="ml-2 h-6 border border-linha-forte px-2 hover:bg-acento-suave">
            Hoje
          </button>
        )}
        <span className="ml-auto flex items-center gap-3 text-[11px] text-texto-2">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-4 bg-acento" /> normal
          </span>
          {mostrarCritico && (
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-4 bg-erro" /> crítica
            </span>
          )}
          {mostrarLinhaBase && (
            <span className="flex items-center gap-1">
              <span className="inline-block h-1.5 w-4 border border-texto-3" /> linha de base
            </span>
          )}
        </span>
      </div>
      <div
        ref={rolagem}
        data-craft-rolagem="gantt"
        className="relative overflow-auto"
        style={{ height: altura }}
      >
        <div className="flex" style={{ width: 320 + largura }}>
          {/* coluna fixa */}
          <div className="sticky left-0 z-20 w-[320px] shrink-0 border-r border-linha-forte bg-painel">
            <div className="sticky top-0 z-10 grid h-[42px] grid-cols-[1fr_52px_70px] items-end border-b border-linha-forte bg-painel-2 px-2 pb-1 font-semibold text-texto-2">
              <span>Tarefa</span>
              <span className="text-right">Dur.</span>
              <span className="text-right">Início</span>
            </div>
            {visiveis.map((t) => {
              const g = geo(t);
              return (
                <div
                  key={t.id}
                  onClick={() => onSelecionar?.(t.id)}
                  className={`grid cursor-default grid-cols-[1fr_52px_70px] items-center border-b border-linha px-2 ${selecionada === t.id ? "bg-acento-suave" : "hover:bg-painel-2"} ${t.resumo ? "font-semibold" : ""}`}
                  style={{ height: ALT }}
                >
                  <span className="flex min-w-0 items-center gap-1" style={{ paddingLeft: (t.nivel ?? 0) * 14 }}>
                    {t.resumo ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRecolhidos((r) => {
                            const n = new Set(r);
                            if (n.has(t.id)) n.delete(t.id);
                            else n.add(t.id);
                            return n;
                          });
                        }}
                        className="text-texto-3"
                      >
                        <Icone nome="seta" tamanho={11} className={recolhidos.has(t.id) ? "" : "rotate-90"} />
                      </button>
                    ) : (
                      <span className="w-[11px]" />
                    )}
                    <span className={`truncate ${criticas.has(t.id) ? "text-erro" : ""}`}>{t.nome}</span>
                  </span>
                  <span className="text-right font-mono text-[11px]">{t.marco ? "marco" : `${g.dur}d`}</span>
                  <span className="text-right font-mono text-[11px] text-texto-2">{dataDoDia(inicio, g.ini).slice(0, 5)}</span>
                </div>
              );
            })}
          </div>

          {/* área do gráfico */}
          <div className="relative shrink-0" style={{ width: largura }}>
            <svg ref={svgRef} width={largura} height={42 + visiveis.length * ALT} className="block">
              {/* régua */}
              <rect x={0} y={0} width={largura} height={42} fill="var(--cr-painel-2)" />
              {meses.map((m) => (
                <text key={`m${m.dia}`} x={X(m.dia) + 4} y={15} className="fill-texto text-[11px] font-semibold">
                  {m.rotulo}
                </text>
              ))}
              {ticks.map((t) => (
                <g key={t.dia}>
                  <line x1={X(t.dia)} x2={X(t.dia)} y1={nivel === "mes" ? 0 : 22} y2={42 + visiveis.length * ALT} stroke={t.forte ? "var(--cr-linha-forte)" : "var(--cr-linha)"} />
                  {nivel !== "mes" && (
                    <text x={X(t.dia) + 3} y={36} className="fill-texto-3 font-mono text-[10px]">
                      {t.rotulo}
                    </text>
                  )}
                </g>
              ))}
              <line x1={0} x2={largura} y1={42} y2={42} stroke="var(--cr-linha-forte)" />
              {visiveis.map((t, i) => (
                <rect key={`f${t.id}`} x={0} y={42 + i * ALT} width={largura} height={ALT} fill={selecionada === t.id ? "var(--cr-acento-suave)" : "transparent"} opacity={0.6} />
              ))}

              {/* dependências */}
              {visiveis.flatMap((t) =>
                (t.predecessoras ?? [])
                  .filter((p) => linha.has(p))
                  .map((p) => {
                    const pt = visiveis[linha.get(p)!];
                    const gp = geo(pt);
                    const g = geo(t);
                    const x1 = X(gp.ini + gp.dur);
                    const y1 = 42 + linha.get(p)! * ALT + ALT / 2;
                    const x2 = X(g.ini);
                    const y2 = 42 + linha.get(t.id)! * ALT + ALT / 2;
                    const crit = criticas.has(p) && criticas.has(t.id);
                    const xm = Math.max(x1 + 8, Math.min(x2 - 8, x1 + 8));
                    const d = x2 - 8 >= x1 + 8 ? `M${x1} ${y1}H${xm}V${y2}H${x2 - 2}` : `M${x1} ${y1}H${x1 + 8}V${y1 + ALT / 2}H${x2 - 10}V${y2}H${x2 - 2}`;
                    return (
                      <g
                        key={`${p}>${t.id}`}
                        data-craft-gantt-dependencia={`${p}>${t.id}`}
                        className={onDesconectar ? "cursor-pointer" : undefined}
                        onClick={onDesconectar ? () => onDesconectar(p, t.id) : undefined}
                      >
                        {onDesconectar && <title>{`Clique para desconectar ${p} → ${t.id}`}</title>}
                        {onDesconectar && <path d={d} fill="none" stroke="transparent" strokeWidth={8} pointerEvents="stroke" />}
                        <path
                          d={d}
                          fill="none"
                          stroke={crit ? "var(--cr-erro)" : "var(--cr-texto-3)"}
                          strokeWidth={1.2}
                          pointerEvents={onDesconectar ? "none" : undefined}
                        />
                        <path
                          d={`M${x2 - 6} ${y2 - 3.5}L${x2} ${y2}L${x2 - 6} ${y2 + 3.5}Z`}
                          fill={crit ? "var(--cr-erro)" : "var(--cr-texto-3)"}
                          pointerEvents={onDesconectar ? "none" : undefined}
                        />
                      </g>
                    );
                  }),
              )}

              {/* barras */}
              {visiveis.map((t, i) => {
                const g = geo(t);
                const y = 42 + i * ALT;
                const crit = criticas.has(t.id);
                const cor = crit ? "var(--cr-erro)" : "var(--cr-acento)";
                const ativo = interacao.id === t.id && (interacao.modo === "mover" || interacao.modo === "redimensionar");
                if (t.marco) {
                  const cx = X(g.ini);
                  return (
                    <g key={t.id} onClick={() => onSelecionar?.(t.id)}>
                      <path d={`M${cx} ${y + 6}L${cx + 7} ${y + 13}L${cx} ${y + 20}L${cx - 7} ${y + 13}Z`} fill={crit ? "var(--cr-erro)" : "var(--cr-texto)"} />
                      <text x={cx + 11} y={y + 17} className="fill-texto-2 font-mono text-[10px]">
                        {dataDoDia(inicio, g.ini).slice(0, 5)}
                      </text>
                    </g>
                  );
                }
                if (t.resumo) {
                  const x0 = X(g.ini);
                  const x1 = X(g.ini + g.dur);
                  return <path key={t.id} d={`M${x0} ${y + 18}V${y + 8}H${x1}V${y + 18}L${x1 - 5} ${y + 13}H${x0 + 5}Z`} fill="var(--cr-texto-2)" />;
                }
                return (
                  <g key={t.id} className={onAlterar ? "cursor-grab" : "cursor-pointer"}>
                    {mostrarLinhaBase && t.linhaBase && (
                      <rect x={X(t.linhaBase.inicio)} y={y + 19} width={t.linhaBase.duracao * pxDia} height={4} fill="none" stroke="var(--cr-texto-3)" />
                    )}
                    <rect
                      data-craft-gantt-barra={t.id}
                      x={X(g.ini)}
                      y={y + 6}
                      width={Math.max(g.dur * pxDia, 2)}
                      height={12}
                      rx={2}
                      fill={cor}
                      opacity={selecionada === t.id ? 1 : 0.85}
                      stroke={selecionada === t.id ? "var(--cr-texto)" : "none"}
                      onPointerDown={(e) => iniciarArrasto(e, t, "mover")}
                      onClick={() => onSelecionar?.(t.id)}
                    >
                      <title>{`${t.nome}\n${dataDoDia(inicio, g.ini)} → ${dataDoDia(inicio, g.ini + g.dur)} (${g.dur} d)${t.progresso != null ? ` · ${Math.round(t.progresso * 100)}%` : ""}`}</title>
                    </rect>
                    {t.progresso != null && <rect x={X(g.ini)} y={y + 10} width={g.dur * pxDia * t.progresso} height={4} fill="var(--cr-painel)" opacity={0.75} pointerEvents="none" />}
                    {onAlterar && (
                      <>
                        <rect
                          data-craft-gantt-redimensionar={`${t.id}:I`}
                          x={X(g.ini) - 4}
                          y={y + 5}
                          width={8}
                          height={14}
                          fill="transparent"
                          className="cursor-ew-resize"
                          onPointerDown={(e) => iniciarArrasto(e, t, "redimensionar", "I")}
                        />
                        <rect
                          data-craft-gantt-redimensionar={`${t.id}:T`}
                          x={X(g.ini + g.dur) - 4}
                          y={y + 5}
                          width={8}
                          height={14}
                          fill="transparent"
                          className="cursor-ew-resize"
                          onPointerDown={(e) => iniciarArrasto(e, t, "redimensionar", "T")}
                        />
                      </>
                    )}
                    {onConectar &&
                      (["I", "T"] as const).map((lado) => {
                        const bordaX = X(lado === "I" ? g.ini : g.ini + g.dur);
                        const cx = bordaX + (lado === "I" ? -7 : 7);
                        const cy = y + ALT / 2;
                        const alvoAtivo = interacao.modo === "conectar" && interacao.destinoId === t.id && interacao.destinoLado === lado;
                        const origemAtiva = interacao.modo === "conectar" && interacao.origemId === t.id && interacao.origemLado === lado;
                        return (
                          <g
                            key={`alca-${lado}`}
                            data-craft-gantt-alca={`${t.id}:${lado}`}
                            className={`cursor-crosshair transition-opacity ${alvoAtivo || origemAtiva ? "opacity-100" : "opacity-50 hover:opacity-100"}`}
                            onPointerDown={(e) => iniciarConexao(e, t, lado)}
                          >
                            <title>{lado === "I" ? "Arraste para ligar à borda de início" : "Arraste para ligar à borda de término"}</title>
                            <circle cx={cx} cy={cy} r={8} fill="transparent" pointerEvents="all" />
                            <circle
                              cx={cx}
                              cy={cy}
                              r={3}
                              fill={alvoAtivo ? "var(--cr-acento)" : "var(--cr-painel)"}
                              stroke="var(--cr-acento)"
                              strokeWidth={alvoAtivo ? 1.8 : 1}
                            />
                          </g>
                        );
                      })}
                    {ativo && (
                      <text x={X(g.ini + g.dur) + 6} y={y + 16} className="fill-texto font-mono text-[10px]">
                        {dataDoDia(inicio, g.ini).slice(0, 5)} · {g.dur}d
                      </text>
                    )}
                  </g>
                );
              })}
              {previaConexao && (
                <g data-craft-gantt-preview="conectar" pointerEvents="none">
                  <line
                    x1={previaConexao.x1}
                    y1={previaConexao.y1}
                    x2={previaConexao.x2}
                    y2={previaConexao.y2}
                    stroke="var(--cr-acento)"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                  />
                  <polygon points={previaConexao.seta} fill="var(--cr-acento)" />
                </g>
              )}
              {hoje != null && (
                <g pointerEvents="none">
                  <line x1={X(hoje)} x2={X(hoje)} y1={22} y2={42 + visiveis.length * ALT} stroke="var(--cr-alerta)" strokeWidth={1.5} strokeDasharray="4 3" />
                  <text x={X(hoje) + 3} y={30} className="text-[10px] font-semibold" fill="var(--cr-alerta)">
                    hoje
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>
      <div className="border-t border-linha px-2 py-0.5 text-[10px] text-texto-3">
        Arraste a barra para mover · arraste as bordas para redimensionar · arraste as alças para ligar dependências · Ctrl+roda = zoom · clique ▸ para recolher resumos
      </div>
    </div>
  );
}

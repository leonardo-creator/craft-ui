/**
 * Motor de Dynamic Input (entrada direta por teclado durante modelagem 3D).
 * Suporta:
 * - Comprimento direto em pt-BR ou en-US: "6,5", "4", "12.25"
 * - Coordenadas relativas: "@3,0,4", "@3;0;4", "@3,5;0;4,2", "@5<45"
 * - Coordenadas absolutas: "0;6;3", "0,6,3", "4 0 3"
 * - Campos individuais via Tab: comprimento (L), dx, dy, dz
 */

import type { Eixo3D, ModoEntradaDinamica, PlanoCad, Ponto3D } from "./types";

export interface OpcoesEntradaDinamica {
  origem?: Ponto3D | null;
  direcao?: Ponto3D | null;
  eixoTravado?: Eixo3D | null;
  plano?: PlanoCad;
  cotaPlano?: number;
  modoCampo?: ModoEntradaDinamica;
}

export type ResultadoEntradaDinamica =
  | { ok: true; ponto: Ponto3D; modo: "comprimento" | "relativo" | "absoluto" | "polar" | "delta" }
  | { ok: false; erro: string };

const arred = (v: number) => Number(v.toFixed(6));

function parseNum(s: string): number | null {
  const limpo = s.trim().replace(",", ".");
  if (!limpo) return null;
  const v = Number(limpo);
  return Number.isFinite(v) ? v : null;
}

function dividirComponentes(corpo: string, permitirEscalarPtBr: boolean): string[] {
  if (corpo.includes(";") || /\s/.test(corpo)) {
    return corpo.split(/[;\s]+/).filter((p) => p.length > 0);
  }
  const virgulas = (corpo.match(/,/g) ?? []).length;
  if (virgulas === 1 && permitirEscalarPtBr && !corpo.includes(".")) {
    return [corpo];
  }
  return corpo.split(",").filter((p) => p.length > 0);
}

function vetorUnitarioPadrao(
  direcao: Ponto3D | null | undefined,
  eixoTravado: Eixo3D | null | undefined,
  plano: PlanoCad,
): Ponto3D {
  if (eixoTravado) {
    const dir = direcao ?? { x: 1, y: 1, z: 1 };
    const sinal =
      eixoTravado === "x"
        ? dir.x < -1e-9 ? -1 : 1
        : eixoTravado === "y"
          ? dir.y < -1e-9 ? -1 : 1
          : dir.z < -1e-9 ? -1 : 1;
    return {
      x: eixoTravado === "x" ? sinal : 0,
      y: eixoTravado === "y" ? sinal : 0,
      z: eixoTravado === "z" ? sinal : 0,
    };
  }
  if (direcao) {
    const n = Math.hypot(direcao.x, direcao.y, direcao.z);
    if (n > 1e-9) {
      return { x: direcao.x / n, y: direcao.y / n, z: direcao.z / n };
    }
  }
  if (plano === "xz" || plano === "yz") return { x: 0, y: 0, z: 1 };
  return { x: 1, y: 0, z: 0 };
}

export function analisarEntradaDinamica(
  textoBruto: string,
  opcoes: OpcoesEntradaDinamica = {},
): ResultadoEntradaDinamica {
  const texto = textoBruto.trim();
  if (!texto) return { ok: false, erro: "Digite comprimento (ex.: 6,5), @dx;dy;dz ou x;y;z" };

  const origem = opcoes.origem ?? null;
  const plano = opcoes.plano ?? "xy";
  const cota = opcoes.cotaPlano ?? origem?.z ?? 0;
  const modoCampo = opcoes.modoCampo ?? "comprimento";

  const relativo = texto.startsWith("@");
  const corpo = relativo ? texto.slice(1).trim() : texto;
  if (!corpo) return { ok: false, erro: "Informe os deltas após @" };

  // Polar: @d<ang ou d<ang
  if (corpo.includes("<")) {
    const [ds, as] = corpo.split("<");
    const d = parseNum(ds ?? "");
    const angDeg = parseNum(as ?? "");
    if (d === null || angDeg === null) {
      return { ok: false, erro: "Formato polar inválido (use @5<45)" };
    }
    const base = origem ?? { x: 0, y: 0, z: cota };
    const rad = (angDeg * Math.PI) / 180;
    const u = d * Math.cos(rad);
    const v = d * Math.sin(rad);
    if (plano === "xz") {
      return { ok: true, modo: "polar", ponto: { x: arred(base.x + u), y: arred(base.y), z: arred(base.z + v) } };
    }
    if (plano === "yz") {
      return { ok: true, modo: "polar", ponto: { x: arred(base.x), y: arred(base.y + u), z: arred(base.z + v) } };
    }
    return { ok: true, modo: "polar", ponto: { x: arred(base.x + u), y: arred(base.y + v), z: arred(base.z) } };
  }

  // Modo de campo individual via Tab (dx / dy / dz) sem "@" e sem separador múltiplo
  if (!relativo && modoCampo !== "comprimento" && !/[;\s]/.test(corpo) && (corpo.match(/,/g) ?? []).length <= 1) {
    const val = parseNum(corpo);
    if (val === null) return { ok: false, erro: `Valor inválido: "${texto}"` };
    const base = origem ?? { x: 0, y: 0, z: cota };
    const alvo: Ponto3D = {
      x: arred(base.x + (modoCampo === "dx" ? val : 0)),
      y: arred(base.y + (modoCampo === "dy" ? val : 0)),
      z: arred(base.z + (modoCampo === "dz" ? val : 0)),
    };
    return { ok: true, modo: "delta", ponto: alvo };
  }

  const partes = dividirComponentes(corpo, !relativo && origem !== null);
  const nums = partes.map(parseNum);
  if (nums.some((n) => n === null)) {
    return { ok: false, erro: `Número inválido em "${texto}"` };
  }
  const vals = nums as number[];

  // 1 valor escalar -> comprimento na direção atual / eixo travado
  if (vals.length === 1 && !relativo) {
    if (!origem) {
      return { ok: false, erro: "Sem nó de origem: informe x;y;z" };
    }
    const comp = vals[0];
    if (Math.abs(comp) < 1e-9) {
      return { ok: false, erro: "Comprimento deve ser diferente de zero" };
    }
    const u = vetorUnitarioPadrao(opcoes.direcao, opcoes.eixoTravado, plano);
    return {
      ok: true,
      modo: "comprimento",
      ponto: {
        x: arred(origem.x + u.x * comp),
        y: arred(origem.y + u.y * comp),
        z: arred(origem.z + u.z * comp),
      },
    };
  }

  // 2 valores -> plano ativo (XY, XZ ou YZ)
  if (vals.length === 2) {
    const [a, b] = vals;
    const base = origem ?? { x: 0, y: 0, z: cota };
    if (relativo) {
      if (plano === "xz") {
        return { ok: true, modo: "relativo", ponto: { x: arred(base.x + a), y: arred(base.y), z: arred(base.z + b) } };
      }
      if (plano === "yz") {
        return { ok: true, modo: "relativo", ponto: { x: arred(base.x), y: arred(base.y + a), z: arred(base.z + b) } };
      }
      return { ok: true, modo: "relativo", ponto: { x: arred(base.x + a), y: arred(base.y + b), z: arred(base.z) } };
    }
    if (plano === "xz") {
      return { ok: true, modo: "absoluto", ponto: { x: arred(a), y: arred(cota), z: arred(b) } };
    }
    if (plano === "yz") {
      return { ok: true, modo: "absoluto", ponto: { x: arred(cota), y: arred(a), z: arred(b) } };
    }
    return { ok: true, modo: "absoluto", ponto: { x: arred(a), y: arred(b), z: arred(cota) } };
  }

  // 3 valores -> X, Y, Z globais (relativo ou absoluto)
  if (vals.length === 3) {
    const [x, y, z] = vals;
    if (relativo) {
      const base = origem ?? { x: 0, y: 0, z: cota };
      return {
        ok: true,
        modo: "relativo",
        ponto: { x: arred(base.x + x), y: arred(base.y + y), z: arred(base.z + z) },
      };
    }
    return {
      ok: true,
      modo: "absoluto",
      ponto: { x: arred(x), y: arred(y), z: arred(z) },
    };
  }

  return { ok: false, erro: "Use comprimento (6,5), @dx;dy;dz ou x;y;z" };
}

export function proximoModoEntrada(atual: ModoEntradaDinamica): ModoEntradaDinamica {
  if (atual === "comprimento") return "dx";
  if (atual === "dx") return "dy";
  if (atual === "dy") return "dz";
  return "comprimento";
}

export function formatarPtBr(v: number, casas = 2): string {
  const limpo = Math.abs(v) < 1e-7 ? 0 : v;
  return limpo.toFixed(casas).replace(".", ",");
}

/** Verifica se a tecla inicia captura direta de Dynamic Input (dígito, @, -, vírgula ou ponto). */
export function teclaIniciaEntradaDinamica(e: {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  return /^[0-9@.\-,]$/.test(e.key);
}

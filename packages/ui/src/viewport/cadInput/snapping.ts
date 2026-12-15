/**
 * Motor estrutural de OSNAP + Inferência 3D de Eixos + Axis Tracking (@craft/ui).
 * Projetor-agnóstico: aceita qualquer função `projetar(p3d) -> p2d` (Three.js ou SVG).
 *
 * Prioridade determinística:
 *  1. Endpoint (nó existente)
 *  2. Midpoint (ponto médio de barra)
 *  3. Intersection (cruzamento de barras)
 *  4. Perpendicular (projeção perpendicular da origem sobre barra)
 *  5. On-Member (ponto sobre barra — permite auto-subdivisão)
 *  6. Eixo 3D travado (X/Y/Z ou Shift) ou Inferência 3D de Eixos (permite subir pilares em +Z na vista 3D!)
 *  7. Axis Tracking (alinhamento magnético com nós existentes)
 *  8. Grade (grade do modelo ou passo configurável) / Livre
 */

import type {
  BarraCadInput,
  ConfigOsnap,
  Eixo3D,
  GradeModeloCad,
  GuiaAlinhamento,
  NoCadInput,
  PlanoCad,
  Ponto2D,
  Ponto3D,
  ResultadoSnap3D,
} from "./types";
import { CONFIG_OSNAP_PADRAO } from "./types";

export interface OpcoesSnap3D {
  cursorTela: Ponto2D;
  projetar: (p: Ponto3D) => Ponto2D;
  desprojetarPlano: (px: number, py: number) => Ponto3D;
  nos: NoCadInput[];
  barras: BarraCadInput[];
  origem?: Ponto3D | null;
  eixoTravado?: Eixo3D | null;
  planoAtivo?: PlanoCad;
  cotaPlano?: number;
  gradeModelo?: GradeModeloCad | null;
  vista3D?: boolean;
  config?: Partial<ConfigOsnap>;
  /** Limiar em pixels para OSNAP (padrão 13px). */
  raioPx?: number;
  /** Limiar em pixels para inferência automática de eixo X/Y/Z a partir da origem (padrão 14px). */
  raioInferenciaPx?: number;
}

const arred = (v: number) => Number(v.toFixed(6));

function dist2D(a: Ponto2D, b: Ponto2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pontoNaLinha2D(
  p: Ponto2D,
  a: Ponto2D,
  b: Ponto2D,
): { t: number; proj: Ponto2D; dist: number } {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len2 = vx * vx + vy * vy;
  if (len2 < 1e-9) return { t: 0, proj: a, dist: dist2D(p, a) };
  const t = ((p.x - a.x) * vx + (p.y - a.y) * vy) / len2;
  const proj = { x: a.x + vx * t, y: a.y + vy * t };
  return { t, proj, dist: dist2D(p, proj) };
}

function intersecaoSeg2D(
  a1: Ponto2D,
  a2: Ponto2D,
  b1: Ponto2D,
  b2: Ponto2D,
): { ta: number; tb: number; p: Ponto2D } | null {
  const dax = a2.x - a1.x;
  const day = a2.y - a1.y;
  const dbx = b2.x - b1.x;
  const dby = b2.y - b1.y;
  const denom = dax * dby - day * dbx;
  if (Math.abs(denom) < 1e-6) return null;
  const dx = b1.x - a1.x;
  const dy = b1.y - a1.y;
  const ta = (dx * dby - dy * dbx) / denom;
  const tb = (dx * day - dy * dax) / denom;
  if (ta <= 0.02 || ta >= 0.98 || tb <= 0.02 || tb >= 0.98) return null;
  return { ta, tb, p: { x: a1.x + dax * ta, y: a1.y + day * ta } };
}

function snapGradeValor(v: number, passo: number | null, eixos?: number[] | null): number {
  if (eixos && eixos.length > 0) {
    let melhor = eixos[0];
    let dm = Math.abs(melhor - v);
    for (const e of eixos) {
      const d = Math.abs(e - v);
      if (d < dm) {
        dm = d;
        melhor = e;
      }
    }
    return melhor;
  }
  if (passo && passo > 0) return arred(Math.round(v / passo) * passo);
  return arred(v);
}

function projetarCursorNoEixo3D(
  origem: Ponto3D,
  eixo: Eixo3D,
  cursorTela: Ponto2D,
  projetar: (p: Ponto3D) => Ponto2D,
): { t: number; ponto: Ponto3D; tela: Ponto2D; distPx: number } | null {
  const unit: Ponto3D = {
    x: origem.x + (eixo === "x" ? 1 : 0),
    y: origem.y + (eixo === "y" ? 1 : 0),
    z: origem.z + (eixo === "z" ? 1 : 0),
  };
  const p0 = projetar(origem);
  const p1 = projetar(unit);
  const vx = p1.x - p0.x;
  const vy = p1.y - p0.y;
  const lenPx = Math.hypot(vx, vy);
  if (lenPx < 1.5) return null;
  const t = ((cursorTela.x - p0.x) * vx + (cursorTela.y - p0.y) * vy) / (lenPx * lenPx);
  const ponto: Ponto3D = {
    x: arred(origem.x + (eixo === "x" ? t : 0)),
    y: arred(origem.y + (eixo === "y" ? t : 0)),
    z: arred(origem.z + (eixo === "z" ? t : 0)),
  };
  const tela = projetar(ponto);
  return { t, ponto, tela, distPx: dist2D(cursorTela, tela) };
}

export function resolverSnap3D(opcoes: OpcoesSnap3D): ResultadoSnap3D {
  const cfg: ConfigOsnap = { ...CONFIG_OSNAP_PADRAO, ...opcoes.config };
  const {
    cursorTela,
    projetar,
    desprojetarPlano,
    nos,
    barras,
    origem = null,
    eixoTravado = null,
    planoAtivo = "xy",
    cotaPlano = 0,
    gradeModelo = null,
    vista3D = true,
    raioPx = 13,
    raioInferenciaPx = 14,
  } = opcoes;

  const mapaNos = new Map<number, NoCadInput>();
  for (const n of nos) mapaNos.set(n.id, n);

  // ---------------- 0. EIXO TRAVADO EXPLICITAMENTE (X / Y / Z / Shift) ----------------
  if (eixoTravado && origem) {
    const projEixo = projetarCursorNoEixo3D(origem, eixoTravado, cursorTela, projetar);
    if (projEixo) {
      let val = projEixo.ponto[eixoTravado];
      const guias: GuiaAlinhamento[] = [];
      const rotulo = `EIXO ${eixoTravado.toUpperCase()}`;

      if (cfg.axisTrack) {
        let melhorNo: { n: NoCadInput; dPx: number } | null = null;
        for (const n of nos) {
          if (Math.hypot(n.x - origem.x, n.y - origem.y, n.z - origem.z) < 1e-6) continue;
          const cand: Ponto3D = { ...origem, [eixoTravado]: n[eixoTravado] };
          const pCand = projetar(cand);
          const d = dist2D(cursorTela, pCand);
          if (d <= raioPx && (!melhorNo || d < melhorNo.dPx)) melhorNo = { n, dPx: d };
        }
        if (melhorNo) {
          val = melhorNo.n[eixoTravado];
          const pontoAlinhado: Ponto3D = { ...origem, [eixoTravado]: arred(val) };
          guias.push({ eixo: eixoTravado, de: origem, ate: pontoAlinhado, travado: true });
          guias.push({
            eixo: eixoTravado === "z" ? "x" : "z",
            de: pontoAlinhado,
            ate: { x: melhorNo.n.x, y: melhorNo.n.y, z: melhorNo.n.z },
            noId: melhorNo.n.id,
          });
          return {
            ponto: pontoAlinhado,
            tela: projetar(pontoAlinhado),
            tipo: "axis-track",
            rotulo: `EIXO ${eixoTravado.toUpperCase()} · #${melhorNo.n.id}`,
            distPx: melhorNo.dPx,
            eixoInferido: eixoTravado,
            guiasAlinhamento: guias,
          };
        }
      }

      if (cfg.grid) {
        const eixosGrade =
          eixoTravado === "x"
            ? gradeModelo?.eixosX
            : eixoTravado === "y"
              ? gradeModelo?.eixosY
              : gradeModelo?.niveisZ;
        val = snapGradeValor(val, cfg.passoGrade, eixosGrade);
      }

      const pontoFinal: Ponto3D = { ...origem, [eixoTravado]: arred(val) };
      guias.push({ eixo: eixoTravado, de: origem, ate: pontoFinal, travado: true });
      return {
        ponto: pontoFinal,
        tela: projetar(pontoFinal),
        tipo: "axis-track",
        rotulo,
        distPx: projEixo.distPx,
        eixoInferido: eixoTravado,
        guiasAlinhamento: guias,
      };
    }
  }

  // ---------------- 1. ENDPOINT (nó existente) ----------------
  if (cfg.endpoint) {
    let melhor: { n: NoCadInput; p: Ponto2D; d: number } | null = null;
    for (const n of nos) {
      const p = projetar(n);
      const d = dist2D(p, cursorTela);
      if (d <= raioPx && (!melhor || d < melhor.d)) melhor = { n, p, d };
    }
    if (melhor) {
      const eixoInf = origem ? detectarEixoColinear(origem, melhor.n) : null;
      return {
        ponto: { x: melhor.n.x, y: melhor.n.y, z: melhor.n.z },
        tela: melhor.p,
        tipo: "endpoint",
        rotulo: `#${melhor.n.id}`,
        distPx: melhor.d,
        noId: melhor.n.id,
        eixoInferido: eixoInf,
        guiasAlinhamento: eixoInf && origem ? [{ eixo: eixoInf, de: origem, ate: melhor.n }] : [],
      };
    }
  }

  // ---------------- 2. MIDPOINT (ponto médio de barra) ----------------
  if (cfg.midpoint) {
    let melhor: { b: BarraCadInput; c: Ponto3D; p: Ponto2D; d: number } | null = null;
    for (const b of barras) {
      const ni = mapaNos.get(b.no_i);
      const nj = mapaNos.get(b.no_j);
      if (!ni || !nj) continue;
      const c: Ponto3D = {
        x: arred((ni.x + nj.x) / 2),
        y: arred((ni.y + nj.y) / 2),
        z: arred((ni.z + nj.z) / 2),
      };
      const p = projetar(c);
      const d = dist2D(p, cursorTela);
      if (d <= raioPx - 1 && (!melhor || d < melhor.d)) melhor = { b, c, p, d };
    }
    if (melhor) {
      const eixoInf = origem ? detectarEixoColinear(origem, melhor.c) : null;
      return {
        ponto: melhor.c,
        tela: melhor.p,
        tipo: "midpoint",
        rotulo: `MEIO B${melhor.b.id}`,
        distPx: melhor.d,
        barraId: melhor.b.id,
        barraT: 0.5,
        eixoInferido: eixoInf,
        guiasAlinhamento: eixoInf && origem ? [{ eixo: eixoInf, de: origem, ate: melhor.c }] : [],
      };
    }
  }

  // ---------------- 3. INTERSECTION (cruzamento de barras) ----------------
  if (cfg.intersection && barras.length >= 2 && barras.length <= 400) {
    let melhor: { c: Ponto3D; p: Ponto2D; d: number; barraId: number; t: number } | null = null;
    const projBarras = barras
      .map((b) => {
        const ni = mapaNos.get(b.no_i);
        const nj = mapaNos.get(b.no_j);
        if (!ni || !nj) return null;
        return { b, ni, nj, pi: projetar(ni), pj: projetar(nj) };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    for (let i = 0; i < projBarras.length; i += 1) {
      const A = projBarras[i];
      for (let j = i + 1; j < projBarras.length; j += 1) {
        const B = projBarras[j];
        if (
          A.b.no_i === B.b.no_i ||
          A.b.no_i === B.b.no_j ||
          A.b.no_j === B.b.no_i ||
          A.b.no_j === B.b.no_j
        ) {
          continue;
        }
        const hit = intersecaoSeg2D(A.pi, A.pj, B.pi, B.pj);
        if (!hit) continue;
        const d = dist2D(hit.p, cursorTela);
        if (d > raioPx - 1) continue;
        const pA: Ponto3D = {
          x: A.ni.x + (A.nj.x - A.ni.x) * hit.ta,
          y: A.ni.y + (A.nj.y - A.ni.y) * hit.ta,
          z: A.ni.z + (A.nj.z - A.ni.z) * hit.ta,
        };
        const pB: Ponto3D = {
          x: B.ni.x + (B.nj.x - B.ni.x) * hit.tb,
          y: B.ni.y + (B.nj.y - B.ni.y) * hit.tb,
          z: B.ni.z + (B.nj.z - B.ni.z) * hit.tb,
        };
        if (Math.hypot(pA.x - pB.x, pA.y - pB.y, pA.z - pB.z) > 0.25) continue;
        const c: Ponto3D = {
          x: arred((pA.x + pB.x) / 2),
          y: arred((pA.y + pB.y) / 2),
          z: arred((pA.z + pB.z) / 2),
        };
        if (!melhor || d < melhor.d) {
          melhor = { c, p: projetar(c), d, barraId: A.b.id, t: hit.ta };
        }
      }
    }
    if (melhor) {
      return {
        ponto: melhor.c,
        tela: melhor.p,
        tipo: "intersection",
        rotulo: "INTERSEÇÃO",
        distPx: melhor.d,
        barraId: melhor.barraId,
        barraT: melhor.t,
        eixoInferido: origem ? detectarEixoColinear(origem, melhor.c) : null,
        guiasAlinhamento: [],
      };
    }
  }

  // ---------------- 4. PERPENDICULAR (projeção ortogonal de origem sobre barra) ----------------
  if (cfg.perpendicular && origem) {
    let melhor: { b: BarraCadInput; c: Ponto3D; p: Ponto2D; d: number; t: number } | null = null;
    for (const b of barras) {
      const ni = mapaNos.get(b.no_i);
      const nj = mapaNos.get(b.no_j);
      if (!ni || !nj) continue;
      const vx = nj.x - ni.x;
      const vy = nj.y - ni.y;
      const vz = nj.z - ni.z;
      const len2 = vx * vx + vy * vy + vz * vz;
      if (len2 < 1e-9) continue;
      const t = ((origem.x - ni.x) * vx + (origem.y - ni.y) * vy + (origem.z - ni.z) * vz) / len2;
      if (t <= 0.02 || t >= 0.98) continue;
      const c: Ponto3D = {
        x: arred(ni.x + vx * t),
        y: arred(ni.y + vy * t),
        z: arred(ni.z + vz * t),
      };
      if (Math.hypot(c.x - origem.x, c.y - origem.y, c.z - origem.z) < 1e-4) continue;
      const p = projetar(c);
      const d = dist2D(p, cursorTela);
      if (d <= raioPx && (!melhor || d < melhor.d)) melhor = { b, c, p, d, t };
    }
    if (melhor) {
      return {
        ponto: melhor.c,
        tela: melhor.p,
        tipo: "perpendicular",
        rotulo: `⊥ B${melhor.b.id}`,
        distPx: melhor.d,
        barraId: melhor.b.id,
        barraT: melhor.t,
        eixoInferido: detectarEixoColinear(origem, melhor.c),
        guiasAlinhamento: [],
      };
    }
  }

  // ---------------- 5. ON-MEMBER (ponto sobre barra — auto-subdivisão) ----------------
  if (cfg.onMember) {
    let melhor: { b: BarraCadInput; c: Ponto3D; p: Ponto2D; d: number; t: number } | null = null;
    for (const b of barras) {
      const ni = mapaNos.get(b.no_i);
      const nj = mapaNos.get(b.no_j);
      if (!ni || !nj) continue;
      const pi = projetar(ni);
      const pj = projetar(nj);
      const hit = pontoNaLinha2D(cursorTela, pi, pj);
      if (hit.t <= 0.04 || hit.t >= 0.96) continue;
      if (hit.dist <= Math.max(8, raioPx - 3) && (!melhor || hit.dist < melhor.d)) {
        const c: Ponto3D = {
          x: arred(ni.x + (nj.x - ni.x) * hit.t),
          y: arred(ni.y + (nj.y - ni.y) * hit.t),
          z: arred(ni.z + (nj.z - ni.z) * hit.t),
        };
        melhor = { b, c, p: projetar(c), d: hit.dist, t: hit.t };
      }
    }
    if (melhor) {
      return {
        ponto: melhor.c,
        tela: melhor.p,
        tipo: "on-member",
        rotulo: cfg.autoSubdividir ? `BARRA B${melhor.b.id} (DIV)` : `BARRA B${melhor.b.id}`,
        distPx: melhor.d,
        barraId: melhor.b.id,
        barraT: melhor.t,
        eixoInferido: origem ? detectarEixoColinear(origem, melhor.c) : null,
        guiasAlinhamento: [],
      };
    }
  }

  // ---------------- 6. INFERÊNCIA 3D DE EIXOS A PARTIR DA ORIGEM (X / Y / Z) ----------------
  if (origem) {
    const candidatos: { eixo: Eixo3D; res: NonNullable<ReturnType<typeof projetarCursorNoEixo3D>> }[] = [];
    const eixosDisponiveis: Eixo3D[] = vista3D
      ? ["z", "x", "y"]
      : planoAtivo === "xz"
        ? ["z", "x"]
        : planoAtivo === "yz"
          ? ["z", "y"]
          : ["x", "y"];

    for (const eixo of eixosDisponiveis) {
      const r = projetarCursorNoEixo3D(origem, eixo, cursorTela, projetar);
      if (r && r.distPx <= raioInferenciaPx && Math.abs(r.t) > 0.05) {
        candidatos.push({ eixo, res: r });
      }
    }
    if (candidatos.length > 0) {
      candidatos.sort((a, b) => a.res.distPx - b.res.distPx);
      const best = candidatos[0];
      let val = best.res.ponto[best.eixo];
      const guias: GuiaAlinhamento[] = [];
      const rotulo = `EIXO ${best.eixo.toUpperCase()}`;

      if (cfg.axisTrack) {
        let melhorNo: { n: NoCadInput; dPx: number } | null = null;
        for (const n of nos) {
          if (Math.hypot(n.x - origem.x, n.y - origem.y, n.z - origem.z) < 1e-6) continue;
          const cand: Ponto3D = { ...origem, [best.eixo]: n[best.eixo] };
          const d = dist2D(cursorTela, projetar(cand));
          if (d <= raioPx && (!melhorNo || d < melhorNo.dPx)) melhorNo = { n, dPx: d };
        }
        if (melhorNo) {
          val = melhorNo.n[best.eixo];
          const pt: Ponto3D = { ...origem, [best.eixo]: arred(val) };
          guias.push({ eixo: best.eixo, de: origem, ate: pt });
          guias.push({
            eixo: best.eixo === "z" ? "x" : "z",
            de: pt,
            ate: { x: melhorNo.n.x, y: melhorNo.n.y, z: melhorNo.n.z },
            noId: melhorNo.n.id,
          });
          return {
            ponto: pt,
            tela: projetar(pt),
            tipo: "axis-track",
            rotulo: `EIXO ${best.eixo.toUpperCase()} · #${melhorNo.n.id}`,
            distPx: melhorNo.dPx,
            eixoInferido: best.eixo,
            guiasAlinhamento: guias,
          };
        }
      }

      if (cfg.grid) {
        const eixosGrade =
          best.eixo === "x"
            ? gradeModelo?.eixosX
            : best.eixo === "y"
              ? gradeModelo?.eixosY
              : gradeModelo?.niveisZ;
        val = snapGradeValor(val, cfg.passoGrade, eixosGrade);
      }

      const pontoFinal: Ponto3D = { ...origem, [best.eixo]: arred(val) };
      guias.push({ eixo: best.eixo, de: origem, ate: pontoFinal });
      return {
        ponto: pontoFinal,
        tela: projetar(pontoFinal),
        tipo: "axis-track",
        rotulo,
        distPx: best.res.distPx,
        eixoInferido: best.eixo,
        guiasAlinhamento: guias,
      };
    }
  }

  // ---------------- 7. GRADE 3D DO MODELO (interseções em vista 3D) ----------------
  if (vista3D && cfg.grid && gradeModelo) {
    let melhor3d: { c: Ponto3D; p: Ponto2D; d: number } | null = null;
    for (const x of gradeModelo.eixosX) {
      for (const y of gradeModelo.eixosY) {
        for (const z of gradeModelo.niveisZ) {
          const p = projetar({ x, y, z });
          const d = dist2D(p, cursorTela);
          if (d <= raioPx + 2 && (!melhor3d || d < melhor3d.d)) {
            melhor3d = { c: { x, y, z }, p, d };
          }
        }
      }
    }
    if (melhor3d) {
      return {
        ponto: melhor3d.c,
        tela: melhor3d.p,
        tipo: "grid",
        rotulo: "GRADE 3D",
        distPx: melhor3d.d,
        eixoInferido: origem ? detectarEixoColinear(origem, melhor3d.c) : null,
        guiasAlinhamento: [],
      };
    }
  }

  // ---------------- 8. PLANO DE TRABALHO + AXIS TRACKING + GRADE ----------------
  const bruto = desprojetarPlano(cursorTela.x, cursorTela.y);
  const ponto: Ponto3D = {
    x: planoAtivo === "yz" ? cotaPlano : bruto.x,
    y: planoAtivo === "xz" ? cotaPlano : bruto.y,
    z: planoAtivo === "xy" ? cotaPlano : bruto.z,
  };
  const eixosLivres: Eixo3D[] =
    planoAtivo === "xz" ? ["x", "z"] : planoAtivo === "yz" ? ["y", "z"] : ["x", "y"];
  const guias: GuiaAlinhamento[] = [];
  const alinhado = new Set<Eixo3D>();

  if (cfg.axisTrack && nos.length > 0) {
    for (const eixo of eixosLivres) {
      let melhorNo: { n: NoCadInput; dPx: number } | null = null;
      for (const n of nos) {
        const cand: Ponto3D = { ...ponto, [eixo]: n[eixo] };
        const d = dist2D(cursorTela, projetar(cand));
        if (d <= 10 && (!melhorNo || d < melhorNo.dPx)) melhorNo = { n, dPx: d };
      }
      if (melhorNo) {
        ponto[eixo] = arred(melhorNo.n[eixo]);
        alinhado.add(eixo);
        guias.push({
          eixo,
          de: { x: melhorNo.n.x, y: melhorNo.n.y, z: melhorNo.n.z },
          ate: { ...ponto },
          noId: melhorNo.n.id,
        });
      }
    }
  }

  if (cfg.grid) {
    for (const eixo of eixosLivres) {
      if (alinhado.has(eixo)) continue;
      const eixosGrade =
        eixo === "x"
          ? gradeModelo?.eixosX
          : eixo === "y"
            ? gradeModelo?.eixosY
            : gradeModelo?.niveisZ;
      ponto[eixo] = snapGradeValor(ponto[eixo], cfg.passoGrade, eixosGrade);
    }
  } else {
    for (const eixo of eixosLivres) ponto[eixo] = arred(ponto[eixo]);
  }

  const telaFinal = projetar(ponto);
  if (alinhado.size > 0) {
    return {
      ponto,
      tela: telaFinal,
      tipo: "axis-track",
      rotulo: alinhado.size >= 2 ? "CRUZAMENTO" : "ALINHAMENTO",
      distPx: dist2D(cursorTela, telaFinal),
      eixoInferido: origem ? detectarEixoColinear(origem, ponto) : null,
      guiasAlinhamento: guias,
    };
  }

  return {
    ponto,
    tela: telaFinal,
    tipo: cfg.grid && cfg.passoGrade !== null ? "grid" : "free",
    rotulo: cfg.grid && cfg.passoGrade !== null ? "GRADE" : "LIVRE",
    distPx: dist2D(cursorTela, telaFinal),
    eixoInferido: origem ? detectarEixoColinear(origem, ponto) : null,
    guiasAlinhamento: [],
  };
}

function detectarEixoColinear(a: Ponto3D, b: Ponto3D): Eixo3D | null {
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  const dz = Math.abs(b.z - a.z);
  const eps = 1e-4;
  if (dx > eps && dy < eps && dz < eps) return "x";
  if (dy > eps && dx < eps && dz < eps) return "y";
  if (dz > eps && dx < eps && dy < eps) return "z";
  return null;
}

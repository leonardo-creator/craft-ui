import type { ThreeEvent } from "@react-three/fiber";
import type { PlanoTrabalho } from "./GradeAdaptativa";
import type { Eixo, Vec3 } from "./geometria";

export type ModoEdicao3D = "visualizar" | "editar";
export type TipoSnap3D = "no" | "eixo" | "grade" | "livre";
export type GizmoTipo = "transladar" | "rotacionar";

const EIXO_NORMAL: Record<PlanoTrabalho, Eixo> = { XY: 2, XZ: 1, YZ: 0 };

function finito(v: Vec3): boolean {
  return Number.isFinite(v[0]) && Number.isFinite(v[1]) && Number.isFinite(v[2]);
}

function limpar(v: number): number {
  const r = Number.isFinite(v) ? Number(v.toFixed(9)) : 0;
  return r === 0 ? 0 : r;
}

function copiar(v: Vec3): Vec3 {
  return [v[0], v[1], v[2]];
}

export function projetarNoPlanoTrabalho(
  origemRaio: Vec3,
  dirRaio: Vec3,
  plano: PlanoTrabalho,
  cotaPlano: number,
): Vec3 | null {
  if (!finito(origemRaio) || !finito(dirRaio) || !Number.isFinite(cotaPlano)) return null;
  const normal = EIXO_NORMAL[plano];
  const d = dirRaio[normal];
  if (!Number.isFinite(d) || Math.abs(d) < 1e-12) return null;
  const t = (cotaPlano - origemRaio[normal]) / d;
  if (!Number.isFinite(t) || t < 0) return null;
  const ponto: Vec3 = [
    origemRaio[0] + t * dirRaio[0],
    origemRaio[1] + t * dirRaio[1],
    origemRaio[2] + t * dirRaio[2],
  ];
  ponto[normal] = cotaPlano;
  return [limpar(ponto[0]), limpar(ponto[1]), limpar(ponto[2])];
}

export function calcularSnap3D(
  ponto: Vec3,
  opcoes: { nos: Vec3[]; passo: number; tolerancia: number; travaEixo?: 0 | 1 | 2 | null },
): { ponto: Vec3; tipo: TipoSnap3D } {
  const base: Vec3 = finito(ponto) ? ponto : [0, 0, 0];
  const { nos, passo, tolerancia, travaEixo = null } = opcoes;
  const passoValido = Number.isFinite(passo) && passo > 0;

  if (travaEixo != null) {
    const q = copiar(base);
    if (passoValido) q[travaEixo] = Math.round(q[travaEixo] / passo) * passo;
    return { ponto: [limpar(q[0]), limpar(q[1]), limpar(q[2])], tipo: "eixo" };
  }

  if (Number.isFinite(tolerancia) && tolerancia >= 0) {
    let melhor: Vec3 | null = null;
    let melhorD = tolerancia;
    for (const n of nos) {
      if (!finito(n)) continue;
      const d = Math.hypot(n[0] - base[0], n[1] - base[1], n[2] - base[2]);
      if (d <= melhorD) {
        melhorD = d;
        melhor = n;
      }
    }
    if (melhor) return { ponto: copiar(melhor), tipo: "no" };
  }

  if (passoValido) {
    const q = base.map((v) => Math.round(v / passo) * passo) as Vec3;
    return { ponto: [limpar(q[0]), limpar(q[1]), limpar(q[2])], tipo: "grade" };
  }

  return { ponto: copiar(base), tipo: "livre" };
}

export interface Arraste3D {
  tipo: "gizmo" | "colocacao" | "conexao";
  gizmo?: GizmoTipo;
  alvoId: string | null;
  inicio: Vec3;
  ponto: Vec3;
}

export interface EstadoEdicao3D {
  modo: ModoEdicao3D;
  plano: PlanoTrabalho;
  gizmoSelecionado: GizmoTipo | null;
  gizmoAtivo: GizmoTipo | null;
  orbitHabilitado: boolean;
  arraste: Arraste3D | null;
  preview: Vec3 | null;
}

export type Intencao3D =
  | { tipo: "mover"; alvoId: string | null; ponto: Vec3; gizmo: GizmoTipo }
  | { tipo: "colocar"; ponto: Vec3 }
  | { tipo: "conectar"; origem: Vec3; destino: Vec3 };

export type EventoEdicao3D =
  | { tipo: "mudarModo"; modo: ModoEdicao3D }
  | { tipo: "mudarPlano"; plano: PlanoTrabalho }
  | { tipo: "escolherGizmo"; gizmo: GizmoTipo | null }
  | { tipo: "iniciarGizmo"; gizmo?: GizmoTipo; alvoId?: string | null; inicio: Vec3; ponto?: Vec3 }
  | { tipo: "iniciarColocacao"; ponto: Vec3 }
  | { tipo: "iniciarConexao"; origem: Vec3; ponto?: Vec3 }
  | { tipo: "mover"; ponto: Vec3 }
  | { tipo: "soltar"; ponto?: Vec3 }
  | { tipo: "cancelar" }
  | { tipo: "pointercancel" };

export interface ResultadoEdicao3D {
  estado: EstadoEdicao3D;
  intencoes: Intencao3D[];
}

export function estadoInicialEdicao3D(modo: ModoEdicao3D = "visualizar", plano: PlanoTrabalho = "XY"): EstadoEdicao3D {
  return {
    modo,
    plano,
    gizmoSelecionado: "transladar",
    gizmoAtivo: null,
    orbitHabilitado: true,
    arraste: null,
    preview: null,
  };
}

function sincronizar(estado: EstadoEdicao3D): EstadoEdicao3D {
  const gizmoAtivo =
    estado.arraste?.tipo === "gizmo" ? (estado.arraste.gizmo ?? estado.gizmoSelecionado ?? "transladar") : null;
  return { ...estado, gizmoAtivo, orbitHabilitado: estado.arraste === null };
}

export function reduzirEdicao3D(estado: EstadoEdicao3D, evento: EventoEdicao3D): ResultadoEdicao3D {
  const semIntencoes: Intencao3D[] = [];
  switch (evento.tipo) {
    case "mudarModo":
      return {
        estado: sincronizar({ ...estado, modo: evento.modo, arraste: null, preview: null }),
        intencoes: semIntencoes,
      };
    case "mudarPlano":
      return { estado: sincronizar({ ...estado, plano: evento.plano }), intencoes: semIntencoes };
    case "escolherGizmo":
      return { estado: sincronizar({ ...estado, gizmoSelecionado: evento.gizmo }), intencoes: semIntencoes };
    case "iniciarGizmo": {
      if (estado.modo !== "editar") return { estado: sincronizar(estado), intencoes: semIntencoes };
      const gizmo = evento.gizmo ?? estado.gizmoSelecionado ?? "transladar";
      const inicio = copiar(evento.inicio);
      const ponto = copiar(evento.ponto ?? evento.inicio);
      const arraste: Arraste3D = { tipo: "gizmo", gizmo, alvoId: evento.alvoId ?? null, inicio, ponto };
      return {
        estado: sincronizar({ ...estado, gizmoSelecionado: gizmo, arraste, preview: ponto }),
        intencoes: semIntencoes,
      };
    }
    case "iniciarColocacao": {
      if (estado.modo !== "editar") return { estado: sincronizar(estado), intencoes: semIntencoes };
      const ponto = copiar(evento.ponto);
      const arraste: Arraste3D = { tipo: "colocacao", alvoId: null, inicio: ponto, ponto };
      return { estado: sincronizar({ ...estado, arraste, preview: ponto }), intencoes: semIntencoes };
    }
    case "iniciarConexao": {
      if (estado.modo !== "editar") return { estado: sincronizar(estado), intencoes: semIntencoes };
      const origem = copiar(evento.origem);
      const ponto = copiar(evento.ponto ?? evento.origem);
      const arraste: Arraste3D = { tipo: "conexao", alvoId: null, inicio: origem, ponto };
      return { estado: sincronizar({ ...estado, arraste, preview: ponto }), intencoes: semIntencoes };
    }

    case "mover": {
      if (!estado.arraste) return { estado: sincronizar(estado), intencoes: semIntencoes };
      const ponto = copiar(evento.ponto);
      const arraste: Arraste3D = { ...estado.arraste, ponto };
      return { estado: sincronizar({ ...estado, arraste, preview: ponto }), intencoes: semIntencoes };
    }
    case "soltar": {
      const arraste = estado.arraste;
      if (!arraste) return { estado: sincronizar(estado), intencoes: semIntencoes };
      const ponto = copiar(evento.ponto ?? arraste.ponto);
      const intencoes: Intencao3D[] = [];
      if (arraste.tipo === "gizmo") {
        intencoes.push({
          tipo: "mover",
          alvoId: arraste.alvoId,
          ponto,
          gizmo: arraste.gizmo ?? estado.gizmoSelecionado ?? "transladar",
        });
      } else if (arraste.tipo === "colocacao") {
        intencoes.push({ tipo: "colocar", ponto });
      } else {
        intencoes.push({ tipo: "conectar", origem: copiar(arraste.inicio), destino: ponto });
      }
      return { estado: sincronizar({ ...estado, arraste: null, preview: null }), intencoes };
    }
    case "cancelar":
    case "pointercancel":
      return { estado: sincronizar({ ...estado, arraste: null, preview: null }), intencoes: semIntencoes };
  }
}

const CORES_EIXO = ["#dc2626", "#16a34a", "#2563eb"];

function corEixo(eixo: Eixo): string {
  if (typeof document !== "undefined") {
    const valor = getComputedStyle(document.documentElement).getPropertyValue(`--cr-eixo-${"xyz"[eixo]}`).trim();
    if (valor) return valor;
  }
  return CORES_EIXO[eixo] ?? "#64748b";
}

export interface GizmoEdicao3DProps {
  tipo: GizmoTipo;
  posicao: Vec3;
  ativo?: boolean;
  onIniciar?: (eixo: Eixo) => void;
}

function GizmoTransladar({ onIniciar, ativo }: { onIniciar?: (eixo: Eixo) => void; ativo: boolean }) {
  return (
    <group>
      {([0, 1, 2] as Eixo[]).map((eixo) => {
        const cor = corEixo(eixo);
        const dir = [eixo === 0 ? 1 : 0, eixo === 1 ? 1 : 0, eixo === 2 ? 1 : 0] as const;
        const rot: [number, number, number] = eixo === 0 ? [0, 0, -Math.PI / 2] : eixo === 1 ? [0, 0, 0] : [Math.PI / 2, 0, 0];
        const iniciar = (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onIniciar?.(eixo);
        };
        return (
          <group key={eixo}>
            <mesh position={[dir[0] * 0.38, dir[1] * 0.38, dir[2] * 0.38]} rotation={rot} onPointerDown={iniciar}>
              <cylinderGeometry args={[0.035, 0.035, 0.72, 10]} />
              <meshStandardMaterial
                color={cor}
                emissive={cor}
                emissiveIntensity={ativo ? 0.65 : 0.3}
                metalness={0.25}
                roughness={0.35}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[dir[0] * 0.84, dir[1] * 0.84, dir[2] * 0.84]} rotation={rot} onPointerDown={iniciar}>
              <coneGeometry args={[0.085, 0.26, 14]} />
              <meshStandardMaterial
                color={cor}
                emissive={cor}
                emissiveIntensity={ativo ? 0.65 : 0.3}
                metalness={0.25}
                roughness={0.35}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
      <mesh raycast={() => null}>
        <sphereGeometry args={[0.09, 16, 12]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

function GizmoRotacionar({ onIniciar, ativo }: { onIniciar?: (eixo: Eixo) => void; ativo: boolean }) {
  return (
    <group>
      {([0, 1, 2] as Eixo[]).map((eixo) => {
        const cor = corEixo(eixo);
        const rot: [number, number, number] = eixo === 0 ? [0, Math.PI / 2, 0] : eixo === 1 ? [Math.PI / 2, 0, 0] : [0, 0, 0];
        return (
          <mesh
            key={eixo}
            rotation={rot}
            onPointerDown={(e) => {
              e.stopPropagation();
              onIniciar?.(eixo);
            }}
          >
            <torusGeometry args={[0.85, 0.038, 10, 48]} />
            <meshStandardMaterial
              color={cor}
              emissive={cor}
              emissiveIntensity={ativo ? 0.65 : 0.3}
              metalness={0.25}
              roughness={0.35}
              toneMapped={false}
            />
          </mesh>
               );
      })}
      <mesh raycast={() => null}>
        <sphereGeometry args={[0.075, 16, 12]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

export function GizmoEdicao3D({ tipo, posicao, ativo = false, onIniciar }: GizmoEdicao3DProps) {
  return (
    <group position={posicao} scale={ativo ? 1.08 : 1}>
      {tipo === "transladar" ? (
        <GizmoTransladar onIniciar={onIniciar} ativo={ativo} />
      ) : (
        <GizmoRotacionar onIniciar={onIniciar} ativo={ativo} />
      )}
    </group>
  );
}

// __FIM__

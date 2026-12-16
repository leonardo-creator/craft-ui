/**
 * Vista 3D com desenho de barras em qualquer orientação (pedido do CYPE 3D:
 * barra em pé, deitada, inclinada). Substitui `Visao3D.tsx` (5 cópias,
 * 191–1058 linhas) e o `Canvas3D` da 08.
 *  - Z para cima (convenção de engenharia), cubo de vistas clicável;
 *  - grade adaptativa no PLANO DE TRABALHO (XY / XZ / YZ);
 *  - plano de trabalho passa pelo último nó → pilar no XZ, viga no XY,
 *    diagonal no XZ/YZ com dois cliques;
 *  - cada nó solta guias tracejadas X/Y/Z; a guia seguida acende;
 *  - encaixe: nó □, cruzamento ✕, guia ┼, grade ·;
 *  - teclas X/Y/Z travam eixo; digitar abre "@dx,dy,dz";
 *  - cor por orientação (em pé / deitada / inclinada) opcional.
 */
import { Line, OrbitControls } from "@react-three/drei";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { EntradaCoordenada, teclaIniciaCoordenada, useVistaAtiva } from "./EntradaCoordenada";
import { GradeAdaptativa, type PlanoTrabalho } from "./GradeAdaptativa";
import { encaixar, formatarPasso, lerCoordenada, orientacao, passoAdaptativo, type Eixo, type Encaixe, type Vec3 } from "./geometria";
import type { ModeloBarras } from "./modelo";
import { ViewCube, direcaoVista3D, type Vista3D } from "./ViewCube";
import {
  GizmoEdicao3D,
  calcularSnap3D,
  estadoInicialEdicao3D,
  projetarNoPlanoTrabalho,
  reduzirEdicao3D,
  type EstadoEdicao3D,
  type EventoEdicao3D,
  type GizmoTipo,
  type ModoEdicao3D,
  type TipoSnap3D,
} from "./GizmoEdicao3D";
import { CenaHidraulica3D } from "./primitivas3d/hidraulica";
import { posicaoEntidade3D, type Entidade3DHidraulica } from "./primitivas3d/tipos";


const EIXOS_PLANO: Record<PlanoTrabalho, Eixo[]> = { XY: [0, 1], XZ: [0, 2], YZ: [1, 2] };
const NORMAL: Record<PlanoTrabalho, Eixo> = { XY: 2, XZ: 1, YZ: 0 };

export interface Viewport3DProps {
  modelo: ModeloBarras;
  onChange?: (m: ModeloBarras) => void;
  ferramenta?: "selecionar" | "barra";
  plano?: PlanoTrabalho;
  trava?: Eixo | null;
  onTrava?: (e: Eixo | null) => void;
  guias?: boolean;
  /** Pinta por orientação: azul em pé, verde deitada, laranja inclinada. */
  corPorOrientacao?: boolean;
  selecionada?: number | null;
  onSelecionar?: (i: number | null) => void;
  onCursor?: (info: { ponto: Vec3; delta: Vec3 | null; tipo: Encaixe["tipo"]; passo: number }) => void;
  tema?: "claro" | "escuro";
  children?: ReactNode;
  cenaHidraulica?: Entidade3DHidraulica[];
  selecionadoId?: string | null;
  onSelecionarEntidade?: (id: string | null) => void;
  onMove3D?: (dados: { id: string | null; ponto: Vec3; gizmo: GizmoTipo }) => void;
  onPlace3D?: (ponto: Vec3) => void;
  onConnect3D?: (dados: { origem: Vec3; destino: Vec3 }) => void;
}

const CORES_ORIENT = { "em-pe": "#2563eb", deitada: "#16a34a", inclinada: "#ea580c" };

export function Viewport3D(props: Viewport3DProps) {
  const [digitando, setDigitando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [passo, setPasso] = useState(1);
  const ponte = useRef<{ aplicar: (t: string) => string | null; cancelar: () => void } | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const { trava, onTrava, ferramenta = "barra" } = props;
  const ativa = useVistaAtiva(caixa);

  const edicaoRef = useRef<EstadoEdicao3D>(estadoInicialEdicao3D("visualizar", props.plano ?? "XY"));
  const [edicao, setEdicao] = useState<EstadoEdicao3D>(edicaoRef.current);
  const callbacksRef = useRef({ onMove3D: props.onMove3D, onPlace3D: props.onPlace3D, onConnect3D: props.onConnect3D });
  callbacksRef.current = { onMove3D: props.onMove3D, onPlace3D: props.onPlace3D, onConnect3D: props.onConnect3D };
  const [vistaAtual, setVistaAtual] = useState<Vista3D | null>(null);
  const seqVista = useRef(0);
  const [comandoVista, setComandoVista] = useState<{ vista: Vista3D; seq: number } | null>(null);
  const [selecionadoInterno, setSelecionadoInterno] = useState<string | null>(null);
  const selecionadoEntidadeId = props.selecionadoId !== undefined ? props.selecionadoId : selecionadoInterno;

  function selecionarEntidade(id: string | null) {
    if (props.selecionadoId === undefined) setSelecionadoInterno(id);
    props.onSelecionarEntidade?.(id);
  }

  const despachar = useCallback((evento: EventoEdicao3D) => {
    const { estado, intencoes } = reduzirEdicao3D(edicaoRef.current, evento);
    edicaoRef.current = estado;
    setEdicao(estado);
    for (const intencao of intencoes) {
      if (intencao.tipo === "mover") {
        callbacksRef.current.onMove3D?.({ id: intencao.alvoId, ponto: intencao.ponto, gizmo: intencao.gizmo });
      } else if (intencao.tipo === "colocar") {
        callbacksRef.current.onPlace3D?.(intencao.ponto);
      } else {
        callbacksRef.current.onConnect3D?.({ origem: intencao.origem, destino: intencao.destino });
      }
    }
  }, []);

  const ultimoPlano = useRef(props.plano ?? "XY");
  useEffect(() => {
    const plano = props.plano ?? "XY";
    if (ultimoPlano.current === plano) return;
    ultimoPlano.current = plano;
    despachar({ tipo: "mudarPlano", plano });
  }, [props.plano, despachar]);

  useEffect(() => {
    const cancelarPonteiro = () => despachar({ tipo: "pointercancel" });
    const soltarPonteiro = () => {
      if (edicaoRef.current.arraste) despachar({ tipo: "soltar" });
    };
    window.addEventListener("pointercancel", cancelarPonteiro);
    window.addEventListener("pointerup", soltarPonteiro);
    return () => {
      window.removeEventListener("pointercancel", cancelarPonteiro);
      window.removeEventListener("pointerup", soltarPonteiro);
    };
  }, [despachar]);

  useEffect(() => {
    function k(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
      if (!ativa.current) return;
      const t = e.key.toLowerCase();
      if (t === "x" || t === "y" || t === "z") {
        const ix = (t === "x" ? 0 : t === "y" ? 1 : 2) as Eixo;
        onTrava?.(trava === ix ? null : ix);
      } else if (e.key === "Escape") {
        ponte.current?.cancelar();
        onTrava?.(null);
        despachar({ tipo: "cancelar" });
      } else if (ferramenta === "barra" && teclaIniciaCoordenada(e)) {
        e.preventDefault();
        setErro(null);
        setDigitando(e.key);
      }
    }
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [trava, onTrava, ferramenta, despachar]);

  function selecionarVista(vista: Vista3D) {
    seqVista.current += 1;
    setVistaAtual(vista);
    setComandoVista({ vista, seq: seqVista.current });
  }

  function definirModo(modo: ModoEdicao3D) {
    despachar({ tipo: "mudarModo", modo });
  }

  function definirPlano(plano: PlanoTrabalho) {
    despachar({ tipo: "mudarPlano", plano });
  }

  function escolherGizmo(gizmo: GizmoTipo) {
    if (edicaoRef.current.modo !== "editar") despachar({ tipo: "mudarModo", modo: "editar" });
    despachar({ tipo: "escolherGizmo", gizmo });
  }

  return (
    <div ref={caixa} className="relative h-full w-full overflow-hidden" onContextMenu={(e) => e.preventDefault()}>
      <Canvas shadows="soft" camera={{ position: [12, -16, 10], fov: 40, up: [0, 0, 1], near: 0.01, far: 5000 }} dpr={[1, 2]}>
        <color attach="background" args={[props.tema === "escuro" ? "#0d131d" : "#fafafa"]} />
        <hemisphereLight args={["#ffffff", props.tema === "escuro" ? "#1e293b" : "#9ca3af", props.tema === "escuro" ? 1.35 : 2.0]} />
        <directionalLight
          castShadow
          position={[10, -8, 20]}
          intensity={1.5}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={120}
          shadow-camera-left={-25}
          shadow-camera-right={25}
          shadow-camera-top={25}
          shadow-camera-bottom={-25}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-14, 12, 10]} intensity={0.65} color="#dbeafe" />
        <directionalLight position={[0, 18, -6]} intensity={0.35} color="#fef3c7" />
        <OrbitControls
          makeDefault
          enabled={edicao.orbitHabilitado}
          enableDamping
          target={[2.5, 0, 1.5]}
          mouseButtons={{ LEFT: undefined as unknown as THREE.MOUSE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.ROTATE }}
        />
        <Cena
          {...props}
          edicao={edicao}
          despachar={despachar}
          selecionadoEntidadeId={selecionadoEntidadeId}
          onSelecionarEntidadeInterno={selecionarEntidade}
          comandoVista={comandoVista}
          ponte={ponte}
          onPasso={setPasso}
        />
      </Canvas>
      <ViewCube vistaAtual={vistaAtual} onSelecionarVista={selecionarVista} />
      <BarraEdicao3D
        modo={edicao.modo}
        plano={edicao.plano}
        gizmo={edicao.gizmoSelecionado}
        onModo={definirModo}
        onPlano={definirPlano}
        onGizmo={escolherGizmo}
      />
      <div className="pointer-events-none absolute left-2 top-12 flex gap-1 font-mono text-[11px]">
        <span className="border border-linha bg-painel px-1.5 text-texto-2">plano {edicao.plano}</span>
        <span className="border border-linha bg-painel px-1.5 text-texto-2">grade {formatarPasso(passo)}</span>
        {trava != null && <span className="bg-acento px-1.5 text-white">trava {"XYZ"[trava]}</span>}
      </div>
      <div className="pointer-events-none absolute bottom-2 left-2 text-[10px] text-texto-3">
        {edicao.modo === "editar"
          ? "Editar 3D: clique no plano para colocar · arraste no gizmo para mover · Esc cancela · X/Y/Z: travar eixo"
          : "Esquerdo: desenhar · Direito: girar · Meio: mover · Roda: zoom · X/Y/Z: travar · digite para coordenada"}
      </div>
      <EntradaCoordenada
        aberta={digitando != null}
        textoInicial={digitando ?? ""}
        erro={erro}
        dica="3 (na direção do cursor) · @0,0,3 · 4,0,3 · @2<45"
        onFechar={() => setDigitando(null)}
        onAplicar={(t) => {
          const e = ponte.current?.aplicar(t) ?? null;
          if (e) setErro(e);
          else setDigitando(null);
        }}
      />
    </div>
  );
}

function Cena({
  modelo,
  onChange,
  ferramenta = "barra",
  trava = null,
  guias = true,
  corPorOrientacao = true,
  selecionada,
  onSelecionar,
  onCursor,
  tema,
  children,
  cenaHidraulica,
  edicao,
  despachar,
  selecionadoEntidadeId,
  onSelecionarEntidadeInterno,
  comandoVista,
  ponte,
  onPasso,
}: Viewport3DProps & {
  edicao: EstadoEdicao3D;
  despachar: (e: EventoEdicao3D) => void;
  selecionadoEntidadeId: string | null;
  onSelecionarEntidadeInterno: (id: string | null) => void;
  comandoVista: { vista: Vista3D; seq: number } | null;
  ponte: RefObject<{ aplicar: (t: string) => string | null; cancelar: () => void } | null>;
  onPasso: (p: number) => void;
}) {
  const { camera, controls } = useThree();
  const plano = edicao.plano;
  const [cursor, setCursor] = useState<Encaixe | null>(null);
  const [inicio, setInicio] = useState<Vec3 | null>(null);
  const [cursorEdicao, setCursorEdicao] = useState<{ ponto: Vec3; tipo: TipoSnap3D } | null>(null);
  const [hoverEntidade, setHoverEntidade] = useState<string | null>(null);
  const normal = NORMAL[plano];
  const livres = EIXOS_PLANO[plano];
  const ancora = inicio ?? modelo.nos[modelo.nos.length - 1] ?? [0, 0, 0];
  const desloc = ancora[normal];

  const posicaoGizmo = useMemo<Vec3>(() => {
    if (selecionadoEntidadeId && cenaHidraulica) {
      const ent = cenaHidraulica.find((e) => e.id === selecionadoEntidadeId);
      if (ent) return posicaoEntidade3D(ent);
    }
    if (selecionada != null) {
      const barra = modelo.barras[selecionada];
      if (barra) {
        const a = modelo.nos[barra[0]];
        const b = modelo.nos[barra[1]];
        if (a && b) return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      }
    }
    return modelo.nos[modelo.nos.length - 1] ?? [0, 0, 0];
  }, [selecionadoEntidadeId, cenaHidraulica, selecionada, modelo]);

  const entidadeSelecionada = cenaHidraulica?.find((e) => e.id === selecionadoEntidadeId) ?? null;
  const posicaoSelecionada = entidadeSelecionada ? posicaoEntidade3D(entidadeSelecionada) : null;

  useEffect(() => {
    if (!comandoVista) return;
    const dir = direcaoVista3D(comandoVista.vista);
    const ctrl = controls as unknown as { target?: THREE.Vector3; update?: () => void } | null;
    const alvo = (ctrl?.target ?? new THREE.Vector3(2.5, 0, 1.5)).clone();
    const dist = Math.max(camera.position.distanceTo(alvo), 8);
    camera.position.set(alvo.x + dir[0] * dist, alvo.y + dir[1] * dist, alvo.z + dir[2] * dist);
    camera.up.set(0, 0, 1);
    camera.lookAt(alvo);
    ctrl?.update?.();
  }, [comandoVista, camera, controls]);

  function passoAtual() {
    const alvo = (controls as unknown as { target?: THREE.Vector3 } | null)?.target ?? new THREE.Vector3();
    return Math.max(passoAdaptativo(camera.position.distanceTo(alvo), 4), 0.1);
  }

  function adicionar(a: Vec3, b: Vec3) {
    if (!onChange || (a[0] === b[0] && a[1] === b[1] && a[2] === b[2])) return;
    const nos = [...modelo.nos];
    const idx = (p: Vec3) => {
      const i = nos.findIndex((n) => Math.abs(n[0] - p[0]) < 1e-9 && Math.abs(n[1] - p[1]) < 1e-9 && Math.abs(n[2] - p[2]) < 1e-9);
      if (i >= 0) return i;
      nos.push(p);
      return nos.length - 1;
    };
    onChange({ nos, barras: [...modelo.barras, [idx(a), idx(b)]] });
    setInicio(b);
  }

  ponte.current = {
    cancelar: () => setInicio(null),
    aplicar: (t) => {
      const base = inicio ?? ancora;
      const dir = inicio && cursor ? ([cursor.ponto[0] - inicio[0], cursor.ponto[1] - inicio[1], cursor.ponto[2] - inicio[2]] as Vec3) : null;
      const r = lerCoordenada(t, base, { plano: livres, direcao: dir });
      if (!r.ok) return r.erro;
      if (!inicio) setInicio(r.ponto);
      else adicionar(inicio, r.ponto);
      return null;
    },
  };

  function projetar(e: { ray: THREE.Ray }): Vec3 | null {
    return projetarNoPlanoTrabalho(
      [e.ray.origin.x, e.ray.origin.y, e.ray.origin.z],
      [e.ray.direction.x, e.ray.direction.y, e.ray.direction.z],
      plano,
      desloc,
    );
  }

  function encaixe(e: { ray: THREE.Ray }): Encaixe | null {
    const p = projetar(e);
    if (!p) return null;
    const passo = passoAtual();
    return encaixar(p, { nos: modelo.nos, passo, tolerancia: passo * 0.45, origem: inicio, trava, plano: livres, guias });
  }

  function encaixeEdicao(p: Vec3): { ponto: Vec3; tipo: TipoSnap3D } {
    const passo = passoAtual();
    const nosEntidades = cenaHidraulica?.map(posicaoEntidade3D) ?? [];
    return calcularSnap3D(p, { nos: [...modelo.nos, ...nosEntidades], passo, tolerancia: passo * 0.45, travaEixo: trava });
  }

  const tipoGizmo = edicao.gizmoAtivo ?? edicao.gizmoSelecionado ?? "transladar";
  const previewAtivo = edicao.preview && edicao.arraste ? { inicio: edicao.arraste.inicio, ponto: edicao.preview } : null;

  return (
    <>
      <GradeAdaptativa plano={plano} deslocamento={desloc} onPasso={onPasso} tema={tema} />
      {plano !== "XY" && <GradeAdaptativa plano="XY" opacidade={0.35} tema={tema} />}
      {/* superfície invisível para capturar o ponteiro no plano de trabalho */}
      <mesh
        visible={false}
        position={plano === "XY" ? [0, 0, desloc] : plano === "XZ" ? [0, desloc, 0] : [desloc, 0, 0]}
        rotation={plano === "XY" ? [0, 0, 0] : plano === "XZ" ? [Math.PI / 2, 0, 0] : [0, Math.PI / 2, 0]}
        onPointerMove={(e) => {
          const bruto = projetar(e);
          if (!bruto) return;
          if (edicao.modo === "editar") {
            const snap = encaixeEdicao(bruto);
            setCursorEdicao(snap);
            if (edicao.arraste) despachar({ tipo: "mover", ponto: snap.ponto });
            return;
          }
          const enc = encaixe(e);
          if (!enc) return;
          setCursor(enc);
          onCursor?.({ ponto: enc.ponto, delta: inicio ? (enc.ponto.map((v, i) => v - inicio[i]) as Vec3) : null, tipo: enc.tipo, passo: passoAtual() });
        }}
        onPointerOut={() => {
          setCursor(null);
          if (!edicao.arraste) setCursorEdicao(null);
        }}
        onPointerDown={(e) => {
          if (edicao.modo !== "editar" || e.button !== 0) return;
          const bruto = projetar(e);
          if (!bruto) return;
          const snap = encaixeEdicao(bruto);
          setCursorEdicao(snap);
          e.stopPropagation();
          const alternar = (e.nativeEvent as { shiftKey?: boolean } | undefined)?.shiftKey;
          if (alternar && posicaoSelecionada) {
            despachar({ tipo: "iniciarConexao", origem: posicaoSelecionada, ponto: snap.ponto });
          } else {
            despachar({ tipo: "iniciarColocacao", ponto: snap.ponto });
          }
        }}
        onClick={(e) => {
          if (e.button !== 0 || e.delta > 4) return;
          if (edicao.modo === "editar") return;
          if (ferramenta === "selecionar") {
            onSelecionar?.(null);
            onSelecionarEntidadeInterno(null);
            return;
          }
          const enc = encaixe(e);
          if (!enc) return;
          if (!inicio) setInicio(enc.ponto);
          else adicionar(inicio, enc.ponto);
        }}
      >
        <planeGeometry args={[20000, 20000]} />
        <meshBasicMaterial side={THREE.DoubleSide} />
      </mesh>

      {guias && modelo.nos.map((n, i) => <GuiasNo key={i} no={n} ativo={cursor?.alinhadoCom.map((x) => x === i) as boolean[] | undefined} />)}

      {modelo.barras.map(([a, b], i) => {
        const A = modelo.nos[a];
        const B = modelo.nos[b];
        const cor = selecionada === i ? "#7c3aed" : corPorOrientacao ? CORES_ORIENT[orientacao(A, B)] : "#64748b";
        return (
          <Barra
            key={i}
            a={A}
            b={B}
            cor={cor}
            onClick={(e) => {
              if (ferramenta !== "selecionar") return;
              e.stopPropagation();
              onSelecionar?.(i);
            }}
          />
        );
      })}
      {modelo.nos.map((n, i) => (
        <mesh key={i} position={n} raycast={() => null}>
          <boxGeometry args={[0.14, 0.14, 0.14]} />
          <meshBasicMaterial color="#111827" />
        </mesh>
      ))}

      {children && (
        <group
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            const id = idSelecionavel(e.object);
            if (id != null) onSelecionarEntidadeInterno(id);
          }}
          onPointerOver={(e) => {
            const id = idSelecionavel(e.object);
            if (id != null) {
              e.stopPropagation();
              setHoverEntidade(id);
            }
          }}
          onPointerOut={(e) => {
            const id = idSelecionavel(e.object);
            if (id != null) setHoverEntidade((atual) => (atual === id ? null : atual));
          }}
        >
          {children}
        </group>
      )}

      {cenaHidraulica && cenaHidraulica.length > 0 && (
        <CenaHidraulica3D
          entidades={cenaHidraulica}
          selecionadoId={selecionadoEntidadeId}
          hoverId={hoverEntidade}
          onSelecionar={onSelecionarEntidadeInterno}
          onHover={setHoverEntidade}
        />
      )}

      {edicao.modo === "editar" && (
        <GizmoEdicao3D
          tipo={tipoGizmo}
          posicao={posicaoGizmo}
          ativo={edicao.arraste?.tipo === "gizmo"}
          onIniciar={() => {
            despachar({
              tipo: "iniciarGizmo",
              gizmo: tipoGizmo,
              alvoId: selecionadoEntidadeId,
              inicio: posicaoGizmo,
              ponto: edicao.preview ?? posicaoGizmo,
            });
          }}
        />
      )}
      {edicao.modo === "editar" && cursorEdicao && !edicao.arraste && <MarcadorEdicao snap={cursorEdicao} />}
      {previewAtivo && (
        <>
          <mesh position={previewAtivo.ponto} raycast={() => null}>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshBasicMaterial color="#7c3aed" depthTest={false} />
          </mesh>
          {Math.hypot(previewAtivo.ponto[0] - previewAtivo.inicio[0], previewAtivo.ponto[1] - previewAtivo.inicio[1], previewAtivo.ponto[2] - previewAtivo.inicio[2]) > 1e-6 && (
            <Line points={[previewAtivo.inicio, previewAtivo.ponto]} color="#7c3aed" lineWidth={2} dashed dashSize={0.2} gapSize={0.12} raycast={() => null} />
          )}
        </>
      )}

      {edicao.modo === "visualizar" && ferramenta === "barra" && inicio && cursor && <Line points={[inicio, cursor.ponto]} color="#2563eb" lineWidth={2} dashed dashSize={0.2} gapSize={0.12} />}
      {edicao.modo === "visualizar" && ferramenta === "barra" && cursor && <Marcador3D enc={cursor} />}
    </>
  );
}

function idSelecionavel(objeto: THREE.Object3D | null): string | null {
  let atual = objeto;
  while (atual) {
    const dados = atual.userData as { id?: unknown; entidadeId?: unknown } | undefined;
    const bruto = dados?.id ?? dados?.entidadeId ?? (atual.name || undefined);
    if (typeof bruto === "string" && bruto) return bruto;
    if (typeof bruto === "number") return String(bruto);
    atual = atual.parent;
  }
  return null;
}

function MarcadorEdicao({ snap }: { snap: { ponto: Vec3; tipo: TipoSnap3D } }) {
  const cor = snap.tipo === "no" ? "#16a34a" : snap.tipo === "eixo" ? "#d97706" : snap.tipo === "grade" ? "#2563eb" : "#64748b";
  return (
    <group position={snap.ponto}>
      {snap.tipo === "no" ? (
        <mesh raycast={() => null}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshBasicMaterial color={cor} wireframe />
        </mesh>
      ) : (
        <mesh raycast={() => null}>
          <sphereGeometry args={[snap.tipo === "eixo" ? 0.12 : 0.085, 16, 16]} />
          <meshBasicMaterial color={cor} depthTest={false} />
        </mesh>
      )}
    </group>
  );
}

function GuiasNo({ no, ativo }: { no: Vec3; ativo?: boolean[] }) {
  const L = 400;
  const cores = ["#dc2626", "#16a34a", "#2563eb"];
  // guia ao longo do eixo k: acende quando o cursor está alinhado com o nó nos OUTROS dois eixos
  return (
    <>
      {[0, 1, 2].map((k) => {
        const a = [...no] as Vec3;
        const b = [...no] as Vec3;
        a[k] -= L;
        b[k] += L;
        const outros = [0, 1, 2].filter((x) => x !== k);
        const on = !!ativo && outros.every((o) => ativo[o]);
        const parcial = !!ativo && outros.some((o) => ativo[o]);
        return <Line key={k} points={[a, b]} color={cores[k]} lineWidth={on ? 1.6 : 1} dashed dashSize={0.25} gapSize={0.18} transparent opacity={on ? 0.95 : parcial ? 0.45 : 0.18} depthWrite={false} raycast={() => null} />;
      })}
    </>
  );
}

function Barra({ a, b, cor, onClick }: { a: Vec3; b: Vec3; cor: string; onClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const { pos, quat, len } = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    return {
      pos: A.clone().add(B).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
      len: d.length(),
    };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat} onClick={onClick} onPointerDown={(e) => e.stopPropagation()} castShadow receiveShadow>
      <cylinderGeometry args={[0.06, 0.06, len, 10]} />
      <meshStandardMaterial color={cor} roughness={0.5} metalness={0.25} />
    </mesh>
  );
}

function Marcador3D({ enc }: { enc: Encaixe }) {
  const cor = "#d97706";
  return (
    <group position={enc.ponto}>
      {enc.tipo === "no" ? (
        <mesh raycast={() => null}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshBasicMaterial color={cor} wireframe />
        </mesh>
      ) : (
        <mesh raycast={() => null}>
          <sphereGeometry args={[enc.tipo === "cruzamento" ? 0.13 : 0.08, 16, 16]} />
          <meshBasicMaterial color={cor} depthTest={false} />
        </mesh>
      )}
    </group>
  );
}

function BarraEdicao3D({
  modo,
  plano,
  gizmo,
  onModo,
  onPlano,
  onGizmo,
}: {
  modo: ModoEdicao3D;
  plano: PlanoTrabalho;
  gizmo: GizmoTipo | null;
  onModo: (modo: ModoEdicao3D) => void;
  onPlano: (plano: PlanoTrabalho) => void;
  onGizmo: (gizmo: GizmoTipo) => void;
}) {
  const classe = (ativo: boolean) =>
    `border px-1.5 py-0.5 font-mono text-[11px] ${ativo ? "border-acento bg-acento text-white" : "border-linha bg-painel text-texto-2 hover:bg-painel-2"}`;
  return (
    <div className="pointer-events-auto absolute left-2 top-2 z-20 flex items-center gap-1 border border-linha bg-painel/95 px-1.5 py-1 shadow-flutuante">
      <button type="button" className={classe(modo === "visualizar")} aria-pressed={modo === "visualizar"} onClick={() => onModo("visualizar")}>
        Visualizar
      </button>
      <button type="button" className={classe(modo === "editar")} aria-pressed={modo === "editar"} onClick={() => onModo("editar")}>
        Editar 3D
      </button>
      <span className="mx-0.5 h-4 w-px bg-linha" />
      {(["XY", "XZ", "YZ"] as PlanoTrabalho[]).map((p) => (
        <button key={p} type="button" className={classe(plano === p)} aria-pressed={plano === p} onClick={() => onPlano(p)}>
          {p}
        </button>
      ))}
      <span className="mx-0.5 h-4 w-px bg-linha" />
      {(["transladar", "rotacionar"] as GizmoTipo[]).map((g) => (
        <button key={g} type="button" className={classe(modo === "editar" && gizmo === g)} aria-pressed={modo === "editar" && gizmo === g} onClick={() => onGizmo(g)}>
          {g === "transladar" ? "Transladar" : "Rotacionar"}
        </button>
      ))}
    </div>
  );
}

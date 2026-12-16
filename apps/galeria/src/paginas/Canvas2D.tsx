import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  Botao,
  Canvas2DInfinito,
  ESCALA_MAX,
  ESCALA_MIN,
  Icone,
  IndiceEspacial,
  bboxDePontos,
  calcularGrade2D,
  paraMundo,
  rendererHidraulica2D,
  resolverPonto2D,
  type ContextoInteracao2D,
  type EntidadeHidraulica2D,
  type Ferramenta2D,
  type NomeIcone,
  type Ponto2D,
  type Renderer2D,
  type TipoSnap2D,
  type Vista2D,
} from "@craft/ui";
import { type PropsPagina } from "../rotas";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

type TipoColocavel = "no" | "bomba" | "valvula" | "reservatorio";

const FERRAMENTAS: { valor: Ferramenta2D; rotulo: string; icone: NomeIcone; dica: string }[] = [
  { valor: "selecionar", rotulo: "Selecionar", icone: "selecionar", dica: "Clique seleciona · janela de seleção · arraste selecionados." },
  { valor: "mover", rotulo: "Mover", icone: "mover", dica: "Arraste qualquer entidade para mover." },
  { valor: "colocar", rotulo: "Colocar", icone: "mais", dica: "Clique no desenho para inserir a peça escolhida." },
  { valor: "ligar", rotulo: "Ligar", icone: "tubo", dica: "Clique origem e destino para criar uma tubulação." },
];

const PECAS: { valor: TipoColocavel; rotulo: string; icone: NomeIcone; prefixo: string }[] = [
  { valor: "no", rotulo: "Nó", icone: "no", prefixo: "J" },
  { valor: "bomba", rotulo: "Bomba", icone: "girar", prefixo: "B" },
  { valor: "valvula", rotulo: "Válvula", icone: "dividir", prefixo: "V" },
  { valor: "reservatorio", rotulo: "Reservatório", icone: "agua", prefixo: "R" },
];

const ROTULO_SNAP: Record<TipoSnap2D, string> = {
  no: "nó",
  meio: "meio",
  intersecao: "interseção",
  perpendicular: "perpendicular",
  grade: "grade",
};

const clamp = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);
const fmtCoord = (v: number) => v.toFixed(2).replace(".", ",");
const arred = (v: number) => Math.round(v * 1000) / 1000;

function redeInicial(): EntidadeHidraulica2D[] {
  return [
    { id: "r01", tipo: "reservatorio", nome: "R-01", x: 2, y: 5, raio: 2, nivel: 0.78, cota: 312.4 },
    { id: "b01", tipo: "bomba", nome: "B-01", x: 7, y: 5, raio: 1, rotacao: 0, vazao: 42, pressao: 32, dn: 250 },
    { id: "v01", tipo: "valvula", nome: "V-01", x: 10.5, y: 5, raio: 0.8, tipoValvula: "borboleta", rotacao: 0, dn: 200, pressao: 27, vazao: 42 },
    { id: "n01", tipo: "no", nome: "J-01", x: 14, y: 5, raio: 0.4, pressao: 26 },
    { id: "n02", tipo: "no", nome: "J-02", x: 14, y: 9, raio: 0.4, pressao: 23 },
    { id: "n03", tipo: "no", nome: "J-03", x: 14, y: 1, raio: 0.4, pressao: 24 },
    { id: "n04", tipo: "no", nome: "J-04", x: 20, y: 9, raio: 0.4, pressao: 21 },
    { id: "n05", tipo: "no", nome: "J-05", x: 20, y: 1, raio: 0.4, pressao: 22 },
    { id: "n06", tipo: "no", nome: "J-06", x: 20, y: 5, raio: 0.4, pressao: 20 },
    { id: "t01", tipo: "tubulacao", a: { x: 4, y: 5 }, b: { x: 6, y: 5 }, dn: 250, pressao: 12, vazao: 42 },
    { id: "t02", tipo: "tubulacao", a: { x: 8, y: 5 }, b: { x: 9.7, y: 5 }, dn: 250, pressao: 32, vazao: 42 },
    { id: "t03", tipo: "tubulacao", a: { x: 11.3, y: 5 }, b: { x: 14, y: 5 }, dn: 200, pressao: 27, vazao: 42 },
    { id: "t04", tipo: "tubulacao", a: { x: 14, y: 5 }, b: { x: 14, y: 9 }, dn: 150, pressao: 26, vazao: 22 },
    { id: "t05", tipo: "tubulacao", a: { x: 14, y: 5 }, b: { x: 14, y: 1 }, dn: 150, pressao: 26, vazao: 20 },
    { id: "t06", tipo: "tubulacao", a: { x: 14, y: 9 }, b: { x: 20, y: 9 }, dn: 125, pressao: 23, vazao: 12 },
    { id: "t07", tipo: "tubulacao", a: { x: 14, y: 1 }, b: { x: 20, y: 1 }, dn: 125, pressao: 24, vazao: 11 },
    { id: "t08", tipo: "tubulacao", a: { x: 20, y: 9 }, b: { x: 20, y: 5 }, dn: 100, pressao: 21, vazao: 6 },
    { id: "t09", tipo: "tubulacao", a: { x: 20, y: 1 }, b: { x: 20, y: 5 }, dn: 100, pressao: 22, vazao: 5 },
  ];
}

function criarEntidade(tipo: TipoColocavel, id: string, nome: string, ponto: Ponto2D): EntidadeHidraulica2D {
  switch (tipo) {
    case "no":
      return { id, tipo: "no", nome, x: ponto.x, y: ponto.y, raio: 0.4, pressao: 24 };
    case "bomba":
      return { id, tipo: "bomba", nome, x: ponto.x, y: ponto.y, raio: 1, vazao: 45, pressao: 32, dn: 200, rotacao: 0 };
    case "valvula":
      return {
        id,
        tipo: "valvula",
        nome,
        x: ponto.x,
        y: ponto.y,
        raio: 0.8,
        tipoValvula: "borboleta",
        rotacao: 0,
        dn: 150,
        pressao: 24,
      };
    case "reservatorio":
      return { id, tipo: "reservatorio", nome, x: ponto.x, y: ponto.y, raio: 2, nivel: 0.7, cota: 310 };
  }
}

function moverEntidade(entidade: EntidadeHidraulica2D, delta: Ponto2D): EntidadeHidraulica2D {
  if (entidade.tipo === "tubulacao") {
    return {
      ...entidade,
      a: { x: arred(entidade.a.x + delta.x), y: arred(entidade.a.y + delta.y) },
      b: { x: arred(entidade.b.x + delta.x), y: arred(entidade.b.y + delta.y) },
    };
  }
  return { ...entidade, x: arred(entidade.x + delta.x), y: arred(entidade.y + delta.y) };
}

const CODIGO_CANVAS = `import { Canvas2DInfinito, rendererHidraulica2D } from "@craft/ui";

<Canvas2DInfinito
  entidades={rede}
  renderer={rendererHidraulica2D}
  ferramenta={ferramenta} // selecionar · mover · colocar · ligar
  tema={tema}
  passoGrade={grade ? undefined : null}
  referencia={trace ? ultimoPonto : null}
  onSelect={({ ids }) => setSelecionados(ids)}
  onMove={({ ids, delta }) => mover(ids, delta)}
  onPlace={({ ponto }) => inserirPeca(ponto)}
  onConnect={({ origem, destino }) => ligar(origem, destino)}
  onDelete={({ ids }) => apagar(ids)}
  onCursor={({ ponto, snap }) => mostrarIndicador(ponto, snap)}
/>`;

function BotaoFerramenta({
  ativo,
  onClick,
  icone,
  children,
  titulo,
}: {
  ativo: boolean;
  onClick: () => void;
  icone: NomeIcone;
  children: React.ReactNode;
  titulo: string;
}) {
  return (
    <button
      type="button"
      title={titulo}
      aria-pressed={ativo}
      onClick={onClick}
      className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2 text-[11.5px] transition-colors ${
        ativo
          ? "border-acento bg-acento text-white"
          : "border-linha bg-painel text-texto-2 hover:border-acento-borda hover:bg-acento-suave hover:text-acento"
      }`}
    >
      <Icone nome={icone} tamanho={13} />
      {children}
    </button>
  );
}

function BotaoToggle({ ativo, onClick, children, titulo }: { ativo: boolean; onClick: () => void; children: React.ReactNode; titulo: string }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-pressed={ativo}
      onClick={onClick}
      className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2 font-mono text-[10.5px] font-semibold tracking-wide transition-colors ${
        ativo ? "border-acento-borda bg-acento-suave text-acento" : "border-linha bg-painel text-texto-3 hover:text-texto"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ativo ? "bg-acento" : "bg-linha-forte"}`} />
      {children}
    </button>
  );
}

export function Canvas2D({ tema }: PropsPagina) {
  const [entidades, setEntidades] = useState<EntidadeHidraulica2D[]>(redeInicial);
  const [ferramenta, setFerramenta] = useState<Ferramenta2D>("selecionar");
  const [tipoColocar, setTipoColocar] = useState<TipoColocavel>("no");
  const [grade, setGrade] = useState(true);
  const [trace, setTrace] = useState(true);
  const [snap, setSnap] = useState(true);
  const [selecao, setSelecao] = useState<string[]>([]);
  const [referencia, setReferencia] = useState<Ponto2D | null>({ x: 4, y: 5 });
  const [versao, setVersao] = useState(0);
  const seq = useRef(1);

  const arenaRef = useRef<HTMLDivElement>(null);
  const camRef = useRef({ cx: 11, cy: 5, escala: 40 });
  const panRef = useRef<{ pointerId: number; x: number; y: number; cx: number; cy: number } | null>(null);
  const espacoRef = useRef(false);
  const ativaRef = useRef(false);
  const coordsRef = useRef<HTMLSpanElement>(null);
  const snapRef = useRef<HTMLSpanElement>(null);

  const renderer = useMemo<Renderer2D<EntidadeHidraulica2D>>(() => {
    if (snap) return rendererHidraulica2D;
    return {
      ...rendererHidraulica2D,
      pontosSnap: () => [],
      segmentos: () => [],
    };
  }, [snap]);

  const indice = useMemo(() => {
    const idx = new IndiceEspacial<EntidadeHidraulica2D>();
    idx.inserirLote(entidades.map((item) => ({ item, bbox: rendererHidraulica2D.bbox(item) })));
    return idx;
  }, [entidades]);

  const entidadesRef = useRef(entidades);
  entidadesRef.current = entidades;
  const rendererRef = useRef(renderer);
  rendererRef.current = renderer;
  const indiceRef = useRef(indice);
  indiceRef.current = indice;
  const ferramentaRef = useRef(ferramenta);
  ferramentaRef.current = ferramenta;
  const gradeRef = useRef(grade);
  gradeRef.current = grade;
  const traceRef = useRef(trace);
  traceRef.current = trace;
  const referenciaRef = useRef(referencia);
  referenciaRef.current = referencia;

  const enquadrar = useCallback((lista: EntidadeHidraulica2D[]) => {
    const el = arenaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || 800));
    const h = Math.max(1, Math.round(rect.height || 600));
    if (!lista.length) {
      camRef.current = { cx: 11, cy: 5, escala: 40 };
      return;
    }
    const pontos: Ponto2D[] = [];
    for (const entidade of lista) {
      const b = rendererHidraulica2D.bbox(entidade);
      pontos.push({ x: b.minX, y: b.minY }, { x: b.maxX, y: b.maxY });
    }
    const caixa = bboxDePontos(pontos);
    const largura = Math.max(caixa.maxX - caixa.minX, 1e-6);
    const altura = Math.max(caixa.maxY - caixa.minY, 1e-6);
    const escala = clamp(Math.min((w - 88) / largura, (h - 88) / altura), ESCALA_MIN, ESCALA_MAX);
    camRef.current = { cx: (caixa.minX + caixa.maxX) / 2, cy: (caixa.minY + caixa.maxY) / 2, escala };
  }, []);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => enquadrar(entidadesRef.current));
    return () => window.cancelAnimationFrame(id);
  }, [versao, enquadrar]);

  // Espelha a câmera do Canvas2DInfinito (roda, pan e F) para o indicador em tempo real.
  useEffect(() => {
    const el = arenaRef.current;
    if (!el) return;

    const aoRoda = (ev: WheelEvent) => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || 800));
      const h = Math.max(1, Math.round(rect.height || 600));
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const v = camRef.current;
      const atual = clamp(v.escala, ESCALA_MIN, ESCALA_MAX);
      const fator = ev.deltaY < 0 ? 1.15 : 1 / 1.15;
      const nova = clamp(atual * fator, ESCALA_MIN, ESCALA_MAX);
      if (!Number.isFinite(nova) || nova === atual) return;
      const vista: Vista2D = { cx: v.cx, cy: v.cy, escala: atual, largura: w, altura: h };
      const antes = paraMundo(vista, px, py);
      camRef.current = { cx: antes.x - (px - w / 2) / nova, cy: antes.y + (py - h / 2) / nova, escala: nova };
    };

    el.addEventListener("wheel", aoRoda, { passive: false, capture: true });
    return () => el.removeEventListener("wheel", aoRoda, true);
  }, []);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.tagName === "SELECT")) return;
      if (e.key === " ") espacoRef.current = true;
      if (e.key.toLowerCase() === "f" && ativaRef.current && !e.ctrlKey && !e.metaKey && !e.altKey) {
        enquadrar(entidadesRef.current);
      }
    };
    const aoSoltar = (e: KeyboardEvent) => {
      if (e.key === " ") espacoRef.current = false;
    };
    const aoPressionar = (e: PointerEvent) => {
      ativaRef.current = !!arenaRef.current?.contains(e.target as Node);
    };
    window.addEventListener("keydown", aoTeclar);
    window.addEventListener("keyup", aoSoltar);
    window.addEventListener("pointerdown", aoPressionar, true);
    return () => {
      window.removeEventListener("keydown", aoTeclar);
      window.removeEventListener("keyup", aoSoltar);
      window.removeEventListener("pointerdown", aoPressionar, true);
    };
  }, [enquadrar]);

  function atualizarIndicador(clientX: number, clientY: number) {
    const el = arenaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || 800));
    const h = Math.max(1, Math.round(rect.height || 600));
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    if (px < 0 || py < 0 || px > w || py > h) return;

    const v = camRef.current;
    const vista: Vista2D = { cx: v.cx, cy: v.cy, escala: v.escala, largura: w, altura: h };
    const bruto = paraMundo(vista, px, py);
    const f = ferramentaRef.current;
    let ponto = bruto;
    let rotulo = "livre";

    if (f === "colocar" || f === "ligar") {
      const gradeAtual = gradeRef.current ? calcularGrade2D(vista) : null;
      const ctx: ContextoInteracao2D<EntidadeHidraulica2D> = {
        renderer: rendererRef.current,
        entidades: entidadesRef.current,
        indice: indiceRef.current,
        tolerancia: 10 / Math.max(vista.escala, ESCALA_MIN),
        passoGrade: gradeAtual?.passo,
        rastreamento: true,
        incrementoPolar: 15,
        toleranciaAngular: 3,
        limiarArrasto: 4 / Math.max(vista.escala, ESCALA_MIN),
        referencia: traceRef.current ? referenciaRef.current : null,
      };
      const resol = resolverPonto2D(bruto, ctx, { origem: f === "colocar" ? (ctx.referencia ?? null) : null });
      ponto = resol.ponto;
      if (resol.snap) rotulo = ROTULO_SNAP[resol.snap.tipo];
      else if (resol.trace && resol.trace.tipo !== "livre") rotulo = resol.trace.tipo === "ortogonal" ? "trace orto" : "trace polar";
      else rotulo = gradeRef.current ? "grade" : "livre";
    }

    if (coordsRef.current) coordsRef.current.textContent = `x ${fmtCoord(ponto.x)}  y ${fmtCoord(ponto.y)}`;
    if (snapRef.current) snapRef.current.textContent = rotulo;
  }

  function aoPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button === 1 || (e.button === 0 && espacoRef.current)) {
      const v = camRef.current;
      panRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, cx: v.cx, cy: v.cy };
    }
  }

  function aoPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const pan = panRef.current;
    if (pan && pan.pointerId === e.pointerId) {
      const escala = camRef.current.escala;
      camRef.current = {
        cx: pan.cx - (e.clientX - pan.x) / escala,
        cy: pan.cy + (e.clientY - pan.y) / escala,
        escala,
      };
    }
    atualizarIndicador(e.clientX, e.clientY);
  }

  function aoPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (panRef.current?.pointerId === e.pointerId) panRef.current = null;
  }

  function aoPointerCancel(e: ReactPointerEvent<HTMLDivElement>) {
    if (panRef.current?.pointerId === e.pointerId) panRef.current = null;
  }

  function aoPointerLeave() {
    if (coordsRef.current) coordsRef.current.textContent = "x —  y —";
    if (snapRef.current) snapRef.current.textContent = "—";
  }

  const aoMove = ({ ids, delta }: { ids: string[]; delta: Ponto2D }) => {
    setEntidades((lista) => lista.map((entidade) => (ids.includes(entidade.id) ? moverEntidade(entidade, delta) : entidade)));
  };

  const aoPlace = ({ ponto }: { ponto: Ponto2D }) => {
    const n = seq.current++;
    const peca = PECAS.find((p) => p.valor === tipoColocar) ?? PECAS[0];
    const id = `c-${n}`;
    const nome = `${peca.prefixo}-${100 + n}`;
    setEntidades((lista) => [...lista, criarEntidade(tipoColocar, id, nome, ponto)]);
    setReferencia(ponto);
    setSelecao([]);
  };

  const aoConnect = ({ origem, destino }: { origem: Ponto2D; destino: Ponto2D }) => {
    const n = seq.current++;
    setEntidades((lista) => [
      ...lista,
      { id: `t-${n}`, tipo: "tubulacao", a: origem, b: destino, dn: 150, pressao: 24, vazao: 16 },
    ]);
    setSelecao([]);
  };

  const aoSelect = ({ ids }: { ids: string[] }) => setSelecao(ids);

  const aoDelete = ({ ids }: { ids: string[] }) => {
    setEntidades((lista) => lista.filter((entidade) => !ids.includes(entidade.id)));
    setSelecao((atual) => atual.filter((id) => !ids.includes(id)));
  };

  const aoCursor = ({ ponto }: { ponto: Ponto2D }) => {
    if (ferramentaRef.current === "colocar") setReferencia(ponto);
  };

  function reiniciar() {
    seq.current = 1;
    setEntidades(redeInicial());
    setSelecao([]);
    setReferencia({ x: 4, y: 5 });
    setVersao((v) => v + 1);
  }

  const dicaFerramenta = FERRAMENTAS.find((f) => f.valor === ferramenta)?.dica ?? "";

  return (
    <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Engenharia · Canvas 2D Infinito"
        titulo="Rede hidráulica em canvas infinito"
        resumo="Playground vivo usando Canvas2DInfinito + rendererHidraulica2D: reservatório, bomba, válvula, nós e tubulações com DN, pressão e vazão. Troque de ferramenta, insira peças, ligue tubulações, mova entidades e acompanhe coordenada e snap em tempo real."
      />

      <div className="mt-8">
        <BlocoDemo
          titulo="Playground hidráulico"
          descricao="Selecionar, mover, colocar e ligar com trace e snap. Alternar GRADE (ímã da grade adaptativa), TRACE (guias a partir da última peça) e SNAP (nós, meios, interseções e perpendicular) muda o comportamento na hora."
          codigo={CODIGO_CANVAS}
          previewClassName=""
        >
          <div className="border-b border-linha bg-painel">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {FERRAMENTAS.map((f) => (
                  <BotaoFerramenta
                    key={f.valor}
                    ativo={ferramenta === f.valor}
                    onClick={() => setFerramenta(f.valor)}
                    icone={f.icone}
                    titulo={f.dica}
                  >
                    {f.rotulo}
                  </BotaoFerramenta>
                ))}
              </div>

              {ferramenta === "colocar" && (
                <div className="flex flex-wrap items-center gap-1.5 sm:border-l sm:border-linha sm:pl-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-texto-3">Peça</span>
                  {PECAS.map((p) => (
                    <BotaoFerramenta
                      key={p.valor}
                      ativo={tipoColocar === p.valor}
                      onClick={() => setTipoColocar(p.valor)}
                      icone={p.icone}
                      titulo={`Colocar ${p.rotulo.toLowerCase()} no desenho`}
                    >
                      {p.rotulo}
                    </BotaoFerramenta>
                  ))}
                </div>
              )}

              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                <BotaoToggle ativo={grade} onClick={() => setGrade((v) => !v)} titulo="Ímã de grade adaptativa">
                  GRADE
                </BotaoToggle>
                <BotaoToggle ativo={trace} onClick={() => setTrace((v) => !v)} titulo="Guias de trace a partir da última peça">
                  TRACE
                </BotaoToggle>
                <BotaoToggle ativo={snap} onClick={() => setSnap((v) => !v)} titulo="Captura em nós, meios, interseções e perpendicular">
                  SNAP
                </BotaoToggle>
                <Botao icone="zoomTudo" onClick={reiniciar}>
                  Rede inicial
                </Botao>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-linha bg-painel-2 px-3 py-1 font-mono text-[10.5px] text-texto-3">
              <span>{dicaFerramenta}</span>
              <span className="hidden sm:inline">Espaço+arraste: mover vista · roda: zoom · F: enquadrar · Esc cancela · Delete apaga</span>
            </div>
          </div>

          <div
            ref={arenaRef}
            className="relative h-[480px] w-full overflow-hidden sm:h-[560px]"
            onPointerDown={aoPointerDown}
            onPointerMove={aoPointerMove}
            onPointerUp={aoPointerUp}
            onPointerCancel={aoPointerCancel}
            onPointerLeave={aoPointerLeave}
          >
            <Canvas2DInfinito
              key={versao}
              entidades={entidades}
              renderer={renderer}
              ferramenta={ferramenta}
              tema={tema}
              passoGrade={grade ? undefined : null}
              referencia={trace ? referencia : null}
              onMove={aoMove}
              onPlace={aoPlace}
              onConnect={aoConnect}
              onSelect={aoSelect}
              onDelete={aoDelete}
              onCursor={aoCursor}
            />
            <div className="pointer-events-none absolute right-2 top-2 z-10 flex items-center gap-2 rounded-md border border-linha bg-painel/95 px-2 py-1 font-mono text-[11px] text-texto-2 shadow-[0_1px_2px_rgb(0_0_0/0.08)]">
              <span ref={coordsRef}>x —  y —</span>
              <span className="text-texto-3">·</span>
              <span className="text-texto-3">snap</span>
              <span ref={snapRef} className="min-w-[4.5rem] font-semibold text-acento">—</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-linha bg-painel px-3 py-1.5 font-mono text-[11px] text-texto-2">
            <span>{entidades.length} entidades</span>
            <span>seleção: {selecao.length ? selecao.join(", ") : "—"}</span>
            <span>{ferramenta === "colocar" ? `peça: ${tipoColocar}` : `ferramenta: ${ferramenta}`}</span>
            <span className="ml-auto hidden md:inline">
              grade {grade ? "on" : "off"} · trace {trace ? "on" : "off"} · snap {snap ? "on" : "off"}
            </span>
          </div>
        </BlocoDemo>
      </div>
    </article>
  );
}

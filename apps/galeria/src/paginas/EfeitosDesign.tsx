import { useEffect, useState } from "react";
import { Icone, type NomeIcone } from "@craft/ui/core";
import {
  AnimatedBeam,
  AuroraBackground,
  BorderBeam,
  DockMacOS,
  MagneticButton,
  MorphingDialog,
  OrbitingBadges,
  ShimmerButton,
  TiltCard,
  type IntensidadeAurora,
  type VarianteMagnetic,
} from "@craft/ui/marketing";
import { CraftMotionProvider } from "@craft/ui/motion";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

function useControleMotionReduzido() {
  const [reduzido, setReduzido] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const raiz = document.documentElement;
    if (!reduzido) return;
    raiz.dataset.motion = "reduzido";
    return () => {
      if (raiz.dataset.motion === "reduzido") delete raiz.dataset.motion;
    };
  }, [reduzido]);

  return [reduzido, setReduzido] as const;
}

const INTENSIDADES: IntensidadeAurora[] = ["suave", "media", "vibrante"];
const VARIANTES: VarianteMagnetic[] = ["primario", "secundario", "vidro"];
const ANGULOS = [6, 12, 18] as const;

const CHIP_BASE =
  "inline-flex h-7 items-center rounded-md border px-2.5 text-[11.5px] transition-colors motion-reduce:transition-none";

function classeChip(ativo: boolean) {
  return `${CHIP_BASE} ${
    ativo
      ? "border-acento bg-acento-suave font-semibold text-acento"
      : "border-linha bg-painel text-texto-2 hover:border-acento-borda"
  }`;
}

const DOCK_ITENS: { id: string; rotulo: string; icone: NomeIcone }[] = [
  { id: "projetos", rotulo: "Projetos", icone: "projetos" },
  { id: "assistente", rotulo: "Copiloto IA", icone: "assistente" },
  { id: "graficos", rotulo: "Gráficos", icone: "grafico" },
  { id: "camadas", rotulo: "Camadas", icone: "camadas" },
  { id: "config", rotulo: "Ajustes", icone: "config" },
  { id: "marketing", rotulo: "Marketing", icone: "simbolo" },
];

const BEAM_CENTRO = { rotulo: "@craft/ui", subtitulo: "6 entrypoints" };
const BEAM_ESQUERDA = [
  { id: "core", rotulo: "Core", tag: "Base UI" },
  { id: "motion", rotulo: "Motion", tag: "Animação" },
  { id: "app", rotulo: "App", tag: "SaaS & IA" },
];
const BEAM_DIREITA = [
  { id: "marketing", rotulo: "Marketing", tag: "Landing" },
  { id: "engineering", rotulo: "Engenharia", tag: "Workbench" },
  { id: "viewport", rotulo: "Viewport", tag: "3D" },
];

const DETALHE_CAMADA: Record<string, string> = {
  core: "Primitivas acessíveis, ícones de traço único, campos de formulário e provedores de comando.",
  motion: "CraftMotionProvider, NumeroAnimado, indicadores animados e transições funcionais com fallback em movimento reduzido.",
  app: "AppShell, SidebarNav, StatCard, Dropzone, Stepper, PromptComposer e demais padrões de SaaS e IA.",
  marketing: "HeroTecnico, BentoGrid, Marquee, planos e os 9 efeitos de Design Engineering deste playground.",
  engineering: "Ribbon, PaletaComandos, docks redimensionáveis, árvores, propriedades e tabelas de dados densas.",
  viewport: "Viewport 3D com iluminação PBR, sombras suaves, ViewCube, planos de trabalho e gizmos.",
};

const CARTOES_TILT: { id: string; icone: NomeIcone; titulo: string; texto: string }[] = [
  {
    id: "tokens",
    icone: "camadas",
    titulo: "Tokens em camadas",
    texto: "Cada disciplina e produto injeta variáveis --cr-* em OKLCH sem alterar o componente.",
  },
  {
    id: "motion",
    icone: "processar",
    titulo: "Movimento funcional",
    texto: "Durações padronizadas e fallback estático imediato quando data-motion é reduzido.",
  },
  {
    id: "profundidade",
    icone: "vista3d",
    titulo: "Profundidade 3D",
    texto: "Perspectiva real com reflexo especular que acompanha o ponteiro em tempo real.",
  },
];

const ORBITA_INTERNO = ["React 19", "TypeScript", "Tailwind 4"];
const ORBITA_EXTERNO = ["Base UI", "Motion", "Vitest", "OKLCH", "Three.js", "Vite"];

function DemoAuroraBorder() {
  const [intensidade, setIntensidade] = useState<IntensidadeAurora>("media");
  const [grade, setGrade] = useState(true);
  const [duracao, setDuracao] = useState(8);

  const codigo = `<div className="relative overflow-hidden rounded-2xl border border-linha">
  <AuroraBackground intensidade="${intensidade}" grade={${grade}} className="min-h-[240px]">
    <div className="flex min-h-[240px] items-center justify-center p-5 sm:p-8">
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-2xl border border-linha bg-painel/90 p-5 backdrop-blur-sm">
        <BorderBeam duracao={${duracao}} />
        <p className="font-semibold text-texto">AuroraBackground + BorderBeam</p>
      </div>
    </div>
  </AuroraBackground>
</div>`;

  return (
    <BlocoDemo
      titulo="AuroraBackground + BorderBeam"
      descricao="Ajuste ao vivo a intensidade da aurora, ligue ou desligue a grade e controle a duração do feixe que gira na borda do cartão."
      codigo={codigo}
      previewClassName=""
    >
      <div className="grid min-w-0 max-w-full gap-4 p-4 sm:p-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Intensidade da aurora">
            {INTENSIDADES.map((valor) => (
              <button
                key={valor}
                type="button"
                aria-pressed={intensidade === valor}
                onClick={() => setIntensidade(valor)}
                className={classeChip(intensidade === valor)}
              >
                {valor}
              </button>
            ))}
          </div>
          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-linha bg-painel px-2.5 text-[11.5px] text-texto-2">
            <input
              type="checkbox"
              checked={grade}
              onChange={(e) => setGrade(e.target.checked)}
              className="h-3.5 w-3.5 shrink-0 accent-[var(--cr-acento)]"
            />
            Grade
          </label>
          <label className="flex h-7 min-w-0 flex-1 basis-[200px] items-center gap-2 rounded-md border border-linha bg-painel px-2.5 text-[11.5px] text-texto-2">
            <span className="shrink-0">Duração BorderBeam</span>
            <input
              type="range"
              min={3}
              max={14}
              step={1}
              value={duracao}
              onChange={(e) => setDuracao(Number(e.target.value))}
              aria-label="Duração do BorderBeam em segundos"
              className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--cr-acento)]"
            />
            <span className="w-7 shrink-0 text-right font-mono text-[10.5px] tabular-nums text-acento">{duracao}s</span>
          </label>
        </div>
        <div className="relative min-w-0 max-w-full overflow-hidden rounded-2xl border border-linha">
          <AuroraBackground intensidade={intensidade} grade={grade} className="min-h-[240px]">
            <div className="flex min-h-[240px] items-center justify-center p-5 sm:p-8">
              <div className="relative min-w-0 w-full max-w-[420px] overflow-hidden rounded-2xl border border-linha bg-painel/90 p-5 backdrop-blur-sm">
                <BorderBeam duracao={duracao} />
                <div className="relative min-w-0">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-acento">Design Engineering</p>
                  <p className="mt-1.5 text-[16px] font-semibold tracking-[-0.01em] text-texto">
                    AuroraBackground + BorderBeam
                  </p>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-texto-2">
                    Intensidade <span className="font-mono text-acento">{intensidade}</span>, grade{" "}
                    {grade ? "ligada" : "desligada"} e feixe de borda girando a cada {duracao}s — tudo em tokens --cr-*.
                  </p>
                </div>
              </div>
            </div>
          </AuroraBackground>
        </div>
      </div>
    </BlocoDemo>
  );
}

function DemoMagneticShimmer() {
  const [variante, setVariante] = useState<VarianteMagnetic>("primario");
  const [cliques, setCliques] = useState(0);
  const [ultimo, setUltimo] = useState("");

  const registrar = (origem: string) => {
    setCliques((n) => n + 1);
    setUltimo(origem);
  };

  const codigo = `import { MagneticButton, ShimmerButton } from "@craft/ui/marketing";

<MagneticButton variante="${variante}" intensidade={16} onClick={…}>
  Atração magnética
</MagneticButton>

<ShimmerButton onClick={…}>Brilho especular</ShimmerButton>`;

  return (
    <BlocoDemo
      titulo="MagneticButton + ShimmerButton"
      descricao="Palco para testar a atração magnética nas três variantes e o brilho especular do ShimmerButton."
      codigo={codigo}
    >
      <div className="grid min-w-0 max-w-full gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">Variante</span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Variante do MagneticButton">
            {VARIANTES.map((valor) => (
              <button
                key={valor}
                type="button"
                aria-pressed={variante === valor}
                onClick={() => setVariante(valor)}
                className={classeChip(variante === valor)}
              >
                {valor}
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-h-[190px] min-w-0 max-w-full flex-wrap items-center justify-center gap-4 rounded-xl border border-linha bg-painel-2/60 p-5 sm:p-8">
          <MagneticButton variante={variante} intensidade={16} onClick={() => registrar("MagneticButton")}>
            <Icone nome="selecionar" tamanho={15} />
            Atração magnética
          </MagneticButton>
          <ShimmerButton onClick={() => registrar("ShimmerButton")}>
            <Icone nome="simbolo" tamanho={15} />
            Brilho especular
          </ShimmerButton>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 text-[11.5px] text-texto-2">
          <span className="rounded-full border border-linha bg-painel px-2.5 py-1">
            Cliques: <span className="font-mono font-semibold text-acento">{cliques}</span>
          </span>
          <span className="inline-block min-w-0 max-w-full truncate rounded-full border border-linha bg-painel px-2.5 py-1">
            Último: {ultimo || "mova o ponteiro e clique em um botão"}
          </span>
        </div>
      </div>
    </BlocoDemo>
  );
}

function DemoDock() {
  const [ativo, setAtivo] = useState<string>(DOCK_ITENS[0].id);
  const [ultimo, setUltimo] = useState<string>(DOCK_ITENS[0].rotulo);

  const rotuloAtivo = DOCK_ITENS.find((item) => item.id === ativo)?.rotulo ?? "";

  const itens = DOCK_ITENS.map((item) => ({
    id: item.id,
    rotulo: item.rotulo,
    icone: <Icone nome={item.icone} tamanho={18} />,
    ativo: item.id === ativo,
    onClick: () => {
      setAtivo(item.id);
      setUltimo(item.rotulo);
    },
  }));

  const codigo = `import { DockMacOS } from "@craft/ui/marketing";
import { Icone } from "@craft/ui/core";

<DockMacOS
  rotulo="Dock da plataforma"
  itens={ITENS.map((item) => ({
    id: item.id,
    rotulo: item.rotulo,
    icone: <Icone nome={item.icone} tamanho={18} />,
    ativo: item.id === "${ativo}",
    onClick: () => setAtivo(item.id),
  }))}
/>`;

  return (
    <BlocoDemo
      titulo="DockMacOS"
      descricao="Barra estilo macOS com ampliação por proximidade do ponteiro, tooltip por item e estado ativo controlado ao vivo."
      codigo={codigo}
    >
      <div className="grid min-w-0 max-w-full gap-4">
        <div className="min-w-0 max-w-full overflow-x-auto px-0.5 pt-10">
          <div className="flex w-max min-w-full justify-center">
            <DockMacOS rotulo="Dock da plataforma" itens={itens} />
          </div>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center justify-center gap-2 text-[11.5px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-acento-borda bg-acento-suave px-2.5 py-1 font-medium text-acento">
            <Icone nome="ok" tamanho={12} /> Ativo: {rotuloAtivo}
          </span>
          <span className="rounded-full border border-linha bg-painel px-2.5 py-1 text-texto-2">
            Último clique: {ultimo}
          </span>
        </div>
      </div>
    </BlocoDemo>
  );
}

function DemoTilt() {
  const [angulo, setAngulo] = useState<number>(12);

  const codigo = `import { TiltCard } from "@craft/ui/marketing";

<TiltCard anguloMax={${angulo}} brilho className="min-h-[156px]">
  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-acento-borda bg-acento-suave text-acento">
    <Icone nome="camadas" tamanho={17} />
  </span>
  <p className="mt-3 text-[13.5px] font-semibold text-texto">Tokens em camadas</p>
  <p className="mt-1 text-[12px] leading-relaxed text-texto-2">…</p>
</TiltCard>`;

  return (
    <BlocoDemo
      titulo="TiltCard 3D"
      descricao="Três cartões inclinam em perspectiva com reflexo especular. Escolha o ângulo máximo e compare a intensidade do tilt."
      codigo={codigo}
    >
      <div className="grid min-w-0 max-w-full gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">
            Ângulo máximo
          </span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Ângulo máximo do TiltCard">
            {ANGULOS.map((valor) => (
              <button
                key={valor}
                type="button"
                aria-pressed={angulo === valor}
                onClick={() => setAngulo(valor)}
                className={classeChip(angulo === valor)}
              >
                {valor}°
              </button>
            ))}
          </div>
          <span className="ml-auto font-mono text-[10.5px] text-texto-3">inclinação máx. {angulo}° por eixo</span>
        </div>
        <div className="grid min-w-0 gap-4 md:grid-cols-3">
          {CARTOES_TILT.map((c) => (
            <TiltCard key={c.id} anguloMax={angulo} brilho className="min-h-[156px]">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-acento-borda bg-acento-suave text-acento">
                <Icone nome={c.icone} tamanho={17} />
              </span>
              <p className="mt-3 text-[13.5px] font-semibold text-texto">{c.titulo}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-texto-2">{c.texto}</p>
            </TiltCard>
          ))}
        </div>
      </div>
    </BlocoDemo>
  );
}

function DemoBeam() {
  const [camada, setCamada] = useState("core");
  const todas = [...BEAM_ESQUERDA, ...BEAM_DIREITA];
  const selecionada = todas.find((no) => no.id === camada);
  const detalhe = DETALHE_CAMADA[camada] ?? "";

  const codigo = `import { AnimatedBeam } from "@craft/ui/marketing";

<AnimatedBeam
  centro={{ rotulo: "@craft/ui", subtitulo: "6 entrypoints" }}
  esquerda={[
    { id: "core", rotulo: "Core", tag: "Base UI" },
    { id: "motion", rotulo: "Motion", tag: "Animação" },
    { id: "app", rotulo: "App", tag: "SaaS & IA" },
  ]}
  direita={[
    { id: "marketing", rotulo: "Marketing", tag: "Landing" },
    { id: "engineering", rotulo: "Engenharia", tag: "Workbench" },
    { id: "viewport", rotulo: "Viewport", tag: "3D" },
  ]}
/>`;

  return (
    <BlocoDemo
      titulo="AnimatedBeam"
      descricao="Diagrama de arquitetura com feixes Bézier animados ligando @craft/ui aos 6 entrypoints. Clique em uma camada para inspecioná-la."
      codigo={codigo}
    >
      <div className="grid min-w-0 max-w-full gap-4">
        <AnimatedBeam centro={BEAM_CENTRO} esquerda={BEAM_ESQUERDA} direita={BEAM_DIREITA} />
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5" role="group" aria-label="Inspecionar camada conectada">
          {todas.map((no) => (
            <button
              key={no.id}
              type="button"
              aria-pressed={camada === no.id}
              onClick={() => setCamada(no.id)}
              className={classeChip(camada === no.id)}
            >
              {no.rotulo}
            </button>
          ))}
        </div>
        <p className="min-w-0 max-w-full rounded-lg border border-linha bg-painel px-3 py-2 text-[12px] leading-relaxed text-texto-2">
          <span className="font-semibold text-texto">{selecionada?.rotulo}:</span> {detalhe}
        </p>
      </div>
    </BlocoDemo>
  );
}

function DemoOrbita() {
  const codigo = `import { OrbitingBadges } from "@craft/ui/marketing";

<OrbitingBadges
  centro={<span>@craft/ui</span>}
  interno={["React 19", "TypeScript", "Tailwind 4"]}
  externo={["Base UI", "Motion", "Vitest", "OKLCH", "Three.js", "Vite"]}
/>`;

  return (
    <BlocoDemo
      titulo="OrbitingBadges"
      descricao="Anéis concêntricos em contra-rotação com a stack real da plataforma; os badges mantêm o texto sempre na horizontal."
      codigo={codigo}
    >
      <div className="flex min-w-0 max-w-full flex-col items-center gap-4">
        <OrbitingBadges
          centro={<span>@craft/ui</span>}
          interno={ORBITA_INTERNO}
          externo={ORBITA_EXTERNO}
        />
        <p className="min-w-0 max-w-full text-center text-[12px] leading-relaxed text-texto-2">
          Anel <span className="font-medium text-texto">interno</span>: base técnica. Anel{" "}
          <span className="font-medium text-texto">externo</span>: ferramentas do ecossistema.
        </p>
      </div>
    </BlocoDemo>
  );
}

function DemoMorphingDialog() {
  const codigo = `import { MorphingDialog } from "@craft/ui/marketing";

<MorphingDialog
  titulo="BorderBeam + AuroraBackground"
  subtitulo="Camada marketing · efeitos de atmosfera"
  tag="Design Engineering"
  resumo="…"
  detalhe={<ul><li>…</li></ul>}
/>`;

  return (
    <BlocoDemo
      titulo="MorphingDialog"
      descricao="Cartões que expandem para diálogos modais com backdrop blur, foco devolvido ao gatilho e fechamento por Escape, clique fora ou botão Fechar."
      codigo={codigo}
    >
      <div className="grid min-w-0 max-w-full gap-4 md:grid-cols-2">
        <MorphingDialog
          titulo="BorderBeam + AuroraBackground"
          subtitulo="Camada marketing · efeitos de atmosfera"
          tag="Design Engineering"
          resumo="Borda com feixe rotativo e fundo aurora com grade radial; ambos desligam automaticamente em movimento reduzido."
          detalhe={
            <ul className="list-inside list-disc space-y-1">
              <li>
                <strong>BorderBeam</strong> aceita duração, atraso, tamanho e espessura configuráveis.
              </li>
              <li>
                <strong>AuroraBackground</strong> tem três intensidades (suave, media, vibrante) e grade opcional.
              </li>
              <li>Todo o gradiente usa color-mix em OKLCH sobre os tokens --cr-acento e --cr-contexto.</li>
            </ul>
          }
        />
        <MorphingDialog
          titulo="MorphingDialog"
          subtitulo="Backdrop blur · foco gerenciado · Escape"
          tag="Acessibilidade"
          resumo="Cartão que expande para um diálogo modal com backdrop desfocado, foco devolvido ao gatilho e fechamento por Escape ou clique fora."
          detalhe={
            <ul className="list-inside list-disc space-y-1">
              <li>role="dialog", aria-modal="true", aria-labelledby e aria-describedby.</li>
              <li>O foco move para o painel ao abrir e volta ao gatilho ao fechar.</li>
              <li>Em data-motion="reduzido" a animação de entrada é removida.</li>
            </ul>
          }
        />
      </div>
    </BlocoDemo>
  );
}

export function EfeitosDesign() {
  const [reduzido, setReduzido] = useControleMotionReduzido();

  return (
    <CraftMotionProvider>
      <article className="mx-auto w-full min-w-0 max-w-[1180px] overflow-x-clip px-4 py-8 sm:px-8 sm:py-10">
        <CabecalhoPagina
          sobretitulo="Produto · Efeitos & Design Engineering"
          titulo="Playground dos 9 efeitos de Design Engineering"
          resumo="AuroraBackground, BorderBeam, MagneticButton, ShimmerButton, DockMacOS, TiltCard, AnimatedBeam, OrbitingBadges e MorphingDialog — todos interativos e com código de uso copiável. Ative o movimento reduzido no topo para conferir o fallback acessível ao vivo."
          complemento={
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
              <label className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-linha bg-painel px-3 py-1.5 text-[12px] text-texto-2">
                <input
                  type="checkbox"
                  checked={reduzido}
                  onChange={(e) => setReduzido(e.target.checked)}
                  className="h-3.5 w-3.5 shrink-0 accent-[var(--cr-acento)]"
                />
                <span className="min-w-0">
                  Movimento reduzido{" "}
                  <span className="font-mono text-[10.5px] text-texto-3">data-motion="reduzido"</span>
                </span>
              </label>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
                  reduzido
                    ? "border-acento-borda bg-acento-suave text-acento"
                    : "border-linha bg-painel text-texto-3"
                }`}
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
                {reduzido ? "movimento reduzido ativo" : "movimento normal"}
              </span>
            </div>
          }
        />
        <div className="mt-8 min-w-0 max-w-full space-y-8 overflow-x-clip">
          <DemoAuroraBorder />
          <DemoMagneticShimmer />
          <DemoDock />
          <DemoTilt />
          <DemoBeam />
          <DemoOrbita />
          <DemoMorphingDialog />
        </div>
      </article>
    </CraftMotionProvider>
  );
}

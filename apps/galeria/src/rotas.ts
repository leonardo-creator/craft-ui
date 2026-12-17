import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { Disciplina, NomeIcone } from "@craft/ui";

export type Tema = "claro" | "escuro";

export interface PropsPagina {
  tema: Tema;
  disciplina: Disciplina;
  definirTema: (tema: Tema) => void;
  definirDisciplina: (disciplina: Disciplina) => void;
  ir: (id: string) => void;
}

export interface Rota {
  id: string;
  titulo: string;
  grupo: string;
  icone: NomeIcone;
  descricao: string;
  componentes?: string[];
  Componente: LazyExoticComponent<ComponentType<PropsPagina>>;
}

/** Carrega uma página exportada por nome só quando ela é aberta. */
function pagina<M>(carregar: () => Promise<M>, nome: keyof M) {
  return lazy(async () => ({ default: (await carregar())[nome] as unknown as ComponentType<PropsPagina> }));
}

export const GRUPOS = ["Visão geral", "Core & Motion", "Produto & Marketing", "Engenharia"] as const;

export const ROTAS: Rota[] = [
  {
    id: "inicio",
    titulo: "Início",
    grupo: "Visão geral",
    icone: "grade",
    descricao: "Visão geral da Plataforma Universal @craft/ui v2.4 com tema, disciplina, densidade e prévia viva imediata.",
    Componente: pagina(() => import("./paginas/Inicio"), "Inicio"),
  },
  {
    id: "catalogo",
    titulo: "Catálogo Completo (120)",
    grupo: "Visão geral",
    icone: "projetos",
    descricao:
      "Explorador vivo dos 120 componentes reais do @craft/ui em 6 entrypoints, com busca instantânea, filtros por camada e código de uso copiável.",
    componentes: ["Icone", "EstadoVazio"],
    Componente: pagina(() => import("./paginas/CatalogoUniversal"), "CatalogoUniversal"),
  },
  {
    id: "fundacao",
    titulo: "Fundação",
    grupo: "Core & Motion",
    icone: "camadas",
    descricao: "Tokens --cr-*, paleta das 7 disciplinas, tipografia Inter + JetBrains Mono e ícones de traço único.",
    componentes: ["METADADOS_DISCIPLINAS", "aplicarTema", "Icone"],
    Componente: pagina(() => import("./paginas/Fundacao"), "Fundacao"),
  },
  {
    id: "controles",
    titulo: "Controles & Formulários",
    grupo: "Core & Motion",
    icone: "config",
    descricao: "InputEngenharia, Campo, Botao, Selecao, Alternar, Segmentado, Dialogo e Avisos — cada bloco interativo com código para copiar.",
    componentes: ["InputEngenharia", "Campo", "Botao", "Selecao", "Alternar", "Segmentado", "Dialogo", "Avisos"],
    Componente: pagina(() => import("./paginas/Controles"), "Controles"),
  },
  {
    id: "primitivas",
    titulo: "Primitivas Base UI",
    grupo: "Core & Motion",
    icone: "selecionar",
    descricao:
      "Popover, Tooltip, Select, Combobox simples e multi/facetado, ContextMenu, MenuDropdown, Tabs e CampoTexto/AreaTexto com field-sizing: content.",
    componentes: [
      "Popover",
      "Tooltip",
      "ProvedorTooltip",
      "Select",
      "Combobox",
      "ContextMenu",
      "MenuDropdown",
      "Tabs",
      "CampoTexto",
      "AreaTexto",
    ],
    Componente: pagina(() => import("./paginas/PrimitivasCore"), "PrimitivasCore"),
  },
  {
    id: "motion",
    titulo: "Motion & Micro-interações",
    grupo: "Core & Motion",
    icone: "processar",
    descricao:
      "CraftMotionProvider, NumeroAnimado com incremento ao vivo, IndicadorAbaDeslizante, InputEngenharia com scrubbing, PaletaComandos com CommandStack e toggle de movimento reduzido.",
    componentes: [
      "CraftMotionProvider",
      "NumeroAnimado",
      "IndicadorAbaDeslizante",
      "InputEngenharia",
      "PaletaComandos",
      "CommandStack",
    ],
    Componente: pagina(() => import("./paginas/MotionInteracoes"), "MotionInteracoes"),
  },
  {
    id: "app",
    titulo: "App / SaaS & IA",
    grupo: "Produto & Marketing",
    icone: "projetos",
    descricao:
      "AppShell/SidebarNav em miniatura, StatCard com KPIs e loading, BarraAcoesFlutuante por seleção, Editable, SegmentedControl, DateRangePicker/TimePicker, Dropzone, Stepper, BadgeOverflow e PromptComposer para apps com IA.",
    componentes: [
      "AppShell",
      "SidebarNav",
      "StatCard",
      "BarraAcoesFlutuante",
      "Editable",
      "SegmentedControl",
      "DateRangePicker",
      "TimePicker",
      "Dropzone",
      "Stepper",
      "BadgeOverflow",
      "PromptComposer",
    ],
    Componente: pagina(() => import("./paginas/ProdutoSaaS"), "ProdutoSaaS"),
  },
  {
    id: "marketing",
    titulo: "Marketing & Landing",
    grupo: "Produto & Marketing",
    icone: "simbolo",
    descricao:
      "HeroTecnico com TextEffect, BentoGrid/BentoCard, SpotlightCard, Marquee, MorphingCard, SecaoTransicao, GradePlanos e TabelaComparativa.",
    componentes: [
      "HeroTecnico",
      "TextEffect",
      "BentoGrid",
      "BentoCard",
      "SpotlightCard",
      "Marquee",
      "MorphingCard",
      "SecaoTransicao",
      "GradePlanos",
      "TabelaComparativa",
    ],
    Componente: pagina(() => import("./paginas/MarketingLanding"), "MarketingLanding"),
  },
  {
    id: "efeitos",
    titulo: "Efeitos & Design Eng.",
    grupo: "Produto & Marketing",
    icone: "simbolo",
    descricao:
      "Playground interativo dos 9 efeitos de Design Engineering: AuroraBackground, BorderBeam, MagneticButton, ShimmerButton, DockMacOS, TiltCard, AnimatedBeam, OrbitingBadges e MorphingDialog.",
    componentes: [
      "AuroraBackground",
      "BorderBeam",
      "MagneticButton",
      "ShimmerButton",
      "DockMacOS",
      "TiltCard",
      "AnimatedBeam",
      "OrbitingBadges",
      "MorphingDialog",
    ],
    Componente: pagina(() => import("./paginas/EfeitosDesign"), "EfeitosDesign"),
  },
  {
    id: "workbench",
    titulo: "Workbench",
    grupo: "Engenharia",
    icone: "grade",
    descricao: "Ribbon, barra de ferramentas, paleta de comandos Ctrl+K, docks redimensionáveis, árvore, propriedades e tabela de dados.",
    componentes: ["Ribbon", "BarraFerramentas", "PaletaComandos", "AreaTrabalho", "Arvore", "GradePropriedades", "TabelaDados"],
    Componente: pagina(() => import("./paginas/Workbench"), "Workbench"),
  },
  {
    id: "canvas2d",
    titulo: "Canvas 2D Infinito",
    grupo: "Engenharia",
    icone: "planta",
    descricao: "Playground vivo de rede hidráulica com zoom infinito, trace, snap, selecionar, mover, colocar e ligar.",
    componentes: ["Canvas2DInfinito", "rendererHidraulica2D"],
    Componente: pagina(() => import("./paginas/Canvas2D"), "Canvas2D"),
  },
  {
    id: "viewport3d",
    titulo: "Viewport 3D",
    grupo: "Engenharia",
    icone: "vista3d",
    descricao: "Cena hidráulica 3D com iluminação PBR, sombras suaves, ViewCube, modo Visualizar/Editar 3D, planos XY/XZ/YZ e gizmos.",
    componentes: ["Viewport3D", "CenaHidraulica3D", "ViewCube", "GizmoEdicao3D"],
    Componente: pagina(() => import("./paginas/Viewport3D"), "Viewport3DPag"),
  },
  {
    id: "graficos",
    titulo: "Gantt & Gráficos",
    grupo: "Engenharia",
    icone: "grafico",
    descricao: "Gantt com arrastar barras, redimensionar duração e caminho crítico; curvas XY, diagramas, perfil, rede e sparkline.",
    componentes: ["Gantt", "GraficoXY", "DiagramaBarra", "PerfilLongitudinal", "DiagramaNos", "Sparkline"],
    Componente: pagina(() => import("./paginas/Graficos"), "GraficosPag"),
  },
];

export const rotaPorId = (id: string) => ROTAS.find((r) => r.id === id);

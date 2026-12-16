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

export const GRUPOS = ["Visão geral", "Base", "Engenharia", "Dados"] as const;

export const ROTAS: Rota[] = [
  {
    id: "inicio",
    titulo: "Início",
    grupo: "Visão geral",
    icone: "grade",
    descricao: "Visão geral da biblioteca @craft/ui v2 com tema, disciplina e prévia viva imediata.",
    Componente: pagina(() => import("./paginas/Inicio"), "Inicio"),
  },
  {
    id: "fundacao",
    titulo: "Fundação",
    grupo: "Base",
    icone: "camadas",
    descricao: "Tokens --cr-*, paleta das 7 disciplinas, tipografia Inter + JetBrains Mono e ícones de traço único.",
    componentes: ["METADADOS_DISCIPLINAS", "aplicarTema", "Icone"],
    Componente: pagina(() => import("./paginas/Fundacao"), "Fundacao"),
  },
  {
    id: "controles",
    titulo: "Controles & Formulários",
    grupo: "Base",
    icone: "config",
    descricao: "InputEngenharia, Campo, Botao, Selecao, Alternar, Segmentado, Dialogo e Avisos — cada bloco interativo com código para copiar.",
    componentes: ["InputEngenharia", "Campo", "Botao", "Selecao", "Alternar", "Segmentado", "Dialogo", "Avisos"],
    Componente: pagina(() => import("./paginas/Controles"), "Controles"),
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
    grupo: "Dados",
    icone: "grafico",
    descricao: "Gantt com arrastar barras, redimensionar duração e caminho crítico; curvas XY, diagramas, perfil, rede e sparkline.",
    componentes: ["Gantt", "GraficoXY", "DiagramaBarra", "PerfilLongitudinal", "DiagramaNos", "Sparkline"],
    Componente: pagina(() => import("./paginas/Graficos"), "GraficosPag"),
  },
];

export const rotaPorId = (id: string) => ROTAS.find((r) => r.id === id);

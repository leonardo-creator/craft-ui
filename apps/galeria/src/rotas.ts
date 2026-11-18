import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { NomeIcone } from "@craft/ui";

export type Tema = "claro" | "escuro";
export interface PropsPagina {
  tema: Tema;
  ir: (id: string) => void;
}

export interface Rota {
  id: string;
  titulo: string;
  grupo: string;
  icone: NomeIcone;
  /** Uma frase curta para o cartão da página inicial. */
  descricao: string;
  /** Aparece como prancha na página inicial. */
  vitrine?: boolean;
  /** Peças do @craft/ui demonstradas (para contar no inventário). */
  componentes?: string[];
  Componente: LazyExoticComponent<ComponentType<PropsPagina>>;
}

/** Carrega uma página exportada por nome, só quando for aberta (o three.js não entra na página inicial). */
function pagina<M>(carregar: () => Promise<M>, nome: keyof M) {
  return lazy(async () => ({ default: (await carregar())[nome] as unknown as ComponentType<PropsPagina> }));
}

const basicos = () => import("./paginas/Basicos");
const editores = () => import("./paginas/Editores");
const web = () => import("./paginas/Web");

export const GRUPOS = ["Visão geral", "Desenho", "Comandos", "Estrutura de tela", "Dados", "Aplicações web", "Exemplo", "Projetos"] as const;

export const ROTAS: Rota[] = [
  { id: "inicio", titulo: "Galeria", grupo: "Visão geral", icone: "grade", descricao: "", Componente: pagina(() => import("./paginas/Inicio"), "Inicio") },
  { id: "sobre", titulo: "Sobre a biblioteca", grupo: "Visão geral", icone: "ajuda", descricao: "", Componente: pagina(() => import("./paginas/Sobre"), "Sobre") },
    {
    id: "tokens",
    titulo: "Tokens e ícones",
    grupo: "Visão geral",
    icone: "camadas",
    descricao: "Cores, tipografia e o conjunto de ícones de traço único.",
    vitrine: true,
    componentes: ["Icone"],
    Componente: pagina(basicos, "Tokens"),
  },
  {
    id: "vista3d",
    titulo: "Vista 3D",
    grupo: "Desenho",
    icone: "vista3d",
    descricao: "Plano de trabalho, guias por nó e barras em qualquer orientação.",
    vitrine: true,
    componentes: ["Viewport3D", "GradeAdaptativa"],
    Componente: pagina(editores, "Vista3DPag"),
  },
  {
    id: "prancheta",
    titulo: "Prancheta 2D",
    grupo: "Desenho",
    icone: "planta",
    descricao: "Grade adaptativa, encaixe em nós e coordenada digitada.",
    vitrine: true,
    componentes: ["Prancheta2D"],
    Componente: pagina(editores, "PranchetaPag"),
  },
  {
    id: "comandos",
    titulo: "Barra de ferramentas",
    grupo: "Comandos",
    icone: "config",
    descricao: "Encaixa em qualquer borda, personalizável, com paleta Ctrl+K.",
    vitrine: true,
    componentes: ["BarraFerramentas", "PaletaComandos"],
    Componente: pagina(editores, "ComandosPag"),
  },
  {
    id: "ribbon",
    titulo: "Ribbon",
    grupo: "Comandos",
    icone: "camadas",
    descricao: "Guias descritas como dado, guia contextual e modo minimizado.",
    vitrine: true,
    componentes: ["Ribbon"],
    Componente: pagina(editores, "RibbonPag"),
  },
  {
    id: "area",
    titulo: "Área de trabalho",
    grupo: "Estrutura de tela",
    icone: "grade",
    descricao: "Docks com abas, árvore do modelo, propriedades e barra de status.",
    vitrine: true,
    componentes: ["AreaTrabalho", "Arvore", "GradePropriedades", "BarraStatus"],
    Componente: pagina(editores, "AreaPag"),
  },
  {
    id: "dialogo",
    titulo: "Diálogo",
    grupo: "Estrutura de tela",
    icone: "abrir",
    descricao: "Enter confirma, Esc fecha, foco preso e erro fixo no rodapé.",
    vitrine: true,
    componentes: ["Dialogo", "Campo", "GrupoCampos"],
    Componente: pagina(basicos, "DialogoPag"),
  },
  {
    id: "avisos",
    titulo: "Avisos e menus",
    grupo: "Estrutura de tela",
    icone: "alerta",
    descricao: "Avisos que não empilham, menu de contexto e confirmação de perigo.",
    vitrine: true,
    componentes: ["Avisos", "MenuContexto", "Dialogo", "Segmentado"],
    Componente: pagina(basicos, "AvisosPag"),
  },
  {
    id: "campos",
    titulo: "Campos e números",
    grupo: "Dados",
    icone: "no",
    descricao: "Vírgula, unidade, fração e limites num único campo numérico.",
    vitrine: true,
    componentes: ["InputEngenharia", "Campo", "Icone"],
    Componente: pagina(basicos, "Campos"),
  },
  {
    id: "tabela",
    titulo: "Tabela de dados",
    grupo: "Dados",
    icone: "tabela",
    descricao: "Cabeçalho fixo, unidade na coluna e edição direto na célula.",
    vitrine: true,
    componentes: ["TabelaDados"],
    Componente: pagina(basicos, "TabelaPag"),
  },
  {
    id: "graficos",
    titulo: "Gráficos e diagramas",
    grupo: "Dados",
    icone: "grafico",
    descricao: "Curvas, esforços, perfil longitudinal, Gantt, PERT e sparkline.",
    vitrine: true,
    componentes: ["GraficoXY", "DiagramaBarra", "PerfilLongitudinal", "Gantt", "DiagramaNos", "Sparkline"],
    Componente: pagina(() => import("./paginas/Graficos"), "GraficosPag"),
  },
  {
    id: "acesso",
    titulo: "Acesso",
    grupo: "Aplicações web",
    icone: "cadeado",
    descricao: "Entrar, mostrar senha, Caps Lock e força da senha nova.",
    vitrine: true,
    componentes: ["FormularioAcesso", "CampoSenha"],
    Componente: pagina(web, "AcessoPag"),
  },
  {
    id: "indicadores",
    titulo: "Indicadores",
    grupo: "Aplicações web",
    icone: "grafico",
    descricao: "Número do painel com variação, tendência e status.",
    vitrine: true,
    componentes: ["Indicador", "Etiqueta"],
    Componente: pagina(web, "IndicadoresPag"),
  },
  {
    id: "listas",
    titulo: "Busca, filtros e abas",
    grupo: "Aplicações web",
    icone: "filtro",
    descricao: "Abas com contagem, filtros visíveis e paginação.",
    vitrine: true,
    componentes: ["Abas", "BarraFiltros", "Paginacao"],
    Componente: pagina(web, "ListasPag"),
  },
  {
    id: "arquivos",
    titulo: "Envio de arquivo",
    grupo: "Aplicações web",
    icone: "enviar",
    descricao: "Arrastar ou escolher, com erro de formato na hora.",
    vitrine: true,
    componentes: ["EnvioArquivo"],
    Componente: pagina(web, "ArquivosPag"),
  },
  {
    id: "retorno",
    titulo: "Avisos na página",
    grupo: "Aplicações web",
    icone: "info",
    descricao: "Aviso fixo, estado vazio e esqueleto de carregamento.",
    vitrine: true,
    componentes: ["Destaque", "EstadoVazio", "Esqueleto"],
    Componente: pagina(web, "RetornoPag"),
  },
  {
    id: "passos",
    titulo: "Assistente e acordeão",
    grupo: "Aplicações web",
    icone: "ok",
    descricao: "Tarefa em passos que não deixa avançar incompleta.",
    vitrine: true,
    componentes: ["Assistente", "Acordeao"],
    Componente: pagina(web, "PassosPag"),
  },
  {
    id: "historico",
    titulo: "Linha do tempo",
    grupo: "Aplicações web",
    icone: "relogio",
    descricao: "Quem fez o quê e quando, agrupado por dia.",
    vitrine: true,
    componentes: ["LinhaDoTempo"],
    Componente: pagina(web, "HistoricoPag"),
  },
  {
    id: "questao",
    titulo: "Cartão de questão",
    grupo: "Aplicações web",
    icone: "ajuda",
    descricao: "Alternativas pelo teclado e correção em texto.",
    vitrine: true,
    componentes: ["CartaoQuestao"],
    Componente: pagina(web, "QuestaoPag"),
  },
  {
    id: "app",
    titulo: "App completo",
    grupo: "Exemplo",
    icone: "vista3d",
    descricao: "Todas as peças juntas num programa de exemplo.",
    vitrine: true,
    Componente: pagina(() => import("./paginas/AppCompleto"), "AppCompleto"),
  },
  { id: "aplicacoes", titulo: "Aplicações", grupo: "Projetos", icone: "grade", descricao: "", Componente: pagina(() => import("./paginas/Aplicacoes"), "Aplicacoes") },
  { id: "catalogo", titulo: "Frentes REA", grupo: "Projetos", icone: "tabela", descricao: "", Componente: pagina(() => import("./paginas/Catalogo"), "Catalogo") },
];

export const rotaPorId = (id: string) => ROTAS.find((r) => r.id === id);

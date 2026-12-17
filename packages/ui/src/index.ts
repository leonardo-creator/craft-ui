"use client";

// @craft/ui — componentes compartilhados das 7 frentes.
// 3D (three/R3F) fica em "@craft/ui/viewport".
export * from "./base/icones";
export * from "./base/temas";
export * from "./base/parseEngenharia";
export * from "./base/InputEngenharia";
export * from "./base/Campos";
export * from "./base/Avisos";
export * from "./base/GradePropriedades";
export * from "./base/IndicadorCalculo";
export * from "./comandos/atalhos";
export * from "./comandos/compat";
export * from "./comandos/registro";
export * from "./comandos/BotaoComando";
export * from "./comandos/BarraFerramentas";
export * from "./comandos/Ribbon";
export * from "./comandos/PaletaComandos";
export * from "./dialogo/Dialogo";
export * from "./docks/AreaTrabalho";
export * from "./docks/Arvore";
export * from "./docks/AbasDocumento";
export * from "./docks/DockResultados";
export * from "./arquivo/GuardaAlteracoes";
export * from "./arquivo/ArquivoProjeto";
export * from "./tabela/TabelaDados";
export * from "./tabela/QuadroKanban";
export * from "./tabela/GradeTarefas";
export * from "./viewport/geometria";
export * from "./viewport/modelo";
export * from "./viewport/Prancheta2D";
export * from "./viewport/indiceEspacial";
export {
  bboxDePontos,
  paraMundo,
  paraTela,
  type BBox2D,
  type CamadaFantasma,
  type CamadaUnderlay,
  type EstadoRender2D,
  type Ponto2D as Ponto2DCanvas,
  type Renderer2D,
  type SnapResultado2D,
  type TipoSnap2D,
  type Vista2D,
} from "./viewport/renderers2d/tipos";
export * from "./viewport/renderers2d/hidraulica";
export * from "./viewport/renderers2d/saneamento";
export * from "./viewport/renderers2d/estrutural";
export * from "./viewport/renderers2d/mep";
export * from "./viewport/renderers2d/mef";
export * from "./viewport/Canvas2DInfinito";
export * from "./viewport/EntradaCoordenada";
export * from "./viewport/cadInput";
export * from "./graficos/escalas";
export * from "./graficos/GraficoXY";
export * from "./graficos/GraficoCombo";
export * from "./graficos/DiagramaBarra";
export * from "./graficos/PerfilLongitudinal";
export * from "./graficos/Gantt";
export * from "./graficos/Cronograma";
export * from "./graficos/DiagramaNos";
export * from "./graficos/Sparkline";
// peças de aplicação web (mapeadas nos apps com deploy na Vercel)
export * from "./web/logica";
export * from "./web/Retorno";
export * from "./web/Listas";
export * from "./web/Indicador";
export * from "./web/Acesso";
export * from "./web/EnvioArquivo";
export * from "./web/Fluxos";
export * from "./web/CartaoQuestao";
export * from "./core/primitivas";

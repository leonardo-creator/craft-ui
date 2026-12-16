/**
 * Ícones de traço único (24×24, stroke = currentColor). Um conjunto só para
 * as 7 frentes — antes cada frente tinha o seu `icones.tsx` (135 a 447 linhas).
 * Para adicionar: inclua o path aqui; o nome vira tipo (`NomeIcone`).
 */
import type { SVGProps } from "react";

export const ICONES = {
  selecionar: "M5 3l6 16 2-7 7-2z",
  desfazer: "M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-4",
  refazer: "M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h4",
  barra: "M4 20L20 4M4 20m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M20 4m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  pilar: "M12 3v18M8 21h8M8 3h8",
  viga: "M3 12h18M3 9v6M21 9v6",
  laje: "M3 9l9-5 9 5-9 5zM3 9v4l9 5 9-5V9",
  no: "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 3v4M12 17v4M3 12h4M17 12h4",
  tubo: "M3 9h12a3 3 0 0 1 3 3v9M3 15h9v6",
  copiar: "M8 8h12v12H8zM4 16V4h12",
  mover: "M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3",
  espelhar: "M12 3v18M9 7L4 12l5 5zM15 7l5 5-5 5z",
  girar: "M20 12a8 8 0 1 1-3-6.2M20 4v5h-5",
  apagar: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  cota: "M4 18h16M4 15v6M20 15v6M4 9l8-5 8 5",
  grade: "M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18",
  guias: "M12 2v20M2 12h20M5 5l14 14",
  calcular: "M5 3h14v18H5zM8 7h8M8 12h2M12 12h2M8 16h2M12 16h2M16 12v4",
  secao: "M4 4h16v4h-6v12h-4V8H4z",
  carga: "M12 3v14M7 12l5 5 5-5M4 21h16",
  apoio: "M12 4v8M6 18l6-6 6 6zM4 21h16",
  dividir: "M3 12h18M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5",
  travar: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  abrir: "M3 6h6l2 2h10v11H3z",
  salvar: "M5 3h11l3 3v15H5zM8 3v5h8V3M8 21v-7h8v7",
  novo: "M6 3h9l4 4v14H6zM14 3v5h5M12 11v6M9 14h6",
  exportar: "M12 15V3M7 8l5-5 5 5M4 15v6h16v-6",
  imprimir: "M6 9V3h12v6M6 18H4v-8h16v8h-2M8 14h8v7H8z",
  buscar: "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M21 21l-5-5",
  config: "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6 8.5 4 8l-1 3 2 1v0l-2 1 1 3 2-.5 1.5 1.5-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3z",
  camadas: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5",
  vista3d: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5",
  planta: "M3 3h18v18H3zM3 12h9V3M12 12v9",
  zoomTudo: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  mais: "M5 12h.01M12 12h.01M19 12h.01",
  fechar: "M6 6l12 12M18 6L6 18",
  seta: "M9 6l6 6-6 6",
  setaBaixo: "M6 9l6 6 6-6",
  alfinete: "M9 3h6l-1 6 4 4H6l4-4zM12 13v8",
  ajuda: "M12 21a9 9 0 1 0 0-18a9 9 0 1 0 0 18M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01",
  alerta: "M12 3l10 18H2zM12 10v5M12 18h.01",
  info: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 11v6M12 7.5h.01",
  ok: "M5 12l5 5 9-10",
  arrastar: "M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01",
  pessoa: "M12 12a4 4 0 1 0 0-8a4 4 0 1 0 0 8M4 21a8 8 0 0 1 16 0",
  calendario: "M4 5h16v16H4zM4 10h16M9 3v4M15 3v4",
  tabela: "M3 4h18v16H3zM3 9h18M3 14h18M9 4v16",
  grafico: "M4 20V4M4 20h16M8 16l4-5 3 3 5-7",
  agua: "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z",
  eletrica: "M13 2L4 14h7l-1 8 9-12h-7z",
  // ── Estrutura (casca do original: um ícone por tipo de peça/ação) ──
  fundacao: "M4 15h16l-2 5H6zM10 4h4v11h-4z",
  sapataCorrida: "M2 14h20v5H2zM6 6h12v8H6z",
  estaca: "M8 3h8v4H8zM10.5 7h3v12l-1.5 2-1.5-2z",
  bloco: "M3 8h18v7H3zM6 15v6M12 15v6M18 15v6",
  tubulao: "M9 3h6v10l3 4v3H6v-3l3-4z",
  radier: "M2 15h20v4H2zM6 7h3v8H6zM15 7h3v8h-3z",
  pilarSolido: "M9 3h6v18H9zM6 21h12",
  nucleo: "M4 4h16v16H4zM9 9h6v6H9z",
  vigaSolida: "M2 9h20v6H2zM4 15v3M20 15v3",
  lajeSolida: "M2 11l10-6 10 6-10 6z",
  escada: "M4 20h4v-4h4v-4h4V8h4V4",
  rampa: "M3 20h18L3 9z",
  parede: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v5M15 10v5M9 15v4",
  muro: "M5 3h5v15H5zM2 21h20M10 18h9",
  reservatorio: "M4 5h16v15H4zM4 11c3 2 5-2 8 0s5 2 8 0",
  protensao: "M2 12c3-6 7 6 10 0s7 6 10 0M2 9v6M22 9v6",
  cargaLinear: "M3 6h18M5 6v9M10 6v9M14 6v9M19 6v9M3 12l2 3 2-3M8 12l2 3 2-3M12 12l2 3 2-3M17 12l2 3 2-3M3 19h18",
  cargaArea: "M3 7h18v10H3zM7 3v6M12 3v6M17 3v6",
  vento: "M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8",
  empuxo: "M5 3v18M5 21L19 4M9 9h2M9 13h5M9 17h8",
  temperatura: "M12 3a2 2 0 0 1 2 2v9a4 4 0 1 1-4 0V5a2 2 0 0 1 2-2zM12 10v7",
  sismo: "M2 12h4l2-6 3 12 3-9 2 3h6",
  engastar: "M6 3v18M6 6L3 9M6 11l-3 3M6 16l-3 3M6 12h15",
  rotular: "M9 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M14 12h7M3 18l6-4.5",
  armadura: "M3 7h18M3 12h18M3 17h18M6 4v16M18 4v16",
  estribo: "M7 4h10v16H7zM7 8l4-4",
  forma: "M3 3h18v18H3zM7 7h3v3H7zM14 7h3v10h-3zM7 14h4",
  prancha: "M3 4h18v16H3zM13 15h8M13 15v5",
  relatorio: "M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7",
  quantitativo: "M5 20V11M10 20V5M15 20v-7M20 20V8M3 20h18",
  corte: "M5 3v18M19 3v18M5 8h14M5 16h14M2 12h3M19 12h3",
  eixo: "M12 2v20M7 4h10M12 22a3 3 0 1 0 0-6a3 3 0 1 0 0 6",
  texto: "M5 5h14M12 5v14M9 19h6",
  processar: "M6 4l13 8-13 8z",
  dimensionar: "M4 20L20 4M4 14v6h6M14 4h6v6",
  pavimento: "M3 7h18M3 17h18M6 7v10M18 7v10",
  importar: "M12 3v12M7 10l5 5 5-5M4 20h16",
  assistente: "M14 4l6 6L9 21H3v-6zM5 3v3M3.5 4.5h3M19 15v3M17.5 16.5h3",
  diagrama: "M3 12h18M4 12c3-9 13-9 16 0",
  fissura: "M5 21l4-6-2-3 5-4-1-3 4-3",
  flecha: "M3 6h18M3 6c4 11 14 11 18 0M12 13v6",
  puncao: "M3 13h18M9 3h6v10M7 13l-3 7M17 13l3 7",
  incendio: "M12 3c2 4 6 5 6 10a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 3 3 3",
  material: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
  combinacao: "M4 4h7v7H4zM13 13h7v7h-7zM11 7.5h5.5V13",
  cobrimento: "M3 3h18v18H3zM7 7h10v10H7z",
  detalhar: "M4 19h16M5 19V9l7-5 7 5v10M8 14h8M8 11h8",
  simbolo: "M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.3L12 17.5 6.5 20.4l1-6.3L3 9.7l6.2-.9z",
  // ── Web/nuvem (login, sessão e projetos na nuvem) ──
  google: "M20.5 12a8.5 8.5 0 1 1-2.49-6.01M20.5 12h-8.5",
  entrar: "M13 4h6v16h-6M3 12h10M9 8l4 4-4 4",
  sair: "M11 4H5v16h6M21 12H11M15 8l4 4-4 4",
  nuvem: "M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z",
  projetos: "M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  olho: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
  olhoFechado: "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.7 9.7 0 0 0 5.4-1.6",
  enviar: "M12 15V3M7 8l5-5 5 5M4 20h16",
  arquivo: "M6 3h9l4 4v14H6zM15 3v4h4",
  voltar: "M19 12H5M11 6l-6 6 6 6",
  relogio: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  cadeado: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  usuario: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0",
  upload: "M12 15V3M7 8l5-5 5 5M4 20h16",
} as const;

export type NomeIcone = keyof typeof ICONES;

/** Cor por família de peça/ação (o original usa ícones coloridos por família). */
const FAMILIA: Record<string, readonly string[]> = {
  "#b45309": ["fundacao", "sapataCorrida", "estaca", "bloco", "tubulao", "radier", "apoio"],
  "#2563eb": ["pilar", "pilarSolido", "nucleo"],
  "#0891b2": ["viga", "vigaSolida", "barra"],
  "#7c3aed": ["laje", "lajeSolida", "escada", "rampa", "protensao"],
  "#a16207": ["parede", "muro", "reservatorio"],
  "#dc2626": ["carga", "cargaLinear", "cargaArea", "vento", "empuxo", "sismo"],
  "#ea580c": ["temperatura", "incendio"],
  "#475569": ["engastar", "rotular", "no", "travar"],
  "#16a34a": ["calcular", "processar", "dimensionar", "ok", "diagrama", "fissura", "flecha", "puncao", "combinacao"],
  "#ca8a04": ["armadura", "estribo", "detalhar", "cobrimento", "material"],
  "#0f766e": ["relatorio", "quantitativo", "tabela", "grafico", "prancha", "forma", "exportar", "imprimir"],
  "#1d4ed8": ["salvar", "abrir", "novo", "importar", "assistente", "vista3d", "planta", "pavimento", "camadas"],
};
export const COR_ICONE: Readonly<Partial<Record<NomeIcone, string>>> = Object.fromEntries(
  Object.entries(FAMILIA).flatMap(([cor, nomes]) => nomes.map((n) => [n, cor])),
) as Partial<Record<NomeIcone, string>>;

/** Peças sólidas: ganham preenchimento leve na cor da família quando coloridas. */
export const ICONES_CHEIOS: ReadonlySet<NomeIcone> = new Set<NomeIcone>([
  "fundacao", "sapataCorrida", "estaca", "bloco", "tubulao", "radier", "pilarSolido", "nucleo",
  "vigaSolida", "lajeSolida", "laje", "rampa", "parede", "reservatorio", "cargaArea", "relatorio",
  "prancha", "material", "processar", "salvar", "novo",
]);

export interface IconeProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  nome: NomeIcone;
  tamanho?: number;
  /** Usa a cor da família (COR_ICONE) e o preenchimento das peças sólidas. */
  colorido?: boolean;
}

export function Icone({ nome, tamanho = 18, colorido, ...resto }: IconeProps) {
  const cor = colorido ? COR_ICONE[nome] : undefined;
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke={cor ?? "currentColor"}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-icone={nome}
      {...resto}
    >
      {cor && ICONES_CHEIOS.has(nome) && <path d={ICONES[nome]} fill={cor} fillOpacity={0.22} stroke="none" />}
      <path d={ICONES[nome]} />
    </svg>
  );
}

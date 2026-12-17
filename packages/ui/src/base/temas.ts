export const DISCIPLINAS = ["krono", "atlas", "hefesto", "nereu", "styx", "metis", "ares"] as const;

export type Disciplina = (typeof DISCIPLINAS)[number];
export type ModoTema = "claro" | "escuro";

export const PRODUTOS = ["neutro", "esmeralda", "indigo", "ambar", "grafite"] as const;
export type Produto = (typeof PRODUTOS)[number];

export const DENSIDADES = ["compacta", "confortavel", "editorial"] as const;
export type DensidadeTema = (typeof DENSIDADES)[number];

export type ModoMotion = "normal" | "reduzido";

export interface MetadadosDisciplina {
  nome: string;
  rotuloCurto: string;
  corClaro: string;
  corEscuro: string;
}

export const METADADOS_DISCIPLINAS: Record<Disciplina, MetadadosDisciplina> = {
  krono: { nome: "Krono — Planejamento e cronograma", rotuloCurto: "Krono", corClaro: "#047857", corEscuro: "#0a8a68" },
  atlas: { nome: "Atlas — Estrutura 3D", rotuloCurto: "Atlas", corClaro: "#1d4f91", corEscuro: "#347ac2" },
  hefesto: { nome: "Hefesto — Instalações MEP", rotuloCurto: "Hefesto", corClaro: "#b45309", corEscuro: "#b9650c" },
  nereu: { nome: "Nereu — Hidráulica", rotuloCurto: "Nereu", corClaro: "#0b6d91", corEscuro: "#0d84a8" },
  styx: { nome: "Styx — Saneamento", rotuloCurto: "Styx", corClaro: "#0f766e", corEscuro: "#0a8a7b" },
  metis: { nome: "Métis — Análise estrutural (FEA)", rotuloCurto: "Métis", corClaro: "#4338ca", corEscuro: "#6366f1" },
  ares: { nome: "Ares — Detalhamento estrutural", rotuloCurto: "Ares", corClaro: "#b91c1c", corEscuro: "#d63737" },
};

export interface AlvoTema {
  dataset: { [chave: string]: string | undefined };
}

export interface OpcoesTema {
  modo?: ModoTema;
  disciplina?: Disciplina;
  produto?: Produto | null;
  densidade?: DensidadeTema | null;
  motion?: ModoMotion | null;
  alvo?: AlvoTema | null;
}

export function aplicarTema({ modo, disciplina, produto, densidade, motion, alvo }: OpcoesTema = {}): void {
  const raiz = alvo ?? (typeof document !== "undefined" ? (document.documentElement as AlvoTema) : null);
  if (!raiz) return;
  if (modo !== undefined) raiz.dataset.tema = modo;
  if (disciplina === undefined) delete raiz.dataset.disciplina;
  else raiz.dataset.disciplina = disciplina;
  if (produto !== undefined) {
    if (produto === null) delete raiz.dataset.produto;
    else raiz.dataset.produto = produto;
  }
  if (densidade !== undefined) {
    if (densidade === null) delete raiz.dataset.densidade;
    else raiz.dataset.densidade = densidade;
  }
  if (motion !== undefined) {
    if (motion === null) delete raiz.dataset.motion;
    else raiz.dataset.motion = motion;
  }
}
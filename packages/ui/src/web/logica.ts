/**
 * Regras puras das peças de aplicação web (acesso, arquivos, listas, indicadores,
 * histórico, questões). Ficam fora dos componentes para serem testadas sem DOM.
 */

/* ── senha ─────────────────────────────────────────────── */

export interface ForcaSenha {
  /** 0 = vazia, 1 fraca … 4 forte */
  nivel: 0 | 1 | 2 | 3 | 4;
  rotulo: string;
  /** O que falta, já em frase de instrução. */
  falta: string[];
}

export function forcaSenha(s: string): ForcaSenha {
  if (!s) return { nivel: 0, rotulo: "", falta: [] };
  const regras: [boolean, string][] = [
    [s.length >= 8, "use 8 caracteres ou mais"],
    [/[a-z]/.test(s) && /[A-Z]/.test(s), "misture maiúsculas e minúsculas"],
    [/\d/.test(s), "inclua um número"],
    [/[^A-Za-z0-9]/.test(s), "inclua um símbolo"],
  ];
  const ok = regras.filter(([v]) => v).length;
  let nivel = Math.max(1, ok) as ForcaSenha["nivel"];
  if (s.length < 8) nivel = Math.min(nivel, 2) as ForcaSenha["nivel"]; // curta nunca passa de "razoável"
  if (s.length >= 14 && ok >= 3) nivel = 4;
  const rotulo = ["", "Fraca", "Razoável", "Boa", "Forte"][nivel];
  return { nivel, rotulo, falta: regras.filter(([v]) => !v).map(([, t]) => t) };
}

/* ── arquivos ──────────────────────────────────────────── */

export interface RegrasArquivo {
  /** Extensões (".xlsx") ou tipos MIME ("image/*"). Vazio = qualquer. */
  aceitar?: string[];
  maxBytes?: number;
}

export function formatarBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const un = ["KB", "MB", "GB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < un.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: v < 10 ? 1 : 0 })} ${un[i]}`;
}

/** Devolve a mensagem de erro (dizendo o que fazer) ou null se o arquivo serve. */
export function validarArquivo(arq: { nome: string; tamanho: number; tipo: string }, regras: RegrasArquivo): string | null {
  const aceitar = regras.aceitar ?? [];
  if (aceitar.length) {
    const nome = arq.nome.toLowerCase();
    const tipo = arq.tipo.toLowerCase();
    const serve = aceitar.some((a) => {
      const r = a.toLowerCase().trim();
      if (r.startsWith(".")) return nome.endsWith(r);
      if (r.endsWith("/*")) return tipo.startsWith(r.slice(0, -1));
      return tipo === r;
    });
    if (!serve) return `Formato não aceito. Envie ${aceitar.join(", ")}.`;
  }
  if (regras.maxBytes && arq.tamanho > regras.maxBytes) return `Arquivo com ${formatarBytes(arq.tamanho)}; o limite é ${formatarBytes(regras.maxBytes)}.`;
  return null;
}

/* ── paginação ─────────────────────────────────────────── */

/** Páginas a mostrar, com "…" onde há salto. Ex.: (7, 20) → [1, "…", 6, 7, 8, "…", 20] */
export function paginasVisiveis(atual: number, total: number, vizinhas = 1): (number | "…")[] {
  if (total <= 0) return [];
  const set = new Set<number>([1, total]);
  for (let p = atual - vizinhas; p <= atual + vizinhas; p++) if (p >= 1 && p <= total) set.add(p);
  const ord = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  ord.forEach((p, i) => {
    if (i > 0) {
      const ant = ord[i - 1];
      if (p - ant === 2) out.push(ant + 1); // buraco de uma página: mostra o número em vez de "…"
      else if (p - ant > 2) out.push("…");
    }
    out.push(p);
  });
  return out;
}

/* ── indicadores ───────────────────────────────────────── */

export interface Variacao {
  /** Variação relativa (0,12 = +12%). null quando não há base. */
  relativa: number | null;
  sentido: "subiu" | "caiu" | "igual";
  /** Se a mudança é boa, conforme o indicador (ex.: atraso caindo é bom). */
  boa: boolean | null;
}

export function variacao(atual: number, anterior: number | undefined, melhorQuando: "maior" | "menor" = "maior"): Variacao {
  if (anterior === undefined || !Number.isFinite(anterior)) return { relativa: null, sentido: "igual", boa: null };
  const dif = atual - anterior;
  const sentido = Math.abs(dif) < 1e-9 ? "igual" : dif > 0 ? "subiu" : "caiu";
  const relativa = anterior === 0 ? null : dif / Math.abs(anterior);
  const boa = sentido === "igual" ? null : (sentido === "subiu") === (melhorQuando === "maior");
  return { relativa, sentido, boa };
}

/* ── histórico ─────────────────────────────────────────── */

const DIA_MS = 86_400_000;
const chaveDia = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Rótulo do dia relativo a `hoje`: "Hoje", "Ontem" ou "12 de nov. de 2026". */
export function rotuloDia(d: Date, hoje = new Date()): string {
  if (chaveDia(d) === chaveDia(hoje)) return "Hoje";
  if (chaveDia(d) === chaveDia(new Date(hoje.getTime() - DIA_MS))) return "Ontem";
  return d.toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
}

/** Agrupa por dia, do mais recente para o mais antigo. */
export function agruparPorDia<T extends { quando: string | Date }>(itens: T[], hoje = new Date()): { dia: string; itens: T[] }[] {
  const ord = [...itens].sort((a, b) => +new Date(b.quando) - +new Date(a.quando));
  const grupos: { chave: string; dia: string; itens: T[] }[] = [];
  for (const it of ord) {
    const d = new Date(it.quando);
    const chave = chaveDia(d);
    const g = grupos[grupos.length - 1];
    if (g && g.chave === chave) g.itens.push(it);
    else grupos.push({ chave, dia: rotuloDia(d, hoje), itens: [it] });
  }
  return grupos.map(({ dia, itens }) => ({ dia, itens }));
}

/* ── questões ──────────────────────────────────────────── */

/** Tecla → letra da alternativa: "a".."e" ou "1".."5". null se não for alternativa válida. */
export function letraPorTecla(tecla: string, letras: string[]): string | null {
  const t = tecla.toUpperCase();
  if (letras.includes(t)) return t;
  const n = Number(tecla);
  if (Number.isInteger(n) && n >= 1 && n <= letras.length) return letras[n - 1];
  return null;
}

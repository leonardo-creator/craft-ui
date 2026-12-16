import { useMemo, useState } from "react";
import {
  DiagramaBarra,
  DiagramaNos,
  Gantt,
  GraficoXY,
  PerfilLongitudinal,
  Segmentado,
  Sparkline,
  caminhoCritico,
  formatarNumero,
  intersecoes,
  type TarefaGantt,
} from "@craft/ui";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

const TAREFAS_INICIAIS: TarefaGantt[] = [
  { id: "r1", nome: "Fundação", inicio: 0, duracao: 14, resumo: true, nivel: 0 },
  { id: "t1", nome: "Locação da obra", inicio: 0, duracao: 3, nivel: 1, progresso: 1, linhaBase: { inicio: 0, duracao: 3 } },
  { id: "t2", nome: "Escavação", inicio: 3, duracao: 5, nivel: 1, predecessoras: ["t1"], progresso: 0.6, linhaBase: { inicio: 3, duracao: 4 } },
  { id: "t3", nome: "Armação de sapatas", inicio: 3, duracao: 4, nivel: 1, predecessoras: ["t1"], progresso: 0.3 },
  { id: "t4", nome: "Concretagem sapatas", inicio: 8, duracao: 2, nivel: 1, predecessoras: ["t2", "t3"] },
  { id: "t5", nome: "Cura", inicio: 10, duracao: 4, nivel: 1, predecessoras: ["t4"] },
  { id: "m1", nome: "Fundação concluída", inicio: 14, duracao: 0, marco: true, nivel: 1, predecessoras: ["t5"] },
  { id: "r2", nome: "Estrutura", inicio: 14, duracao: 30, resumo: true, nivel: 0 },
  { id: "t6", nome: "Pilares térreo", inicio: 14, duracao: 6, nivel: 1, predecessoras: ["m1"] },
  { id: "t7", nome: "Vigas e laje 1º pav.", inicio: 20, duracao: 10, nivel: 1, predecessoras: ["t6"] },
  { id: "t8", nome: "Instalações embutidas", inicio: 22, duracao: 5, nivel: 1, predecessoras: ["t6"] },
  { id: "t9", nome: "Pilares 1º pav.", inicio: 30, duracao: 6, nivel: 1, predecessoras: ["t7", "t8"] },
  { id: "t10", nome: "Laje cobertura", inicio: 36, duracao: 8, nivel: 1, predecessoras: ["t9"] },
  { id: "m2", nome: "Estrutura concluída", inicio: 44, duracao: 0, marco: true, nivel: 1, predecessoras: ["t10"] },
];

const N_VALORES: [number, number][] = Array.from({ length: 31 }, (_, i) => [i * 0.2, -85 + i * 0.3]);
const V_VALORES: [number, number][] = Array.from({ length: 31 }, (_, i) => [i * 0.2, 36 - 12 * i * 0.2]);
const M_VALORES: [number, number][] = Array.from({ length: 31 }, (_, i) => {
  const x = i * 0.2;
  return [x, -30 + 36 * x - 6 * x * x];
});

const PERFIL_NOS = [
  { nome: "PV-01", x: 0, cotaTerreno: 312.4, cotaFundo: 310.9 },
  { nome: "PV-02", x: 48, cotaTerreno: 311.8, cotaFundo: 310.3 },
  { nome: "PV-03", x: 96, cotaTerreno: 312.6, cotaFundo: 309.6 },
  { nome: "PV-04", x: 151, cotaTerreno: 310.2, cotaFundo: 308.8 },
  { nome: "PV-05", x: 199, cotaTerreno: 309.1, cotaFundo: 308.1 },
];

const PERFIL_AGUA: [number, number][] = [
  [0, 311.0],
  [48, 310.41],
  [96, 309.73],
  [151, 308.95],
  [199, 308.24],
];

const SPARKS: { nome: string; valores: number[]; limite: { valor: number; tipo: "min" | "max" } }[] = [
  { nome: "J-01", valores: [22, 21, 20, 18, 17, 18, 20, 21], limite: { valor: 15, tipo: "min" } },
  { nome: "J-12", valores: [17, 16, 15, 13, 12, 14, 15, 16], limite: { valor: 15, tipo: "min" } },
  { nome: "J-30", valores: [30, 30, 29, 29, 28, 29, 30, 30], limite: { valor: 32, tipo: "max" } },
  { nome: "R-04", valores: [4.1, 4.3, 4.2, 4.5, 4.7, 4.6, 4.8, 4.9], limite: { valor: 5, tipo: "max" } },
];

const CODIGO_GANTT = `<Gantt
  inicio="2026-11-12"
  tarefas={tarefas}
  hoje={5}
  selecionada={sel}
  onSelecionar={setSel}
  onAlterar={(id, inicio, duracao) =>
    setTarefas((ts) => ts.map((t) => (t.id === id ? { ...t, inicio, duracao } : t)))
  }
/>
// arrastar a barra move; a borda direita muda a duração (dias inteiros)
// caminho crítico em vermelho · Ctrl+roda = zoom no tempo`;

const CODIGO_GRAFICO = `<GraficoXY
  tituloX="Vazão"
  unidadeX="L/s"
  tituloY="Altura manométrica"
  unidadeY="m.c.a."
  yComZero
  series={[
    { id: "bomba", nome: "Bomba (100%)", pontos: bomba },
    { id: "sistema", nome: "Curva do sistema", pontos: sistema },
  ]}
  pontos={[{ x: q, y: h, rotulo: "ponto de operação" }]}
  referencias={[{ eixo: "y", valor: 15, rotulo: "pressão mínima", cor: "var(--cr-alerta)" }]}
/>`;

const CODIGO_DIAGRAMA = `<DiagramaBarra esforco="N" unidade="kN" comprimento={6} rotuloBarra="V1" valores={n} />
<DiagramaBarra esforco="V" unidade="kN" comprimento={6} rotuloBarra="V1" valores={v} />
<DiagramaBarra esforco="M" unidade="kN·m" comprimento={6} rotuloBarra="V1" valores={m} />`;

const CODIGO_PERFIL = `<PerfilLongitudinal
  nos={[
    { nome: "PV-01", x: 0, cotaTerreno: 312.4, cotaFundo: 310.9 },
    { nome: "PV-02", x: 48, cotaTerreno: 311.8, cotaFundo: 310.3 },
  ]}
  diametro={0.2}
  linhaAgua={[[0, 311.0], [48, 310.41]]}
/>`;

const CODIGO_REDE = `<DiagramaNos
  nos={reais.map((t) => ({
    id: t.id,
    titulo: t.nome,
    linhas: ["ES " + t.inicio + " · EF " + (t.inicio + t.duracao), t.duracao + " d"],
    destaque: criticas.has(t.id) ? "critico" : null,
  }))}
  arestas={arestas}
  selecionado={sel}
  onSelecionar={setSel}
/>`;

const CODIGO_SPARKLINE = `<Sparkline valores={[17, 16, 15, 13, 12, 14, 15, 16]} limite={{ valor: 15, tipo: "min" }} />
// mostra tendência, último valor e marca em vermelho quem cruza o limite`;

function DemoGantt() {
  const [tarefas, setTarefas] = useState<TarefaGantt[]>(() => TAREFAS_INICIAIS.map((t) => ({ ...t })));
  const [sel, setSel] = useState<string | null>("t2");
  const criticas = useMemo(() => caminhoCritico(tarefas.filter((t) => !t.resumo)), [tarefas]);
  const selecionada = tarefas.find((t) => t.id === sel) ?? null;
  const total = tarefas.filter((t) => !t.resumo).length;

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-texto-2">
        <span>
          Tarefa selecionada: <strong className="font-mono text-texto">{selecionada?.nome ?? "—"}</strong>
        </span>
        <span>{total} tarefas</span>
        <span>
          <span className="font-mono font-semibold text-erro">{criticas.size}</span> no caminho crítico
        </span>
        <button
          type="button"
          onClick={() => {
            setTarefas(TAREFAS_INICIAIS.map((t) => ({ ...t })));
            setSel("t2");
          }}
          className="ml-auto text-[11.5px] text-acento hover:underline"
        >
          Reiniciar
        </button>
      </div>
      <Gantt
        inicio="2026-11-12"
        tarefas={tarefas}
        hoje={5}
        selecionada={sel}
        onSelecionar={setSel}
        onAlterar={(id, inicio, duracao) => setTarefas((ts) => ts.map((t) => (t.id === id ? { ...t, inicio, duracao } : t)))}
      />
    </>
  );
}

function DemoCurvas() {
  const [rot, setRot] = useState<"100" | "90">("100");
  const fator = rot === "100" ? 1 : 0.9;
  const bomba = useMemo<[number, number][]>(
    () => Array.from({ length: 31 }, (_, i) => [i * 2 * fator, (52 - 0.012 * (i * 2) ** 2) * fator * fator]),
    [fator],
  );
  const sistema = useMemo<[number, number][]>(() => Array.from({ length: 31 }, (_, i) => [i * 2, 12 + 0.009 * (i * 2) ** 2]), []);
  const op = intersecoes(bomba, sistema)[0];

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12px]">
        <span className="text-texto-2">Rotação da bomba</span>
        <Segmentado<"100" | "90">
          rotulo="Rotação da bomba"
          valor={rot}
          onChange={setRot}
          opcoes={[
            { valor: "100", rotulo: "100%" },
            { valor: "90", rotulo: "90%" },
          ]}
        />
        {op && (
          <span className="font-mono text-texto-2">
            Q = {formatarNumero(op[0], 0.1)} L/s · H = {formatarNumero(op[1], 0.1)} m.c.a.
          </span>
        )}
        <span className="ml-auto hidden text-[11px] text-texto-3 md:inline">
          Roda: zoom no X · arraste: mover · duplo clique: ver tudo
        </span>
      </div>
      <GraficoXY
        tituloX="Vazão"
        unidadeX="L/s"
        tituloY="Altura manométrica"
        unidadeY="m.c.a."
        altura={300}
        yComZero
        series={[
          { id: "bomba", nome: `Bomba (${rot}%)`, pontos: bomba, cor: "#2563eb" },
          { id: "sistema", nome: "Curva do sistema", pontos: sistema, cor: "#dc2626" },
        ]}
        pontos={op ? [{ x: op[0], y: op[1], rotulo: "ponto de operação" }] : []}
        referencias={[{ eixo: "y", valor: 15, rotulo: "pressão mínima 15 m.c.a.", cor: "var(--cr-alerta)" }]}
      />
    </>
  );
}

function DemoRede() {
  const [sel, setSel] = useState<string | null>(null);
  const reais = useMemo(() => TAREFAS_INICIAIS.filter((t) => !t.resumo), []);
  const criticas = useMemo(() => caminhoCritico(reais), [reais]);
  const nos = useMemo(
    () =>
      reais.map((t) => ({
        id: t.id,
        titulo: t.nome,
        linhas: [`ES ${t.inicio} · EF ${t.inicio + t.duracao}`, t.marco ? "marco" : `${t.duracao} d`],
        destaque: criticas.has(t.id) ? ("critico" as const) : null,
      })),
    [reais, criticas],
  );
  const arestas = useMemo(
    () =>
      reais.flatMap((t) =>
        (t.predecessoras ?? []).filter((p) => reais.some((r) => r.id === p)).map((p) => [p, t.id] as [string, string]),
      ),
    [reais],
  );

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-texto-2">
        <span>
          Nó selecionado: <strong className="font-mono text-texto">{sel ?? "—"}</strong>
        </span>
        <span className="text-[11px] text-texto-3">Roda: zoom · arrastar: mover · duplo clique: enquadrar</span>
      </div>
      <DiagramaNos nos={nos} arestas={arestas} selecionado={sel} onSelecionar={setSel} altura={360} />
    </>
  );
}

function DemoSparkline() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr className="border-b border-linha-forte font-mono text-[10px] uppercase tracking-[0.08em] text-texto-3">
            <th className="px-2 py-1.5 text-left font-semibold">Nó</th>
            <th className="px-2 py-1.5 text-left font-semibold">Pressão · últimos 8 passos</th>
            <th className="px-2 py-1.5 text-left font-semibold">Limite</th>
          </tr>
        </thead>
        <tbody>
          {SPARKS.map((s) => (
            <tr key={s.nome} className="border-b border-linha last:border-b-0">
              <td className="px-2 py-1.5 font-mono text-texto">{s.nome}</td>
              <td className="px-2 py-1.5">
                <Sparkline valores={s.valores} limite={s.limite} largura={120} />
              </td>
              <td className="px-2 py-1.5 font-mono text-[11px] text-texto-3">
                {s.limite.valor.toFixed(0)} {s.limite.tipo === "min" ? "mín" : "máx"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GraficosPag() {
  return (
    <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Dados · Gantt & Gráficos"
        titulo="Gantt, curvas e diagramas técnicos"
        resumo="Gráficos em SVG puro que se ajustam ao container — marcas bonitas em pt-BR, unidade no eixo, mira com todas as séries, legenda clicável, zoom por roda e arraste. O Gantt tem coluna fixa, régua adaptativa, dependências, marcos, linha de base, arrasto de barras e caminho crítico."
      />

      <div className="mt-8 space-y-8">
        <BlocoDemo
          titulo="Gantt interativo"
          descricao="Arraste a barra para mover a tarefa, arraste a borda direita para mudar a duração e use Ctrl+roda ou −/+ para mudar a escala do tempo. Tarefas e dependências do caminho crítico ficam em vermelho."
          codigo={CODIGO_GANTT}
          previewClassName="bg-area p-3 sm:p-4"
        >
          <DemoGantt />
        </BlocoDemo>

        <BlocoDemo
          titulo="GraficoXY — curva de bomba × sistema"
          descricao="Passe o mouse para ver a mira; clique na legenda para ligar/desligar série; use a roda para zoom no X e arraste para mover. O ponto de operação acompanha a rotação da bomba."
          codigo={CODIGO_GRAFICO}
          previewClassName="p-3 sm:p-4 bg-area"
        >
          <DemoCurvas />
        </BlocoDemo>

        <BlocoDemo
          titulo="DiagramaBarra — esforços N, V e M"
          descricao="Diagramas ao longo da barra com hachura clássica, máximos e mínimos rotulados, positivo/negativo por cor e momento positivo para o lado tracionado."
          codigo={CODIGO_DIAGRAMA}
          previewClassName="p-3 sm:p-4 bg-area"
        >
          <div className="grid gap-3 md:grid-cols-3">
            <div className="min-w-0 rounded-sm border border-linha bg-painel p-2">
              <DiagramaBarra esforco="N" unidade="kN" comprimento={6} rotuloBarra="V1" valores={N_VALORES} altura={190} />
            </div>
            <div className="min-w-0 rounded-sm border border-linha bg-painel p-2">
              <DiagramaBarra esforco="V" unidade="kN" comprimento={6} rotuloBarra="V1" valores={V_VALORES} altura={190} />
            </div>
            <div className="min-w-0 rounded-sm border border-linha bg-painel p-2">
              <DiagramaBarra esforco="M" unidade="kN·m" comprimento={6} rotuloBarra="V1" valores={M_VALORES} altura={190} />
            </div>
          </div>
        </BlocoDemo>

        <BlocoDemo
          titulo="PerfilLongitudinal"
          descricao="Terreno, geratrizes do tubo, lâmina d'água, poços de visita com cota e profundidade — montado sobre o GraficoXY com mira, zoom e legenda."
          codigo={CODIGO_PERFIL}
          previewClassName="p-3 sm:p-4 bg-area"
        >
          <PerfilLongitudinal diametro={0.2} nos={PERFIL_NOS} linhaAgua={PERFIL_AGUA} altura={320} />
        </BlocoDemo>

        <BlocoDemo
          titulo="DiagramaNos — rede / PERT"
          descricao="Nós com título e linhas de detalhe, arestas ortogonais com seta, destaque crítico em vermelho, pan/zoom e seleção de nó."
          codigo={CODIGO_REDE}
          previewClassName="p-3 sm:p-4 bg-area"
        >
          <DemoRede />
        </BlocoDemo>

        <BlocoDemo
          titulo="Sparkline"
          descricao="Minigráfico para células de tabela e painéis: tendência, último valor e destaque em vermelho quando cruza o limite mínimo ou máximo."
          codigo={CODIGO_SPARKLINE}
          previewClassName="p-3 sm:p-4 bg-area"
        >
          <DemoSparkline />
        </BlocoDemo>
      </div>
    </article>
  );
}

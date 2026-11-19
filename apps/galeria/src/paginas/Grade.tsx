import { useState } from "react";
import { Cronograma } from "@craft/ui";
import { Gantt } from "@craft/ui";
import { GradeTarefas } from "@craft/ui";
import type { ColunaTarefa } from "@craft/ui";
import { Pagina } from "../Pagina";

type Tarefa = {
  id: string;
  nome: string;
  duracao: number;
  inicio: number;
  nivel: number;
  resumo?: boolean;
  predecessoras?: string[];
};

const TAREFAS: Tarefa[] = [
  { id: "1", nome: "Fase 1 — fundações", inicio: 0, duracao: 8, nivel: 0, resumo: true },
  { id: "2", nome: "Escavação", inicio: 0, duracao: 3, nivel: 1 },
  { id: "3", nome: "Blocos", inicio: 3, duracao: 5, nivel: 1, predecessoras: ["2"] },
  { id: "4", nome: "Fase 2 — estrutura", inicio: 8, duracao: 12, nivel: 0, resumo: true },
  { id: "5", nome: "Pilares", inicio: 8, duracao: 6, nivel: 1 },
  { id: "6", nome: "Vigas", inicio: 14, duracao: 6, nivel: 1, predecessoras: ["5"] },
];

/** L04 — GradeTarefas + Gantt lado a lado com rolagem única e ID estável. */
export function GradePag() {
  const [tarefas, setTarefas] = useState(TAREFAS);
  const [ordenacao, setOrdenacao] = useState<{ coluna: string; dir: "asc" | "desc" } | undefined>();

  const colunas: ColunaTarefa<Tarefa>[] = [
    { nome: "nome", rotulo: "Nome", largura: 220 },
    { nome: "duracao", rotulo: "Duração", largura: 90, tipo: "numero", align: "right" },
    { nome: "inicio", rotulo: "Início", largura: 80, tipo: "somenteLeitura", align: "right" },
    { nome: "predecessoras", rotulo: "Predecessoras", largura: 120, tipo: "texto" },
  ];

  return (
    <Pagina
      titulo="Grade de tarefas + Gantt"
      resumo="A tabela do projeto: árvore com recolher, ID estável (recolher/agrupar não renumera), edição inline, colar do Excel pelas colunas visíveis, menu de contexto e cabeçalho com ordenar/filtrar/ocultar — lado a lado com o Gantt numa única rolagem vertical."
      componentes={["GradeTarefas", "Cronograma", "Gantt"]}
      criterios={["U06", "U07", "U14", "U17"]}
      uso={`<Cronograma larguraGrade={420} grade={<GradeTarefas … />}>
  <Gantt inicio="2026-01-05" tarefas={tarefas} />
</Cronograma>`}
    >
      <Cronograma
        larguraGrade={430}
        altura={320}
        grade={
          <GradeTarefas
            linhas={tarefas}
            colunas={colunas}
            ordenacao={ordenacao}
            onOrdenar={(coluna, dir) => setOrdenacao({ coluna, dir })}
            onEditar={(id, coluna, valor) =>
              setTarefas((ts) => ts.map((t) => (t.id === id ? { ...t, [coluna]: coluna === "duracao" ? Number(valor) : valor } : t)))
            }
            onExcluir={(ids) => setTarefas((ts) => ts.filter((t) => !ids.includes(t.id)))}
            onColar={(ancora, valores) => {
              setTarefas((ts) => {
                const copia = [...ts];
                for (const v of valores) {
                  const i = copia.findIndex((t) => t.id === (v.linha === 0 ? ancora.id : String(v.linha)));
                  if (i >= 0 && copia[i]) copia[i] = { ...copia[i]!, [v.coluna]: v.valor } as Tarefa;
                }
                return copia;
              });
            }}
          />
        }
      >
        <Gantt
          inicio="2026-01-05"
          hoje={2}
          tarefas={tarefas.map((t) => ({
            id: t.id,
            nome: t.nome,
            inicio: t.inicio,
            duracao: t.duracao,
            nivel: t.nivel,
            resumo: t.resumo,
            predecessoras: t.predecessoras,
          }))}
          onAlterar={(id, inicio, duracao) =>
            setTarefas((ts) => ts.map((t) => (t.id === id ? { ...t, inicio, duracao } : t)))
          }
        />
      </Cronograma>
    </Pagina>
  );
}

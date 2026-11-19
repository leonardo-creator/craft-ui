import { useMemo, useState } from "react";
import { DockResultados } from "@craft/ui";
import { GradePropriedades } from "@craft/ui";
import { QuadroKanban } from "@craft/ui";
import { TabelaDados, type ColunaTabela } from "@craft/ui";
import { Pagina } from "../Pagina";

type Item = { id: number; nome: string; material: string; dk: number; data: string };

const DADOS: Item[] = [
  { id: 1, nome: "Pilar P1", material: "C25", dk: 40, data: "2026-01-05" },
  { id: 2, nome: "Pilar P2", material: "C30", dk: 40, data: "2026-01-06" },
  { id: 3, nome: "Viga V1", material: "C25", dk: 12.5, data: "2026-01-07" },
  { id: 4, nome: "Viga V2", material: "C30", dk: 12.5, data: "2026-01-08" },
  { id: 5, nome: "Laje L1", material: "C25", dk: 10, data: "2026-01-09" },
];

/** L05 + L06 + L10 + L13 — tabela evoluída, dock de resultados, grade de propriedades e kanban. */
export function DadosPag() {
  const [selecao, setSelecao] = useState<Item | null>(null);
  const [csv, setCsv] = useState<string>();
  const [valores, setValores] = useState({ p1: "12,5;0", p2: "C25" });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [ativo, setAtivo] = useState("r1");

  const colunas = useMemo<ColunaTabela<Item>[]>(
    () => [
      { id: "nome", titulo: "Nome", largura: 140 },
      { id: "material", titulo: "Material", largura: 90 },
      {
        id: "dk",
        titulo: "dk",
        unidade: "cm",
        largura: 90,
        formatar: (l: Item) => `${l.dk.toFixed(1)} cm`,
      },
      { id: "data", titulo: "Data", largura: 110 },
    ],
    [],
  );

  return (
    <Pagina
      titulo="Dados: tabela, propriedades, resultados e quadro"
      resumo="TabelaDados com agrupamento, edição inline, seleção, virtualização e CSV na unidade da tela; DockResultados com abas (nunca empilhados); GradePropriedades com campo ponto x;y e erro nomeado por campo; QuadroKanban acessível por menu."
      componentes={["TabelaDados", "DockResultados", "GradePropriedades", "QuadroKanban"]}
      criterios={["U06", "U07", "U08", "U17"]}
      uso={`<TabelaDados linhas={dados} colunas={colunas} agruparPor="material" aoSelecionar={setSel} aoExportarCSV={(csv) => salvar(csv)} />`}
    >
      <div className="grid gap-4">
        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Tabela de dados (L05)</h3>
          <TabelaDados
            linhas={DADOS}
            colunas={colunas}
            agruparPor="material"
            aoSelecionar={setSelecao}
            aoExportarCSV={(c) => setCsv(c)}
          />
          <p className="text-xs text-texto-2">Selecionado: {selecao?.nome ?? "—"}{csv ? ` · CSV: ${csv.split("\n").length} linhas (unidade da tela)` : ""}</p>
        </section>

        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Grade de propriedades (L10)</h3>
          <GradePropriedades
            campos={[
              { nome: "p1", rotulo: "Posição (x;y)", tipo: "ponto", unidade: "m" },
              { nome: "p2", rotulo: "Material", tipo: "enum", opcoes: [{ valor: "C25", rotulo: "C25" }, { valor: "C30", rotulo: "C30" }] },
            ]}
            valores={valores}
            erros={erros}
            onGravar={(campo, valor) => {
              setValores((v) => ({ ...v, [campo]: valor }));
              setErros((e) => ({ ...e, [campo]: "" }));
            }}
          />
          <p className="text-xs text-texto-2">Digite um ponto inválido (ex.: "12;") para ver o erro nomeado por campo.</p>
        </section>

        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Dock de resultados com abas (L06)</h3>
          <DockResultados
            resultados={[
              { id: "r1", titulo: "Deslocamentos", conteudo: <p className="p-2 text-xs">max 4,2 mm no nó 12</p> },
              { id: "r2", titulo: "Esforços", conteudo: <p className="p-2 text-xs">Md máx 128 kN·m</p>, desatualizado: true },
              { id: "r3", titulo: "Reações", conteudo: <p className="p-2 text-xs">R1 = 92 kN</p> },
            ]}
            ativa={ativo}
            onAtivar={setAtivo}
          />
        </section>

        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Quadro kanban (L13)</h3>
          <QuadroKanban
            colunas={[{ id: "backlog", titulo: "Backlog" }, { id: "fazendo", titulo: "Fazendo" }, { id: "pronto", titulo: "Pronto" }]}
            cartoes={[
              { id: "c1", coluna: "backlog", titulo: "Laje nervurada", tags: ["L121"] },
              { id: "c2", coluna: "fazendo", titulo: "Pilar P1", tags: ["NBR 6118"] },
              { id: "c3", coluna: "pronto", titulo: "Viga V1" },
            ]}
            onMover={(cartao, destino) => alert(`${cartao} → ${destino}`)}
          />
        </section>
      </div>
    </Pagina>
  );
}

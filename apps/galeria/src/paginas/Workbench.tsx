import { useCallback, useMemo, useState } from "react";
import {
  AreaTrabalho,
  Arvore,
  BarraFerramentas,
  BarraStatus,
  Botao,
  GradePropriedades,
  Icone,
  MenuContexto,
  PaletaComandos,
  ProvedorComandos,
  Ribbon,
  Segmentado,
  TabelaDados,
  useBarraFerramentas,
  type ColunaTabela,
  type Densidade,
  type NoArvore,
  type PainelDock,
  type PosicaoBarra,
  type Propriedade,
} from "@craft/ui";
import { comandosDemo, GRUPOS_PADRAO, GUIAS_CONTEXTO, GUIAS_DEMO } from "../comandosDemo";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

function prepararPreferenciasIniciais() {
  try {
    if (typeof window === "undefined") return;
    if (localStorage.getItem("craft-ui:area:vitrine-workbench")) return;
    const estreito = window.matchMedia("(max-width: 1023px)").matches;
    localStorage.setItem(
      "craft-ui:area:vitrine-workbench",
      JSON.stringify({
        tamanhos: { esquerda: 220, direita: 280, baixo: 170 },
        recolhidos: { esquerda: estreito, direita: estreito, baixo: estreito },
        abas: {},
      }),
    );
  } catch {
    /* sem storage: usa padrões do componente */
  }
}
prepararPreferenciasIniciais();

const ARVORE: NoArvore[] = [
  {
    id: "proj",
    rotulo: "Edifício Exemplo",
    icone: "camadas",
    filhos: [
      {
        id: "cob",
        rotulo: "Cobertura",
        icone: "laje",
        info: "z 9,00",
        visivel: true,
        filhos: [
          { id: "v1", rotulo: "V1 20×50", icone: "viga" },
          { id: "v2", rotulo: "V2 20×50", icone: "viga" },
        ],
      },
      {
        id: "p2",
        rotulo: "Pavimento 2",
        icone: "laje",
        info: "z 6,00",
        visivel: true,
        filhos: [
          { id: "p1a", rotulo: "P1 20×40", icone: "pilar" },
          { id: "p2a", rotulo: "P2 20×40", icone: "pilar" },
        ],
      },
      { id: "p1", rotulo: "Pavimento 1", icone: "laje", info: "z 3,00", visivel: true },
      { id: "fund", rotulo: "Fundação", icone: "apoio", info: "z 0,00", visivel: false },
    ],
  },
];

interface LinhaRes {
  id: number;
  barra: string;
  L: number;
  N: number;
  M: number;
  V: number;
  util: number;
}

const LINHAS_RES: LinhaRes[] = Array.from({ length: 14 }, (_, i) => ({
  id: i + 1,
  barra: `B${i + 1}`,
  L: [3, 5, 5.83][i % 3],
  N: Math.round(Math.sin(i) * 3000) / 10,
  M: Math.round(Math.cos(i * 1.3) * 900) / 10,
  V: Math.round(Math.sin(i * 0.7) * 400) / 10,
  util: Math.round((0.35 + ((i * 37) % 70) / 100) * 100) / 100,
}));

const COLUNAS_RES: ColunaTabela<LinhaRes>[] = [
  { id: "barra", titulo: "Barra", largura: 64 },
  { id: "L", titulo: "Comprimento", unidade: "m", tipo: "numero", casas: 2, editavel: true, total: true },
  { id: "N", titulo: "N", unidade: "kN", tipo: "numero", casas: 1, editavel: true },
  { id: "M", titulo: "M", unidade: "kN·m", tipo: "numero", casas: 1, editavel: true },
  { id: "V", titulo: "V", unidade: "kN", tipo: "numero", casas: 1 },
  {
    id: "util",
    titulo: "Utilização",
    tipo: "numero",
    render: (l) => (
      <span className="inline-flex w-full items-center gap-1.5">
        <span className="h-1.5 flex-1 bg-linha">
          <span
            className="block h-full"
            style={{
              width: `${Math.min(l.util, 1) * 100}%`,
              background: l.util > 1 ? "var(--cr-erro)" : l.util > 0.9 ? "var(--cr-alerta)" : "var(--cr-sucesso)",
            }}
          />
        </span>
        <span className="w-10 text-right">{l.util.toFixed(2).replace(".", ",")}</span>
      </span>
    ),
  },
];

const CODIGO_WORKBENCH = `<ProvedorComandos comandos={comandos}>
  <AreaTrabalho
    id="eberick"
    ribbon={<Ribbon id="eberick" guias={GUIAS} guiasContextuais={GUIAS_CTX} contexto={tipoSelecao} />}
    barra={
      <BarraFerramentas
        estado={barra}
        contexto={tipoSelecao}
        personalizando={personalizando}
        onPersonalizando={setPersonalizando}
      />
    }
    posicaoBarra={barra.posicao}
    esquerda={[{ id: "projeto", titulo: "Projeto", conteudo: <Arvore nos={arvore} /> }]}
    direita={[{ id: "props", titulo: "Propriedades", conteudo: <GradePropriedades props={props} /> }]}
    baixo={[{ id: "resultados", titulo: "Resultados", conteudo: <TabelaDados ... /> }]}
    status={<BarraStatus itens={[...]} modos={[...]} />}
  >
    <Desenho />
  </AreaTrabalho>
  <PaletaComandos /> {/* Ctrl+K */}
</ProvedorComandos>`;

const CODIGO_TABELA = `<TabelaDados
  colunas={[
    { id: "barra", titulo: "Barra" },
    { id: "N", titulo: "N", unidade: "kN", tipo: "numero", editavel: true },
    { id: "util", titulo: "Utilização", tipo: "numero", render: (l) => <Barra l={l} /> },
  ]}
  linhas={resultados}
  onEditar={(id, coluna, valor) => atualizar(id, coluna, valor)}
  destaque={(l) => (l.util > 1 ? "critico" : l.util > 0.9 ? "alerta" : null)}
  altura={280}
/>`;

function ListaLog({ itens }: { itens: string[] }) {
  if (!itens.length) {
    return <p className="p-3 text-[12px] leading-relaxed text-texto-3">Execute um comando (clique, atalho ou Ctrl+K)…</p>;
  }
  return (
    <ul className="p-2 font-mono text-[11px] text-texto-2">
      {itens.map((t, i) => (
        <li key={i} className="border-b border-linha py-1 last:border-b-0">
          {t}
        </li>
      ))}
    </ul>
  );
}

function DemoWorkbench() {
  const [logItens, setLogItens] = useState<string[]>([]);
  const log = useCallback(
    (t: string) => setLogItens((xs) => [`${new Date().toLocaleTimeString("pt-BR")}  ${t}`, ...xs].slice(0, 8)),
    [],
  );
  const comandos = useMemo(() => comandosDemo(log), [log]);
  const barra = useBarraFerramentas("vitrine-workbench", GRUPOS_PADRAO);
  const [personalizando, setPersonalizando] = useState(false);
  const [contexto, setContexto] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>("v1");
  const [dim, setDim] = useState({ b: 0.2, h: 0.5, material: "C30" });
  const [linhas, setLinhas] = useState<LinhaRes[]>(() => LINHAS_RES.map((l) => ({ ...l })));
  const [selRes, setSelRes] = useState<number | null>(2);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [modos, setModos] = useState({ grade: true, guias: true, orto: false });

  const props: Propriedade[] = sel
    ? [
        { id: "elemento", rotulo: "Elemento", grupo: "Identificação", valor: sel.toUpperCase(), tipo: "texto" },
        { id: "b", rotulo: "Largura b", grupo: "Seção", valor: dim.b, unidade: "m" },
        { id: "h", rotulo: "Altura h", grupo: "Seção", valor: dim.h, unidade: "m" },
        { id: "mat", rotulo: "Material", grupo: "Seção", valor: dim.material, tipo: "opcao", opcoes: ["C25", "C30", "C35", "C40"] },
        { id: "L", rotulo: "Comprimento", grupo: "Geometria", valor: "5,00 m", tipo: "texto" },
        { id: "rot", rotulo: "Rotação", grupo: "Geometria", valor: 0, sufixo: "°" },
      ]
    : [];

  const esquerda: PainelDock[] = [
    { id: "projeto", titulo: "Projeto", icone: "camadas", conteudo: <Arvore nos={ARVORE} selecionado={sel} onSelecionar={setSel} /> },
    {
      id: "camadas",
      titulo: "Camadas",
      icone: "grade",
      conteudo: (
        <ul className="divide-y divide-linha text-[12px]">
          {[
            ["Lajes", true],
            ["Vigas", true],
            ["Pilares", true],
            ["Fundação", false],
          ].map(([nome, vis]) => (
            <li key={String(nome)} className="flex items-center justify-between px-2 py-1.5">
              <span className={vis ? "text-texto" : "text-texto-3 line-through"}>{nome as string}</span>
              <Icone nome={vis ? "olho" : "olhoFechado"} tamanho={14} className="text-texto-3" />
            </li>
          ))}
        </ul>
      ),
    },
  ];

  const direita: PainelDock[] = [
    {
      id: "props",
      titulo: "Propriedades",
      icone: "config",
      conteudo: (
        <div className="space-y-1.5">
          {sel && <div className="px-2 pt-1 text-[11px] font-semibold text-texto-2">{`Elemento ${sel.toUpperCase()}`}</div>}
          <GradePropriedades
            campos={props.map((p) => ({
              nome: p.id,
              rotulo: p.rotulo,
              tipo: p.tipo === "numero" ? "numero" : p.tipo === "opcao" ? "enum" : "texto",
              opcoes: p.opcoes?.map((o) => ({ valor: o, rotulo: o })),
              unidade: p.unidade,
            }))}
            valores={Object.fromEntries(props.map((p) => [p.id, String(p.valor)]))}
            onGravar={(id, valor) => {
              if (id === "b" || id === "h") setDim((d) => ({ ...d, [id]: Number(valor) }));
              else if (id === "mat") setDim((d) => ({ ...d, material: String(valor) }));
            }}
          />
        </div>
      ),
    },
    { id: "comandos", titulo: "Comandos", icone: "relogio", conteudo: <ListaLog itens={logItens} /> },
  ];

  const baixo: PainelDock[] = [
    {
      id: "resultados",
      titulo: "Resultados",
      icone: "tabela",
      conteudo: (
        <TabelaDados
          colunas={COLUNAS_RES}
          linhas={linhas}
          altura={128}
          selecionada={selRes}
          onSelecionar={setSelRes}
          destaque={(l) => (l.util > 1 ? "critico" : null)}
          onEditar={(id, coluna, valor) => setLinhas((ls) => ls.map((l) => (l.id === id ? { ...l, [coluna]: valor } : l)))}
        />
      ),
    },
    {
      id: "mensagens",
      titulo: "Mensagens",
      icone: "alerta",
      conteudo: <p className="p-2 font-mono text-[11px] text-texto-2">Verificação concluída: 0 erros, 2 avisos.</p>,
    },
  ];

  const svg = (
    <svg
      viewBox="0 0 520 360"
      className="block h-full w-full"
      onClick={(e) => {
        const t = (e.target as Element).getAttribute("data-tipo");
        setContexto(t);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        const t = (e.target as Element).getAttribute("data-tipo");
        if (!t) return;
        setContexto(t);
        setMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      <defs>
        <pattern id="wb-grade" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="var(--cr-linha)" />
        </pattern>
      </defs>
      <rect width="520" height="360" fill="url(#wb-grade)" />
      {[
        [120, 300, 120, 130],
        [400, 300, 400, 130],
        [120, 130, 400, 130],
        [120, 300, 400, 130],
      ].map(([x1, y1, x2, y2], i) => (
        <g key={i}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={16} data-tipo="barra" className="cursor-pointer" />
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={contexto === "barra" ? "var(--cr-contexto)" : "var(--cr-texto-2)"}
            strokeWidth={4}
            pointerEvents="none"
          />
        </g>
      ))}
      {[
        [120, 300],
        [400, 300],
        [120, 130],
        [400, 130],
      ].map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={7}
          fill={contexto === "no" ? "var(--cr-contexto)" : "var(--cr-texto)"}
          data-tipo="no"
          className="cursor-pointer"
        />
      ))}
      <text x={60} y={332} className="fill-texto-3 font-mono text-[11px]">
        Clique numa barra ou nó → comandos contextuais (roxo)
      </text>
      <text x={60} y={348} className="fill-texto-3 font-mono text-[11px]">
        Botão direito → menu de contexto · Ctrl+K → paleta
      </text>
    </svg>
  );

  return (
    <BlocoDemo
      titulo="Workbench ao vivo"
      descricao="Tudo dirigido pelo registro de comandos: barra (arraste a alça ⋮⋮ para encaixar; ⚙ personaliza), ribbon com guia contextual, paleta Ctrl+K de verdade, docks com abas e largura arrastável, árvore navegável por teclado, propriedades editáveis e tabela com edição na célula."
      codigo={CODIGO_WORKBENCH}
      previewClassName=""
    >
      <ProvedorComandos comandos={comandos}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-linha bg-painel px-3 py-2 text-[12px]">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-texto-3">Posição</span>
            <Segmentado<PosicaoBarra>
              rotulo="Posição da barra"
              valor={barra.posicao}
              onChange={(posicao) => barra.definir({ posicao })}
              opcoes={[
                { valor: "topo", rotulo: "Topo" },
                { valor: "esquerda", rotulo: "Esquerda" },
                { valor: "direita", rotulo: "Direita" },
                { valor: "flutuante", rotulo: "Flutuante" },
              ]}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-texto-3">Densidade</span>
            <Segmentado<Densidade>
              rotulo="Densidade da barra"
              valor={barra.densidade}
              onChange={(densidade) => barra.definir({ densidade })}
              opcoes={[
                { valor: "rotulo", rotulo: "Ícone + texto" },
                { valor: "icone", rotulo: "Só ícone" },
              ]}
            />
          </div>
          <Botao icone="config" onClick={() => setPersonalizando(true)}>
            Personalizar
          </Botao>
          <Botao icone="desfazer" onClick={barra.restaurar}>
            Restaurar padrão
          </Botao>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-texto-3">Contexto</span>
            <Segmentado<"nada" | "barra" | "no">
              rotulo="Contexto simulado"
              valor={contexto === "no" ? "no" : contexto === "barra" ? "barra" : "nada"}
              onChange={(v) => setContexto(v === "nada" ? null : v)}
              opcoes={[
                { valor: "nada", rotulo: "Nada" },
                { valor: "barra", rotulo: "Barra" },
                { valor: "no", rotulo: "Nó" },
              ]}
            />
          </div>
          <span className="ml-auto hidden font-mono text-[10px] text-texto-3 lg:inline">Ctrl+K abre a paleta de comandos</span>
        </div>

        <div className="palco-workbench relative h-[540px] overflow-hidden bg-fundo sm:h-[640px]">
          <AreaTrabalho
            id="vitrine-workbench"
            posicaoBarra={barra.posicao}
            ribbon={
              <Ribbon
                id="vitrine-workbench-ribbon"
                guias={GUIAS_DEMO}
                guiasContextuais={GUIAS_CONTEXTO}
                contexto={contexto}
              />
            }
            barra={
              <BarraFerramentas
                estado={barra}
                contexto={contexto}
                personalizando={personalizando}
                onPersonalizando={setPersonalizando}
              />
            }
            esquerda={esquerda}
            direita={direita}
            baixo={baixo}
            status={
              <BarraStatus
                itens={[
                  contexto ?? "nada",
                  sel ? `elemento ${sel.toUpperCase()}` : "sem elemento",
                  `${linhas.length} resultados`,
                  "m · kN",
                ]}
                modos={[
                  { rotulo: "GRADE", ativo: modos.grade, alternar: () => setModos((m) => ({ ...m, grade: !m.grade })) },
                  { rotulo: "GUIAS", ativo: modos.guias, alternar: () => setModos((m) => ({ ...m, guias: !m.guias })) },
                  { rotulo: "ORTO", ativo: modos.orto, alternar: () => setModos((m) => ({ ...m, orto: !m.orto })) },
                ]}
              />
            }
          >
            {svg}
          </AreaTrabalho>
        </div>

        {menu && (
          <MenuContexto
            x={menu.x}
            y={menu.y}
            onFechar={() => setMenu(null)}
            rotulo={contexto === "no" ? "Nó" : "Barra"}
            ids={
              contexto === "no"
                ? ["apoio", "travarNo", "carga", "-", "copiar", "apagar"]
                : ["secao", "carga", "girarEixo", "dividir", "-", "copiar", "mover", "apagar"]
            }
          />
        )}
        <PaletaComandos />
      </ProvedorComandos>
    </BlocoDemo>
  );
}

function DemoTabela() {
  const [linhas, setLinhas] = useState<LinhaRes[]>(() => LINHAS_RES.map((l) => ({ ...l })));
  const [sel, setSel] = useState<number | null>(2);
  return (
    <TabelaDados
      colunas={COLUNAS_RES}
      linhas={linhas}
      altura={280}
      selecionada={sel}
      onSelecionar={setSel}
      destaque={(l) => (l.util > 1 ? "critico" : l.util > 0.9 ? "alerta" : null)}
      onEditar={(id, coluna, valor) => setLinhas((ls) => ls.map((l) => (l.id === id ? { ...l, [coluna]: valor } : l)))}
    />
  );
}

export function Workbench() {
  return (
    <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Engenharia · Workbench"
        titulo="Ribbon, docks e comandos como dados"
        resumo="A casca comum das 7 frentes: barra e ribbon referenciam ids do registro de comandos (a mesma paleta Ctrl+K, menu de contexto e atalhos), docks redimensionáveis com abas, árvore e propriedades sem abrir diálogo, e tabela de dados editável na célula."
      />

      <div className="mt-8 space-y-8">
        <DemoWorkbench />

        <BlocoDemo
          titulo="TabelaDados"
          descricao="Cabeçalho fixo e primeira coluna fixa ao rolar, unidades no cabeçalho, ordenação por clique, filtro, total no rodapé e edição na célula com o mesmo InputEngenharia (duplo clique; Enter desce, Tab anda, Esc cancela)."
          codigo={CODIGO_TABELA}
          previewClassName="bg-area p-3 sm:p-4"
        >
          <DemoTabela />
        </BlocoDemo>
      </div>
    </article>
  );
}

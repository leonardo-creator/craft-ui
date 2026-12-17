import { useState } from "react";
import {
  AreaTexto,
  CampoTexto,
  Combobox,
  ContextMenu,
  MenuDropdown,
  Popover,
  ProvedorTooltip,
  Select,
  Tabs,
  Tooltip,
  type ItemMenuAcao,
  type OpcaoCombobox,
} from "@craft/ui/core";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

const OPCOES_SECAO = [
  { valor: "20×40", rotulo: "20 × 40 cm", grupo: "Vigas" },
  { valor: "20×50", rotulo: "20 × 50 cm", grupo: "Vigas" },
  { valor: "30×60", rotulo: "30 × 60 cm", grupo: "Vigas" },
  { valor: "40×40", rotulo: "40 × 40 cm", grupo: "Pilares" },
  { valor: "50×50", rotulo: "50 × 50 cm", grupo: "Pilares" },
  { valor: "12×30", rotulo: "12 × 30 cm", grupo: "Lajes", desabilitada: true },
];

const OPCOES_COMBO: OpcaoCombobox[] = [
  { valor: "c25", rotulo: "C25", descricao: "Concreto convencional", grupo: "Concreto" },
  { valor: "c30", rotulo: "C30", descricao: "Uso estrutural corrente", grupo: "Concreto" },
  { valor: "c40", rotulo: "C40", descricao: "Alta resistência", grupo: "Concreto" },
  { valor: "ca50", rotulo: "CA-50", descricao: "Aço nervurado", grupo: "Aço" },
  { valor: "ca60", rotulo: "CA-60", descricao: "Aço trefilado", grupo: "Aço" },
];

const OPCOES_MULTI: OpcaoCombobox[] = [
  { valor: "fundacao", rotulo: "Fundação", grupo: "Disciplina" },
  { valor: "estrutura", rotulo: "Estrutura", grupo: "Disciplina" },
  { valor: "hidraulica", rotulo: "Hidráulica", grupo: "Disciplina" },
  { valor: "eletrica", rotulo: "Elétrica", grupo: "Disciplina" },
  { valor: "orcamento", rotulo: "Orçamento", grupo: "Gestão" },
  { valor: "cronograma", rotulo: "Cronograma", grupo: "Gestão" },
  { valor: "qualidade", rotulo: "Qualidade", grupo: "Gestão" },
];

function DemoPopover() {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Popover
        gatilho="Filtros do quadro"
        rotulo="Filtros do quadro"
        aberto={aberto}
        aoAlterarAbertura={setAberto}
        alinhamento="start"
      >
        <div className="w-[260px] space-y-2">
          <p className="text-[12px] font-semibold text-texto">Filtros rápidos</p>
          <p className="text-[11.5px] leading-relaxed text-texto-2">
            Popover ancorado no gatilho com foco, Escape e clique fora controlados pela Base UI.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {["Ativos", "Atrasados", "Críticos", "Concluídos"].map((t) => (
              <span key={t} className="rounded-full border border-linha bg-painel-2 px-2 py-0.5 text-[11px] text-texto-2">
                {t}
              </span>
            ))}
          </div>
        </div>
      </Popover>
      <span className="font-mono text-[11px] text-texto-3">estado: {aberto ? "aberto" : "fechado"}</span>
    </div>
  );
}

function DemoTooltip() {
  return (
    <ProvedorTooltip atraso={120}>
      <div className="flex flex-wrap items-center gap-3">
        <Tooltip conteudo="Recalcula esforços e combinações" atalho="F5">
          <span className="inline-flex h-8 items-center rounded-md border border-linha-forte bg-painel px-3 text-[12px] text-texto">
            Calcular
          </span>
        </Tooltip>
        <Tooltip conteudo="Salva o projeto atual" atalho="Ctrl+S" lado="bottom">
          <span className="inline-flex h-8 items-center rounded-md border border-linha-forte bg-painel px-3 text-[12px] text-texto">
            Salvar
          </span>
        </Tooltip>
        <span className="text-[12px] text-texto-3">Passe o ponteiro ou foque pelo teclado.</span>
      </div>
    </ProvedorTooltip>
  );
}

function DemoSelect() {
  const [secao, setSecao] = useState("30×60");
  return (
    <div className="grid max-w-[420px] gap-3">
      <Select rotulo="Seção padrão" valor={secao} onChange={setSecao} opcoes={OPCOES_SECAO} />
      <p className="font-mono text-[11px] text-texto-3">selecionado: {secao} cm</p>
    </div>
  );
}

function DemoCombobox() {
  const [simples, setSimples] = useState<string | null>("c30");
  const [criados, setCriados] = useState<OpcaoCombobox[]>([]);
  const [multiplos, setMultiplos] = useState<string[]>(["estrutura", "cronograma"]);
  const opcoes = [...OPCOES_COMBO, ...criados];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="min-w-0 space-y-2">
        <Combobox
          rotulo="Combobox simples (com criação)"
          opcoes={opcoes}
          valor={simples}
          onChange={setSimples}
          permitirCriacao
          aoCriar={(texto) =>
            setCriados((lista) =>
              lista.some((o) => o.valor === texto) ? lista : [...lista, { valor: texto, rotulo: texto, grupo: "Criados" }],
            )
          }
          placeholder="Escolha um material…"
          placeholderBusca="Buscar material…"
        />
        <p className="font-mono text-[11px] text-texto-3">material: {simples ?? "—"}</p>
      </div>
      <div className="min-w-0 space-y-2">
        <Combobox
          rotulo="Combobox multi / facetado"
          multiplo
          opcoes={OPCOES_MULTI}
          valores={multiplos}
          onChangeMultiplo={setMultiplos}
          placeholderBusca="Filtrar facetas…"
          textoVazio="Nenhuma faceta encontrada"
        />
        <p className="break-words font-mono text-[11px] text-texto-3">
          {multiplos.length ? multiplos.join(" · ") : "nenhuma faceta selecionada"}
        </p>
      </div>
    </div>
  );
}

function DemoContextMenu() {
  const [ultimo, setUltimo] = useState("—");
  const itens: ItemMenuAcao[] = [
    { id: "copiar", rotulo: "Copiar", atalho: "Ctrl+C", aoSelecionar: () => setUltimo("Copiar") },
    { id: "duplicar", rotulo: "Duplicar", atalho: "Ctrl+D", aoSelecionar: () => setUltimo("Duplicar") },
    { id: "secao", rotulo: "Editar seção", marcado: true, aoSelecionar: () => setUltimo("Editar seção") },
    { separador: true },
    { id: "bloquear", rotulo: "Bloquear", desabilitado: true, aoSelecionar: () => setUltimo("Bloquear") },
    { id: "apagar", rotulo: "Apagar", atalho: "Del", perigo: true, aoSelecionar: () => setUltimo("Apagar") },
  ];
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-start gap-3">
        <ContextMenu itens={itens} rotulo="Ações do elemento" className="min-w-0 flex-1">
          <div className="flex h-24 w-full min-w-0 cursor-context-menu items-center justify-center rounded-md border border-dashed border-linha-forte bg-painel-2 px-3 text-center text-[12px] text-texto-2">
            Clique com o botão direito aqui
          </div>
        </ContextMenu>
        <MenuDropdown rotulo="Ações do projeto" gatilho="Ações" itens={itens} />
      </div>
      <p className="font-mono text-[11px] text-texto-3">última ação: {ultimo}</p>
    </div>
  );
}

function DemoTabs() {
  const [aba, setAba] = useState("geometria");
  const [pilula, setPilula] = useState("lista");
  return (
    <div className="grid gap-5">
      <Tabs
        ariaLabel="Exemplo de abas em linha"
        variante="linha"
        valor={aba}
        onChange={setAba}
        abas={[
          { valor: "geometria", rotulo: "Geometria", conteudo: <p className="text-[12px] text-texto-2">Vão de 5,50 m e seção 20 × 50 cm.</p> },
          { valor: "armadura", rotulo: "Armadura", conteudo: <p className="text-[12px] text-texto-2">4 Ø 16 mm inferiores com estribos Ø 6 c/ 15 cm.</p> },
          { valor: "cargas", rotulo: "Cargas", conteudo: <p className="text-[12px] text-texto-2">Carga distribuída de 12,5 kN/m.</p> },
          { valor: "notas", rotulo: "Notas", conteudo: <p className="text-[12px] text-texto-2">Concreto C30, aço CA-50, cobrimento 2,5 cm.</p> },
        ]}
      />
      <div className="min-w-0">
        <Tabs
          ariaLabel="Exemplo de abas em pílula"
          variante="pilula"
          valor={pilula}
          onChange={setPilula}
          abas={[
            { valor: "lista", rotulo: "Lista", conteudo: <p className="text-[12px] text-texto-2">Visão em lista de tarefas.</p> },
            { valor: "quadro", rotulo: "Quadro", conteudo: <p className="text-[12px] text-texto-2">Visão em quadro por etapa.</p> },
            { valor: "gantt", rotulo: "Gantt", conteudo: <p className="text-[12px] text-texto-2">Visão em cronograma.</p> },
          ]}
        />
      </div>
    </div>
  );
}

function DemoCamposAdaptativos() {
  const [titulo, setTitulo] = useState("Viga V1 — 1º pavimento");
  const [nota, setNota] = useState("Verificar ancoragem no apoio e cobrimento conforme NBR 6118.");
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <CampoTexto
        rotulo="Título do elemento"
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        adaptativo
        contador
        maxLength={48}
        ajuda="Usa field-sizing: content — a largura acompanha o texto."
        erro={titulo.trim() ? undefined : "Informe um título."}
      />
      <AreaTexto
        rotulo="Observações"
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        adaptativo
        contador
        minLinhas={2}
        maxAltura={160}
        ajuda="Altura cresce com o conteúdo até 160px."
      />
    </div>
  );
}

const CODIGO_POPOVER = `<Popover gatilho="Filtros do quadro" rotulo="Filtros do quadro">
  <div className="w-[260px]">…</div>
</Popover>`;

const CODIGO_TOOLTIP = `<ProvedorTooltip atraso={120}>
  <Tooltip conteudo="Recalcula esforços" atalho="F5">
    <span>Calcular</span>
  </Tooltip>
</ProvedorTooltip>`;

const CODIGO_SELECT = `<Select
  rotulo="Seção padrão"
  valor={secao}
  onChange={setSecao}
  opcoes={[
    { valor: "20×50", rotulo: "20 × 50 cm", grupo: "Vigas" },
    { valor: "40×40", rotulo: "40 × 40 cm", grupo: "Pilares" },
  ]}
/>`;

const CODIGO_COMBOBOX = `<Combobox
  rotulo="Material"
  opcoes={opcoes}
  valor={material}
  onChange={setMaterial}
  permitirCriacao
  aoCriar={(texto) => criarOpcao(texto)}
/>

<Combobox
  rotulo="Combobox multi / facetado"
  multiplo
  opcoes={OPCOES_MULTI}
  valores={multiplos}
  onChangeMultiplo={setMultiplos}
/>`;

const CODIGO_MENUS = `<ContextMenu itens={itens} rotulo="Ações do elemento">
  <div>Clique com o botão direito aqui</div>
</ContextMenu>

<MenuDropdown rotulo="Ações do projeto" gatilho="Ações" itens={itens} />`;

const CODIGO_TABS = `<Tabs
  variante="linha"
  valor={aba}
  onChange={setAba}
  abas={[
    { valor: "geometria", rotulo: "Geometria", conteudo: <p>…</p> },
    { valor: "armadura", rotulo: "Armadura", conteudo: <p>…</p> },
  ]}
/>

<Tabs variante="pilula" valor={pilula} onChange={setPilula} abas={abas} />`;

const CODIGO_CAMPOS = `<CampoTexto rotulo="Título do elemento" adaptativo contador maxLength={48}
  value={titulo} onChange={(e) => setTitulo(e.target.value)} />

<AreaTexto rotulo="Observações" adaptativo contador minLinhas={2} maxAltura={160}
  value={nota} onChange={(e) => setNota(e.target.value)} />`;

export function PrimitivasCore() {
  return (
    <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Core · Primitivas Base UI"
        titulo="Primitivas acessíveis para qualquer produto"
        resumo="Popover, Tooltip, Select, Combobox, menus de contexto/dropdown, abas e campos adaptativos vêm de @craft/ui/core com foco, teclado e overlays consistentes em toda a Plataforma Universal."
      />
      <div className="mt-8 space-y-8">
        <BlocoDemo titulo="Popover" descricao="Painel ancorado no gatilho com abertura controlada e fechamento por Escape ou clique fora." codigo={CODIGO_POPOVER}>
          <DemoPopover />
        </BlocoDemo>
        <BlocoDemo titulo="Tooltip" descricao="Dica com atalho opcional, aberta por ponteiro ou foco e compartilhando atraso entre gatilhos." codigo={CODIGO_TOOLTIP}>
          <DemoTooltip />
        </BlocoDemo>
        <BlocoDemo titulo="Select" descricao="Listbox com grupos, opções desabilitadas, indicador de seleção e navegação por teclado." codigo={CODIGO_SELECT}>
          <DemoSelect />
        </BlocoDemo>
        <BlocoDemo titulo="Combobox" descricao="Busca sem acento, criação de opção, modo múltiplo com chips removíveis e agrupamento por faceta." codigo={CODIGO_COMBOBOX}>
          <DemoCombobox />
        </BlocoDemo>
        <BlocoDemo titulo="ContextMenu e MenuDropdown" descricao="Menu de contexto por botão direito e menu dropdown por gatilho, com atalhos, item marcado, separador e ação destrutiva." codigo={CODIGO_MENUS}>
          <DemoContextMenu />
        </BlocoDemo>
        <BlocoDemo titulo="Tabs" descricao="Abas em linha e em pílula com indicador animado, ativação por foco e painéis controlados." codigo={CODIGO_TABS}>
          <DemoTabs />
        </BlocoDemo>
        <BlocoDemo titulo="CampoTexto e AreaTexto" descricao="Campos com contador, ajuda, erro em linha e field-sizing: content para acompanhar o conteúdo digitado." codigo={CODIGO_CAMPOS}>
          <DemoCamposAdaptativos />
        </BlocoDemo>
      </div>
    </article>
  );
}

import { useState } from "react";
import {
  BadgeOverflow,
  BarraAcoesFlutuante,
  DateRangePicker,
  Dropzone,
  Editable,
  PromptComposer,
  SegmentedControl,
  SidebarNav,
  StatCard,
  Stepper,
  TimePicker,
  type ArquivoDropzone,
  type IntervaloDatas,
  type ItemSidebarNav,
} from "@craft/ui/app";
import { Botao } from "@craft/ui/core";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

function DemoMiniApp() {
  const [ativo, setAtivo] = useState("painel");
  const [recolhida, setRecolhida] = useState(false);
  const itens: ItemSidebarNav[] = [
    { id: "painel", rotulo: "Painel", icone: "grade", ativo: ativo === "painel", aoClicar: () => setAtivo("painel") },
    { id: "obras", rotulo: "Obras", icone: "projetos", ativo: ativo === "obras", aoClicar: () => setAtivo("obras") },
    { id: "medicoes", rotulo: "Medições", icone: "tabela", ativo: ativo === "medicoes", aoClicar: () => setAtivo("medicoes") },
    { id: "cronograma", rotulo: "Cronograma", icone: "relogio", ativo: ativo === "cronograma", aoClicar: () => setAtivo("cronograma") },
    { id: "config", rotulo: "Configurações", icone: "config", ativo: ativo === "config", aoClicar: () => setAtivo("config") },
  ];
  return (
    <div className="flex h-[280px] min-w-0 overflow-hidden rounded-md border border-linha bg-fundo">
      <SidebarNav
        itens={itens}
        titulo="Obras"
        iconeTitulo="projetos"
        recolhida={recolhida}
        onAlternarRecolher={() => setRecolhida((v) => !v)}
        className="shrink-0"
      />
      <div className="min-w-0 flex-1 p-3 sm:p-4">
        <div className="truncate text-[13px] font-semibold text-texto">{ativo}</div>
        <p className="mt-1 text-[12px] leading-relaxed text-texto-2">
          Conteúdo da seção em miniatura. Use o botão no rodapé da barra para recolher e expandir.
        </p>
        <div className="mt-3 grid gap-2">
          <div className="h-2 w-2/3 rounded bg-painel-2" />
          <div className="h-2 w-1/2 rounded bg-painel-2" />
          <div className="h-2 w-3/4 rounded bg-painel-2" />
        </div>
      </div>
    </div>
  );
}

function DemoStats() {
  const [carregando, setCarregando] = useState(false);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Botao onClick={() => setCarregando((v) => !v)}>{carregando ? "Mostrar dados" : "Simular carregamento"}</Botao>
        <span className="text-[12px] text-texto-3">StatCard exibe skeleton com aria-busy enquanto carrega.</span>
      </div>
      <div className="grid min-w-0 gap-3 sm:grid-cols-3">
        <StatCard
          rotulo="Avanço físico"
          valor={62.4}
          unidade="%"
          casas={1}
          anterior={55.1}
          comparadoA="mês anterior"
          serie={[48, 51, 53, 56, 58, 60, 62]}
          icone="grafico"
          carregando={carregando}
        />
        <StatCard
          rotulo="Custo realizado"
          valor={1284500}
          unidade="R$"
          casas={0}
          anterior={1180200}
          melhorQuando="menor"
          comparadoA="mês anterior"
          serie={[1120, 1140, 1170, 1200, 1230, 1260, 1284]}
          icone="quantitativo"
          carregando={carregando}
        />
        <StatCard
          rotulo="Prazo restante"
          valor={42}
          unidade="dias"
          anterior={58}
          melhorQuando="menor"
          comparadoA="ontem"
          serie={[58, 55, 52, 50, 47, 45, 42]}
          icone="calendario"
          carregando={carregando}
        />
      </div>
    </div>
  );
}

const ITENS_SELECAO = [
  { id: "q1", nome: "Quantitativo — Fundação", peso: "R$ 184.200" },
  { id: "q2", nome: "Quantitativo — Estrutura", peso: "R$ 612.480" },
  { id: "q3", nome: "Quantitativo — Alvenaria", peso: "R$ 246.900" },
  { id: "q4", nome: "Quantitativo — Instalações", peso: "R$ 318.750" },
];

function DemoBarraFlutuante() {
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [mensagem, setMensagem] = useState("—");
  const alternar = (id: string) =>
    setSelecionados((lista) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]));
  return (
    <div className="grid gap-3">
      <ul className="divide-y divide-linha overflow-hidden rounded-md border border-linha bg-painel">
        {ITENS_SELECAO.map((item) => (
          <li key={item.id}>
            <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-[12px] text-texto hover:bg-painel-2">
              <input
                type="checkbox"
                checked={selecionados.includes(item.id)}
                onChange={() => alternar(item.id)}
                className="h-3.5 w-3.5 shrink-0 accent-[var(--cr-acento)]"
              />
              <span className="min-w-0 flex-1 truncate">{item.nome}</span>
              <span className="shrink-0 font-mono text-[10.5px] text-texto-3">{item.peso}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="font-mono text-[11px] text-texto-3">
        Selecionados: {selecionados.length} · última ação: {mensagem}
      </p>
      <p className="text-[12px] text-texto-3">
        Marque itens para exibir a barra flutuante. Ela some ao limpar seleção ou pressionar Esc.
      </p>
      <BarraAcoesFlutuante
        contagem={selecionados.length}
        rotulo="Ações dos quantitativos"
        aoLimpar={() => setSelecionados([])}
        acoes={[
          {
            id: "arquivar",
            rotulo: "Arquivar",
            icone: "salvar",
            aoExecutar: () => {
              setMensagem(`Arquivar ${selecionados.length} item(ns)`);
              setSelecionados([]);
            },
          },
          {
            id: "exportar",
            rotulo: "Exportar",
            icone: "exportar",
            aoExecutar: () => {
              setMensagem(`Exportar ${selecionados.length} item(ns)`);
              setSelecionados([]);
            },
          },
          {
            id: "apagar",
            rotulo: "Apagar",
            icone: "apagar",
            perigo: true,
            aoExecutar: () => {
              setMensagem(`Apagar ${selecionados.length} item(ns)`);
              setSelecionados([]);
            },
          },
        ]}
      />
    </div>
  );
}

function DemoEditable() {
  const [nome, setNome] = useState("Edifício Aurora");
  return (
    <div className="grid max-w-[420px] gap-2">
      <div className="flex flex-wrap items-center gap-2 text-[12px] text-texto-2">
        Projeto:
        <Editable
          valor={nome}
          onConfirmar={setNome}
          validar={(valor) => (valor.trim().length < 3 ? "Use ao menos 3 caracteres." : null)}
          rotulo="Editar nome do projeto"
          editavel
        />
      </div>
      <p className="text-[11px] text-texto-3">Clique no nome, Enter ou F2 edita; Enter confirma e Esc cancela.</p>
    </div>
  );
}

function DemoSegmentedControl() {
  const [periodo, setPeriodo] = useState<"dia" | "semana" | "mes">("semana");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SegmentedControl<"dia" | "semana" | "mes">
        rotulo="Período de análise"
        valor={periodo}
        onChange={setPeriodo}
        opcoes={[
          { valor: "dia", rotulo: "Dia" },
          { valor: "semana", rotulo: "Semana" },
          { valor: "mes", rotulo: "Mês" },
        ]}
      />
      <span className="font-mono text-[11px] text-texto-3">período: {periodo}</span>
    </div>
  );
}

function DemoDatasHoras() {
  const [intervalo, setIntervalo] = useState<IntervaloDatas>({ inicio: null, fim: null });
  const [hora, setHora] = useState("09:00");
  const formatar = (data: Date | null) => (data ? data.toLocaleDateString("pt-BR") : "—");
  return (
    <div className="flex flex-wrap items-start gap-4">
      <div className="grid min-w-0 gap-1.5">
        <span className="text-[12px] text-texto-2">Período de medição</span>
        <DateRangePicker valor={intervalo} onChange={setIntervalo} rotulo="Selecionar período de medição" />
        <span className="font-mono text-[11px] text-texto-3">
          {formatar(intervalo.inicio)} – {formatar(intervalo.fim)}
        </span>
      </div>
      <div className="grid min-w-0 gap-1.5">
        <span className="text-[12px] text-texto-2">Horário da inspeção</span>
        <TimePicker valor={hora} onChange={setHora} rotulo="Horário da inspeção" passo={15} />
        <span className="font-mono text-[11px] text-texto-3">{hora}</span>
      </div>
    </div>
  );
}

function DemoDropzone() {
  const [arquivos, setArquivos] = useState<ArquivoDropzone[]>([]);
  return (
    <div className="max-w-[560px] min-w-0">
      <Dropzone
        aceitar={[".pdf", ".dwg", ".ifc", "image/*"]}
        maxBytes={5 * 1024 * 1024}
        arquivos={arquivos}
        onChange={setArquivos}
        ajuda="Envie plantas, memoriais ou fotos da obra."
        instrucao="Arraste os arquivos do projeto para cá"
      />
    </div>
  );
}

function DemoStepper() {
  const [etapa, setEtapa] = useState("arquivos");
  const etapas = [
    { id: "dados", rotulo: "Dados do projeto", descricao: "Cliente e responsável técnico" },
    { id: "arquivos", rotulo: "Arquivos", descricao: "Plantas e memoriais" },
    { id: "revisao", rotulo: "Revisão", descricao: "Conferência de quantitativos" },
    { id: "envio", rotulo: "Envio", descricao: "Publicação da proposta" },
  ];
  return (
    <div className="min-w-0">
      <Stepper etapas={etapas} estadoAtual={etapa} onEtapa={setEtapa} orientacao="vertical" rotulo="Etapas do onboarding" />
    </div>
  );
}

function DemoBadgeOverflow() {
  return (
    <div className="min-w-0">
      <BadgeOverflow
        itens={["Concreto C30", "Aço CA-50", "Cobrimento 2,5 cm", "NBR 6118", "NBR 6123", "NBR 8681", "CAA II", "Classe 2"]}
        maxVisiveis={3}
        rotulo="Mais especificações"
      />
    </div>
  );
}

interface MensagemIA {
  id: number;
  modo: string;
  texto: string;
}

function DemoPromptComposer() {
  const [texto, setTexto] = useState("");
  const [mensagens, setMensagens] = useState<MensagemIA[]>([]);
  return (
    <div className="grid max-w-[640px] min-w-0 gap-3">
      <PromptComposer
        valor={texto}
        onChange={setTexto}
        modoInicial="explicar"
        modos={[
          { valor: "explicar", rotulo: "Explicar" },
          { valor: "gerar", rotulo: "Gerar memorial" },
          { valor: "revisar", rotulo: "Revisar norma" },
        ]}
        placeholder="Pergunte à IA sobre o projeto… (Enter envia, Shift+Enter quebra linha)"
        onEnviar={(conteudo, modo) => {
          setMensagens((lista) => [
            { id: Date.now(), modo: modo ?? "explicar", texto: conteudo },
            ...lista,
          ]);
        }}
      />
      <ul className="grid gap-2">
        {mensagens.length === 0 ? (
          <li className="text-[12px] text-texto-3">Nenhuma mensagem enviada ainda.</li>
        ) : (
          mensagens.slice(0, 5).map((m) => (
            <li key={m.id} className="min-w-0 rounded-md border border-linha bg-painel px-3 py-2">
              <span className="font-mono text-[10px] uppercase tracking-wide text-acento">{m.modo}</span>
              <p className="mt-0.5 break-words text-[12px] text-texto-2">{m.texto}</p>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

const CODIGO_SIDEBAR = `<SidebarNav
  itens={itens}
  titulo="Obras"
  iconeTitulo="projetos"
  recolhida={recolhida}
  onAlternarRecolher={() => setRecolhida(!recolhida)}
/>`;

const CODIGO_STATS = `<StatCard
  rotulo="Avanço físico"
  valor={62.4}
  unidade="%"
  casas={1}
  anterior={55.1}
  serie={[48, 51, 53, 56, 58, 60, 62]}
  carregando={carregando}
/>`;

const CODIGO_BARRA = `<BarraAcoesFlutuante
  contagem={selecionados.length}
  aoLimpar={() => setSelecionados([])}
  acoes={[
    { id: "arquivar", rotulo: "Arquivar", icone: "salvar", aoExecutar: arquivar },
    { id: "apagar", rotulo: "Apagar", icone: "apagar", perigo: true, aoExecutar: apagar },
  ]}
/>`;

const CODIGO_EDITABLE = `<Editable valor={nome} onConfirmar={setNome} editavel
  validar={(v) => (v.trim().length < 3 ? "Use ao menos 3 caracteres." : null)} />

<SegmentedControl valor={periodo} onChange={setPeriodo}
  opcoes={[{ valor: "dia", rotulo: "Dia" }, { valor: "semana", rotulo: "Semana" }]} />`;

const CODIGO_DATAS = `<DateRangePicker valor={intervalo} onChange={setIntervalo} />
<TimePicker valor={hora} onChange={setHora} passo={15} />

<Dropzone
  aceitar={[".pdf", ".dwg", ".ifc", "image/*"]}
  maxBytes={5 * 1024 * 1024}
  arquivos={arquivos}
  onChange={setArquivos}
/>`;

const CODIGO_STEPPER = `<Stepper etapas={etapas} estadoAtual={etapa} onEtapa={setEtapa} orientacao="vertical" />

<BadgeOverflow itens={especificacoes} maxVisiveis={3} rotulo="Mais especificações" />`;

const CODIGO_PROMPT = `<PromptComposer
  valor={texto}
  onChange={setTexto}
  modos={[
    { valor: "explicar", rotulo: "Explicar" },
    { valor: "gerar", rotulo: "Gerar memorial" },
  ]}
  onEnviar={(conteudo, modo) => enviarParaIA(conteudo, modo)}
/>`;

export function ProdutoSaaS() {
  return (
    <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Produto · App / SaaS & IA"
        titulo="Blocos prontos para produtos e dashboards"
        resumo="A camada @craft/ui/app reúne casca de aplicação, KPIs, seleção em lote, edição inline, filtros de período, upload, etapas, badges e um composer de prompts para apps com IA — tudo responsivo de 390px a 1440px."
      />
      <div className="mt-8 space-y-8">
        <BlocoDemo
          titulo="SidebarNav em miniatura"
          descricao="Navegação lateral com ícones, item ativo, estado recolhido e alternância pelo rodapé — a mesma peça usada dentro do AppShell."
          codigo={CODIGO_SIDEBAR}
        >
          <DemoMiniApp />
        </BlocoDemo>
        <BlocoDemo
          titulo="StatCard"
          descricao="KPIs com variação comparativa, sparkline, ícone e estado de carregamento acessível."
          codigo={CODIGO_STATS}
        >
          <DemoStats />
        </BlocoDemo>
        <BlocoDemo
          titulo="BarraAcoesFlutuante"
          descricao="A barra só aparece quando há itens selecionados, permite limpar tudo com um clique ou Esc e quebra em linhas no mobile sem cortar."
          codigo={CODIGO_BARRA}
        >
          <DemoBarraFlutuante />
        </BlocoDemo>
        <BlocoDemo
          titulo="Editable e SegmentedControl"
          descricao="Edição inline com validação e Enter/Esc, e controle segmentado acessível com setas do teclado."
          codigo={CODIGO_EDITABLE}
        >
          <div className="grid gap-5">
            <DemoEditable />
            <DemoSegmentedControl />
          </div>
        </BlocoDemo>
        <BlocoDemo
          titulo="DateRangePicker, TimePicker e Dropzone"
          descricao="Seletor de período com presets e calendário nativo, horário com passo configurável e área de envio com validação de formato e tamanho."
          codigo={CODIGO_DATAS}
        >
          <div className="grid gap-5">
            <DemoDatasHoras />
            <DemoDropzone />
          </div>
        </BlocoDemo>
        <BlocoDemo
          titulo="Stepper e BadgeOverflow"
          descricao="Etapas navegáveis por teclado e lista de badges com popover para os itens excedentes."
          codigo={CODIGO_STEPPER}
        >
          <div className="grid gap-5">
            <DemoStepper />
            <DemoBadgeOverflow />
          </div>
        </BlocoDemo>
        <BlocoDemo
          titulo="PromptComposer"
          descricao="Composer com textarea adaptativo, modos de resposta, envio por Enter e histórico das últimas mensagens."
          codigo={CODIGO_PROMPT}
        >
          <DemoPromptComposer />
        </BlocoDemo>
      </div>
    </article>
  );
}

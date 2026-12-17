import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BadgeOverflow,
  BarraAcoesFlutuante,
  DateRangePicker,
  Dropzone,
  Editable,
  Etiqueta,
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
import { Botao, Icone } from "@craft/ui/core";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

type SecaoApp = "visao" | "faturas" | "equipe" | "ia";
type TomStatus = "neutro" | "info" | "sucesso" | "alerta" | "erro";

function CabecalhoPainel({ titulo, subtitulo, acao }: { titulo: string; subtitulo: string; acao?: ReactNode }) {
  return (
    <header className="mb-3 flex min-w-0 max-w-full flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="truncate text-[13px] font-semibold text-texto">{titulo}</h3>
        <p className="mt-0.5 text-[11.5px] leading-snug text-texto-3">{subtitulo}</p>
      </div>
      {acao && <div className="min-w-0 shrink-0">{acao}</div>}
    </header>
  );
}
function PainelVisao() {
  const [carregando, setCarregando] = useState(false);
  const [revisao, setRevisao] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  function atualizarMetricas() {
    if (carregando) return;
    setCarregando(true);
    timer.current = window.setTimeout(() => {
      setCarregando(false);
      setRevisao((r) => r + 1);
      timer.current = null;
    }, 650);
  }

  const mrr = 48920 + revisao * 140;

  return (
    <div className="min-w-0 max-w-full">
      <CabecalhoPainel
        titulo="Visão geral"
        subtitulo={revisao > 0 ? "Métricas sincronizadas agora mesmo." : "Aurora Cloud · dezembro de 2026"}
        acao={
          <Botao variante="secundario" icone="processar" onClick={atualizarMetricas} disabled={carregando} className="min-w-0 rounded-md text-[11.5px]">
            {carregando ? "Atualizando…" : "Atualizar métricas"}
          </Botao>
        }
      />

      <div className="grid min-w-0 max-w-full gap-2 lg:grid-cols-3">
        <StatCard
          rotulo="MRR (R$)"
          valor={mrr}
          unidade="/mês"
          anterior={44100}
          comparadoA="mês anterior"
          serie={[41200, 42800, 44100, 45200, 46700, 47800, 48920]}
          icone="grafico"
          carregando={carregando}
          className="min-w-0 max-w-full rounded-md"
        />
        <StatCard
          rotulo="Churn mensal"
          valor={2.1}
          unidade="%"
          casas={1}
          anterior={2.6}
          melhorQuando="menor"
          comparadoA="mês anterior"
          serie={[3.4, 3.1, 2.9, 2.7, 2.5, 2.3, 2.1]}
          icone="alerta"
          carregando={carregando}
          className="min-w-0 max-w-full rounded-md"
        />
        <StatCard
          rotulo="Clientes ativos"
          valor={312}
          anterior={283}
          comparadoA="mês anterior"
          serie={[268, 274, 283, 291, 298, 305, 312]}
          icone="pessoa"
          carregando={carregando}
          className="min-w-0 max-w-full rounded-md"
        />
      </div>
      <div className="mt-3 min-w-0 max-w-full overflow-hidden rounded-md border border-linha bg-painel">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-linha bg-painel-2 px-2.5 py-1.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Movimentos recentes</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-texto-3">
            <span className="h-1.5 w-1.5 rounded-full bg-sucesso" aria-hidden="true" />
            SLA em dia
          </span>
        </div>
        <ul className="min-w-0 divide-y divide-linha">
          {[
            { id: "m1", titulo: "Fatura #2026-0418 · Studio Aurora", detalhe: "R$ 2.490,00 · vence hoje", status: "Pendente", tom: "alerta" as TomStatus },
            { id: "m2", titulo: "Onboarding · Construtora Vega", detalhe: "3 de 5 etapas concluídas", status: "Em andamento", tom: "info" as TomStatus },
            { id: "m3", titulo: "Fatura #2026-0417 · Hidro Projetos", detalhe: "R$ 8.900,00 · paga via Pix", status: "Paga", tom: "sucesso" as TomStatus },
            { id: "m4", titulo: "Assinatura Pro · 18 assentos", detalhe: "Renovação automática em 3 dias", status: "Renovação", tom: "info" as TomStatus },
            { id: "m5", titulo: "Fatura #2026-0412 · Instala Sul", detalhe: "R$ 1.280,00 · 6 dias em atraso", status: "Vencida", tom: "erro" as TomStatus },
          ].map((mov) => (
            <li key={mov.id} className="flex min-w-0 max-w-full flex-wrap items-center gap-2 px-2.5 py-2">
              <span className="min-w-0 flex-1 basis-40">
                <span className="block truncate text-[12px] font-medium text-texto">{mov.titulo}</span>
                <span className="mt-0.5 block truncate text-[11px] text-texto-3">{mov.detalhe}</span>
              </span>
              <Etiqueta tom={mov.tom}>{mov.status}</Etiqueta>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 grid min-w-0 max-w-full gap-2 sm:grid-cols-2">
        <div className="min-w-0 rounded-md border border-linha bg-painel p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-texto-2">Meta trimestral de MRR</span>
            <span className="font-mono text-[11px] font-semibold text-acento">63%</span>
          </div>
          <div className="mt-2 h-1.5 min-w-0 overflow-hidden rounded-full bg-painel-2">
            <div className="h-full w-[63%] rounded-full bg-acento" />
          </div>
        </div>
        <div className="min-w-0 rounded-md border border-linha bg-painel p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-texto-2">SLA de resposta</span>
            <span className="font-mono text-[11px] font-semibold text-sucesso">1h12</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-texto-3">99,98% das chamadas respondidas no prazo.</p>
        </div>
      </div>
    </div>
  );
}
type StatusFatura = "paga" | "pendente" | "vencida";

interface Fatura {
  id: string;
  cliente: string;
  valor: string;
  vencimento: string;
  status: StatusFatura;
}

const FATURAS_INICIAIS: Fatura[] = [
  { id: "INV-2026-0418", cliente: "Studio Aurora Arquitetura", valor: "R$ 2.490,00", vencimento: "18/12/2026", status: "pendente" },
  { id: "INV-2026-0417", cliente: "Construtora Vega Ltda.", valor: "R$ 8.900,00", vencimento: "15/12/2026", status: "paga" },
  { id: "INV-2026-0412", cliente: "Hidro Projetos ME", valor: "R$ 1.280,00", vencimento: "10/12/2026", status: "vencida" },
  { id: "INV-2026-0408", cliente: "Instala Sul Engenharia", valor: "R$ 4.150,00", vencimento: "05/12/2026", status: "paga" },
];

const STATUS_FATURA: Record<StatusFatura, { rotulo: string; tom: TomStatus }> = {
  paga: { rotulo: "Paga", tom: "sucesso" },
  pendente: { rotulo: "Pendente", tom: "alerta" },
  vencida: { rotulo: "Vencida", tom: "erro" },
};
function PainelFaturas() {
  const [faturas, setFaturas] = useState<Fatura[]>(FATURAS_INICIAIS);
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const alternar = (id: string) => {
    setMensagem(null);
    setSelecionadas((lista) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]));
  };

  function marcarComoPagas() {
    setFaturas((lista) =>
      lista.map((fatura) => (selecionadas.includes(fatura.id) ? { ...fatura, status: "paga" } : fatura)),
    );
    setMensagem(`${selecionadas.length} fatura(s) marcada(s) como paga(s).`);
    setSelecionadas([]);
  }

  function enviarCobranca() {
    setMensagem(`Cobrança enviada para ${selecionadas.length} cliente(s).`);
    setSelecionadas([]);
  }

  function exportarSelecao() {
    setMensagem(`CSV gerado com ${selecionadas.length} fatura(s).`);
    setSelecionadas([]);
  }

  return (
    <div className="min-w-0 max-w-full">
      <CabecalhoPainel titulo="Faturas" subtitulo="Dezembro de 2026 · 4 faturas emitidas" />

      <div className="min-w-0 max-w-full overflow-hidden rounded-md border border-linha bg-painel">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-linha bg-painel-2 px-2.5 py-2">
          <span className="text-[11.5px] text-texto-2">
            Em aberto: <span className="font-mono font-semibold text-texto">R$ 3.770,00</span>
          </span>
          <span className="font-mono text-[10.5px] text-texto-3">Selecionadas: {selecionadas.length}</span>
        </div>
        {selecionadas.length > 0 && (
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5 border-b border-acento-borda bg-acento-suave px-2.5 py-2">
            <span className="mr-1 text-[11.5px] font-semibold tabular-nums text-acento">{selecionadas.length} selecionada(s)</span>
            <button
              type="button"
              onClick={marcarComoPagas}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-acento-borda bg-painel px-2 text-[11px] font-medium text-texto transition-colors hover:border-acento motion-reduce:transition-none"
            >
              <Icone nome="ok" tamanho={12} />
              Marcar como pagas
            </button>
            <button
              type="button"
              onClick={enviarCobranca}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-acento-borda bg-painel px-2 text-[11px] text-texto transition-colors hover:border-acento motion-reduce:transition-none"
            >
              <Icone nome="enviar" tamanho={12} />
              Enviar cobrança
            </button>
            <button
              type="button"
              onClick={exportarSelecao}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-acento-borda bg-painel px-2 text-[11px] text-texto transition-colors hover:border-acento motion-reduce:transition-none"
            >
              <Icone nome="exportar" tamanho={12} />
              Baixar CSV
            </button>
          </div>
        )}
        <ul className="min-w-0 divide-y divide-linha">
          {faturas.map((fatura) => {
            const marcada = selecionadas.includes(fatura.id);
            return (
              <li key={fatura.id} className={`min-w-0 max-w-full ${marcada ? "bg-acento-suave/50" : ""}`}>
                <label className="flex min-w-0 max-w-full cursor-pointer flex-wrap items-center gap-2.5 px-2.5 py-2 hover:bg-painel-2/70">
                  <input
                    type="checkbox"
                    checked={marcada}
                    onChange={() => alternar(fatura.id)}
                    aria-label={`Selecionar fatura ${fatura.id}`}
                    className="h-3.5 w-3.5 shrink-0 accent-[var(--cr-acento)]"
                  />
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono text-[10px] text-texto-3">{fatura.id}</span>
                      <span className="min-w-0 truncate text-[12px] font-medium text-texto">{fatura.cliente}</span>
                    </span>
                    <span className="mt-0.5 block font-mono text-[10.5px] text-texto-3">
                      {fatura.valor} · vence {fatura.vencimento}
                    </span>
                  </span>
                  <Etiqueta tom={STATUS_FATURA[fatura.status].tom}>{STATUS_FATURA[fatura.status].rotulo}</Etiqueta>
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      {mensagem && (
        <p role="status" className="mt-2 flex min-w-0 items-center gap-1.5 rounded-md border border-sucesso/40 bg-sucesso/10 px-2.5 py-1.5 text-[11px] text-sucesso">
          <Icone nome="ok" tamanho={13} className="shrink-0" />
          <span className="min-w-0">{mensagem}</span>
        </p>
      )}
    </div>
  );
}
interface MembroEquipe {
  id: string;
  nome: string;
  email: string;
  iniciais: string;
  papel: string;
  permissoes: string[];
}

const EQUIPE_INICIAL: MembroEquipe[] = [
  { id: "e1", nome: "Ana Prado", email: "ana@auroraengenharia.com.br", iniciais: "AP", papel: "Administradora", permissoes: ["Faturas", "Equipe", "Relatórios", "API", "Billing", "Auditoria"] },
  { id: "e2", nome: "Bruno Lima", email: "bruno@auroraengenharia.com.br", iniciais: "BL", papel: "Financeiro", permissoes: ["Faturas", "Relatórios", "Exportar", "Billing"] },
  { id: "e3", nome: "Carla Nunes", email: "carla@auroraengenharia.com.br", iniciais: "CN", papel: "Suporte", permissoes: ["Clientes", "Faturas", "Relatórios", "Chamados"] },
  { id: "e4", nome: "Diego Reis", email: "diego@auroraengenharia.com.br", iniciais: "DR", papel: "Desenvolvedor", permissoes: ["API", "Webhooks", "Logs", "Integrações", "SSO"] },
];
function PainelEquipe() {
  const [equipe, setEquipe] = useState<MembroEquipe[]>(EQUIPE_INICIAL);

  function renomearPapel(id: string, papel: string) {
    setEquipe((lista) => lista.map((membro) => (membro.id === id ? { ...membro, papel: papel.trim() } : membro)));
  }

  return (
    <div className="min-w-0 max-w-full">
      <CabecalhoPainel titulo="Equipe" subtitulo="6 assentos ativos · clique no papel para renomear inline" />

      <ul className="min-w-0 max-w-full divide-y divide-linha overflow-hidden rounded-md border border-linha bg-painel">
        {equipe.map((membro) => (
          <li
            key={membro.id}
            className="grid min-w-0 max-w-full gap-2 px-2.5 py-2.5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1.25fr)] md:items-center"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-acento-borda bg-acento-suave font-mono text-[10.5px] font-semibold text-acento">
                {membro.iniciais}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-medium text-texto">{membro.nome}</span>
                <span className="block truncate text-[10.5px] text-texto-3">{membro.email}</span>
              </span>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-texto-3">Papel</span>
              <Editable
                valor={membro.papel}
                onConfirmar={(valor) => renomearPapel(membro.id, valor)}
                validar={(valor) => (valor.trim().length < 3 ? "Use ao menos 3 caracteres." : null)}
                rotulo={`Renomear papel de ${membro.nome}`}
                className="min-w-0 max-w-full rounded-md border border-linha bg-painel-2 px-2 py-0.5 text-[11.5px] font-medium text-texto"
              />
            </div>

            <div className="flex min-w-0 max-w-full items-center md:justify-end">
              <BadgeOverflow
                itens={membro.permissoes}
                maxVisiveis={3}
                rotulo={`Mais permissões de ${membro.nome}`}
                className="min-w-0 max-w-full"
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
interface MensagemChat {
  id: number;
  autor: "usuario" | "assistente";
  modo?: string;
  texto: string;
}

function respostaSimulada(pergunta: string, modo: string): string {
  const texto = pergunta.toLocaleLowerCase("pt-BR");
  if (texto.includes("mrr") || texto.includes("receita") || texto.includes("trimestre")) {
    return "O MRR fechou em R$ 48.920 (+10,9% vs. mês anterior), puxado por 18 novos assentos Pro e 2 upgrades para Empresa. A meta trimestral está em 63%.";
  }
  if (texto.includes("churn") || texto.includes("cancel")) {
    return "O churn mensal caiu para 2,1% (de 2,6%). As 3 saídas foram de planos Essencial sem uso de relatórios — o alerta de onboarding antecipou 2 delas.";
  }
  if (texto.includes("cobrança") || texto.includes("vencida") || texto.includes("fatura")) {
    return "Assunto: Fatura #2026-0412 em aberto. Prezado cliente, identificamos o vencimento em 10/12 e 6 dias de atraso. Segue o link seguro para regularização via Pix ou cartão.";
  }
  if (texto.includes("renova") || texto.includes("semana")) {
    return "4 contas renovam esta semana: Studio Aurora (18 assentos), Construtora Vega (32), Hidro Projetos (6) e Instala Sul (12). Total previsto: R$ 11.480,00.";
  }
  return `Resumo (${modo}): analisei os últimos 30 dias do workspace. Receita em alta, churn sob controle e SLA em 99,98%. Posso detalhar por cliente ou abrir a fatura específica.`;
}
const SUGESTOES_IA = [
  "Resuma o MRR do trimestre",
  "Explique o churn de novembro",
  "Redija cobrança para fatura vencida",
];

function PainelIA() {
  const [texto, setTexto] = useState("");
  const [mensagens, setMensagens] = useState<MensagemChat[]>([
    { id: 0, autor: "assistente", modo: "explicar", texto: "Olá! Analisei o workspace Aurora Cloud. Pergunte sobre MRR, churn, renovações ou faturas." },
  ]);
  const sequencia = useRef(0);
  const listaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const lista = listaRef.current;
    if (lista) lista.scrollTop = lista.scrollHeight;
  }, [mensagens]);

  function enviarPergunta(conteudo: string, modo = "explicar") {
    const limpo = conteudo.trim();
    if (!limpo) return;
    const idUsuario = ++sequencia.current;
    const idAssistente = ++sequencia.current;
    setMensagens((lista) => [
      ...lista,
      { id: idUsuario, autor: "usuario", texto: limpo },
      { id: idAssistente, autor: "assistente", modo, texto: respostaSimulada(limpo, modo) },
    ]);
    setTexto("");
  }

  return (
    <div className="flex min-w-0 max-w-full flex-col">
      <CabecalhoPainel titulo="Assistente IA" subtitulo="Respostas simuladas com base nas métricas do workspace" />

      <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
        {SUGESTOES_IA.map((sugestao) => (
          <button
            key={sugestao}
            type="button"
            onClick={() => enviarPergunta(sugestao)}
            className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-linha bg-painel px-2.5 py-1 text-left text-[11px] text-texto-2 transition-colors duration-[var(--cr-dur-micro)] hover:border-acento-borda hover:bg-acento-suave hover:text-acento motion-reduce:transition-none"
          >
            <Icone nome="assistente" tamanho={12} className="shrink-0" />
            <span className="min-w-0 truncate">{sugestao}</span>
          </button>
        ))}
      </div>
      <div
        ref={listaRef}
        className="mt-2.5 flex max-h-[200px] min-w-0 max-w-full flex-col gap-2 overflow-y-auto overflow-x-hidden rounded-md border border-linha bg-painel-2/60 p-2.5"
        aria-live="polite"
      >
        {mensagens.map((mensagem) => (
          <div
            key={mensagem.id}
            className={`max-w-[92%] min-w-0 rounded-lg border px-2.5 py-1.5 text-[11.5px] leading-relaxed ${
              mensagem.autor === "usuario"
                ? "ml-auto border-acento-borda bg-acento-suave text-texto"
                : "border-linha bg-painel text-texto-2"
            }`}
          >
            {mensagem.autor === "assistente" && (
              <span className="mb-0.5 block font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-acento">
                {mensagem.modo ?? "explicar"}
              </span>
            )}
            <p className="min-w-0 break-words">{mensagem.texto}</p>
          </div>
        ))}
      </div>

      <div className="mt-2.5 min-w-0 max-w-full">
        <PromptComposer
          valor={texto}
          onChange={setTexto}
          modoInicial="explicar"
          modos={[
            { valor: "explicar", rotulo: "Explicar" },
            { valor: "resumir", rotulo: "Resumir MRR" },
            { valor: "cobranca", rotulo: "Redigir cobrança" },
          ]}
          placeholder="Pergunte sobre MRR, churn ou faturas… (Enter envia)"
          onEnviar={(conteudo, modo) => enviarPergunta(conteudo, modo ?? "explicar")}
        />
      </div>
    </div>
  );
}
function DemoMiniApp() {
  const [secao, setSecao] = useState<SecaoApp>("visao");
  const [recolhida, setRecolhida] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(max-width: 640px)").matches;
  });

  const itens: ItemSidebarNav[] = [
    { id: "visao", rotulo: "Visão Geral", icone: "grafico", ativo: secao === "visao", aoClicar: () => setSecao("visao") },
    {
      id: "faturas",
      rotulo: "Faturas",
      icone: "relatorio",
      ativo: secao === "faturas",
      aoClicar: () => setSecao("faturas"),
      etiqueta: <span className="ml-auto rounded-full border border-linha bg-painel-2 px-1.5 font-mono text-[9.5px] text-texto-3">4</span>,
    },
    { id: "equipe", rotulo: "Equipe", icone: "pessoa", ativo: secao === "equipe", aoClicar: () => setSecao("equipe") },
    { id: "ia", rotulo: "Assistente IA", icone: "assistente", ativo: secao === "ia", aoClicar: () => setSecao("ia") },
  ];

  return (
    <div className="flex h-[520px] w-full min-w-0 max-w-full overflow-hidden rounded-md border border-linha-forte bg-fundo">
      <SidebarNav
        itens={itens}
        titulo="Aurora Cloud"
        iconeTitulo="nuvem"
        recolhida={recolhida}
        onAlternarRecolher={() => setRecolhida((v) => !v)}
        className="shrink-0"
      />
      <div className="min-w-0 max-w-full flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4">
        {secao === "visao" && <PainelVisao />}
        {secao === "faturas" && <PainelFaturas />}
        {secao === "equipe" && <PainelEquipe />}
        {secao === "ia" && <PainelIA />}
      </div>
    </div>
  );
}
function DemoStats() {
  const [carregando, setCarregando] = useState(false);
  return (
    <div className="grid min-w-0 max-w-full gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Botao onClick={() => setCarregando((v) => !v)}>{carregando ? "Mostrar dados" : "Simular carregamento"}</Botao>
        <span className="min-w-0 text-[12px] text-texto-3">StatCard exibe skeleton com aria-busy enquanto carrega.</span>
      </div>
      <div className="grid min-w-0 max-w-full gap-3 sm:grid-cols-3">
        <StatCard rotulo="MRR (R$)" valor={48920} unidade="/mês" anterior={44100} comparadoA="mês anterior" serie={[41200, 42800, 44100, 45200, 46700, 47800, 48920]} icone="grafico" carregando={carregando} className="min-w-0 max-w-full rounded-md" />
        <StatCard rotulo="Churn mensal" valor={2.1} unidade="%" casas={1} anterior={2.6} melhorQuando="menor" comparadoA="mês anterior" serie={[3.4, 3.1, 2.9, 2.7, 2.5, 2.3, 2.1]} icone="alerta" carregando={carregando} className="min-w-0 max-w-full rounded-md" />
        <StatCard rotulo="Clientes ativos" valor={312} anterior={283} comparadoA="mês anterior" serie={[268, 274, 283, 291, 298, 305, 312]} icone="pessoa" carregando={carregando} className="min-w-0 max-w-full rounded-md" />
      </div>
    </div>
  );
}
const ITENS_SELECAO = [
  { id: "f1", nome: "Fatura #2026-0418 — Studio Aurora", peso: "R$ 2.490,00" },
  { id: "f2", nome: "Fatura #2026-0417 — Construtora Vega", peso: "R$ 8.900,00" },
  { id: "f3", nome: "Fatura #2026-0412 — Hidro Projetos", peso: "R$ 1.280,00" },
  { id: "f4", nome: "Fatura #2026-0408 — Instala Sul", peso: "R$ 4.150,00" },
];

function DemoBarraFlutuante() {
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [mensagem, setMensagem] = useState("—");
  const alternar = (id: string) =>
    setSelecionados((lista) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]));
  return (
    <div className="grid min-w-0 max-w-full gap-3">
      <ul className="min-w-0 max-w-full divide-y divide-linha overflow-hidden rounded-md border border-linha bg-painel">
        {ITENS_SELECAO.map((item) => (
          <li key={item.id}>
            <label className="flex min-w-0 max-w-full cursor-pointer flex-wrap items-center gap-2.5 px-3 py-2 text-[12px] text-texto hover:bg-painel-2">
              <input
                type="checkbox"
                checked={selecionados.includes(item.id)}
                onChange={() => alternar(item.id)}
                className="h-3.5 w-3.5 shrink-0 accent-[var(--cr-acento)]"
              />
              <span className="min-w-0 flex-1 basis-44 truncate">{item.nome}</span>
              <span className="shrink-0 font-mono text-[10.5px] text-texto-3">{item.peso}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="min-w-0 break-words font-mono text-[11px] text-texto-3">Selecionadas: {selecionados.length} · última ação: {mensagem}</p>
      <p className="min-w-0 text-[12px] text-texto-3">Marque faturas para exibir a barra flutuante. Ela some ao limpar a seleção ou pressionar Esc.</p>
      <BarraAcoesFlutuante
        contagem={selecionados.length}
        rotulo="Ações das faturas"
        aoLimpar={() => setSelecionados([])}
        acoes={[
          { id: "pagar", rotulo: "Marcar pagas", icone: "ok", aoExecutar: () => { setMensagem(`Marcar ${selecionados.length} fatura(s) como pagas`); setSelecionados([]); } },
          { id: "exportar", rotulo: "Exportar CSV", icone: "exportar", aoExecutar: () => { setMensagem(`Exportar ${selecionados.length} fatura(s)`); setSelecionados([]); } },
          { id: "cancelar", rotulo: "Cancelar", icone: "apagar", perigo: true, aoExecutar: () => { setMensagem(`Cancelar ${selecionados.length} fatura(s)`); setSelecionados([]); } },
        ]}
      />
    </div>
  );
}
function DemoEditable() {
  const [nome, setNome] = useState("Workspace Aurora Engenharia");
  return (
    <div className="grid min-w-0 max-w-[440px] gap-2">
      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 text-[12px] text-texto-2">
        Workspace:
        <Editable
          valor={nome}
          onConfirmar={setNome}
          validar={(valor) => (valor.trim().length < 3 ? "Use ao menos 3 caracteres." : null)}
          rotulo="Editar nome do workspace"
          editavel
        />
      </div>
      <p className="min-w-0 text-[11px] text-texto-3">Clique no nome, Enter ou F2 edita; Enter confirma e Esc cancela.</p>
    </div>
  );
}

function DemoSegmentedControl() {
  const [periodo, setPeriodo] = useState<"dia" | "semana" | "mes">("mes");
  const resumo: Record<"dia" | "semana" | "mes", string> = {
    dia: "R$ 1.630 em 12 faturas",
    semana: "R$ 11.480 em 38 faturas",
    mes: "R$ 48.920 em 142 faturas",
  };
  return (
    <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">
      <SegmentedControl<"dia" | "semana" | "mes">
        rotulo="Período de receita"
        valor={periodo}
        onChange={setPeriodo}
        opcoes={[
          { valor: "dia", rotulo: "Dia" },
          { valor: "semana", rotulo: "Semana" },
          { valor: "mes", rotulo: "Mês" },
        ]}
      />
      <span className="min-w-0 font-mono text-[11px] text-texto-3">{periodo}: {resumo[periodo]}</span>
    </div>
  );
}
function DemoDatasHoras() {
  const [intervalo, setIntervalo] = useState<IntervaloDatas>({ inicio: null, fim: null });
  const [hora, setHora] = useState("09:00");
  const formatar = (data: Date | null) => (data ? data.toLocaleDateString("pt-BR") : "—");
  return (
    <div className="flex min-w-0 max-w-full flex-wrap items-start gap-4">
      <div className="grid min-w-0 gap-1.5">
        <span className="text-[12px] text-texto-2">Ciclo de faturamento</span>
        <DateRangePicker valor={intervalo} onChange={setIntervalo} rotulo="Selecionar ciclo de faturamento" />
        <span className="font-mono text-[11px] text-texto-3">{formatar(intervalo.inicio)} – {formatar(intervalo.fim)}</span>
      </div>
      <div className="grid min-w-0 gap-1.5">
        <span className="text-[12px] text-texto-2">Horário do relatório semanal</span>
        <TimePicker valor={hora} onChange={setHora} rotulo="Horário do relatório semanal" passo={15} />
        <span className="font-mono text-[11px] text-texto-3">{hora}</span>
      </div>
    </div>
  );
}

function DemoDropzone() {
  const [arquivos, setArquivos] = useState<ArquivoDropzone[]>([]);
  return (
    <div className="w-full max-w-[560px] min-w-0">
      <Dropzone
        aceitar={[".pdf", ".csv", ".xlsx", "image/*"]}
        maxBytes={8 * 1024 * 1024}
        arquivos={arquivos}
        onChange={setArquivos}
        ajuda="Anexe contratos, notas fiscais ou relatórios de uso do workspace."
        instrucao="Arraste os documentos do workspace para cá"
      />
    </div>
  );
}
function DemoStepper() {
  const [etapa, setEtapa] = useState("cobranca");
  const etapas = [
    { id: "workspace", rotulo: "Workspace", descricao: "Empresa, domínio e fuso" },
    { id: "cobranca", rotulo: "Cobrança", descricao: "Plano, Pix e cartão" },
    { id: "equipe", rotulo: "Equipe", descricao: "Convites e permissões" },
    { id: "golive", rotulo: "Go-live", descricao: "Checklist de ativação" },
  ];
  return (
    <div className="min-w-0 max-w-full">
      <Stepper etapas={etapas} estadoAtual={etapa} onEtapa={setEtapa} orientacao="vertical" rotulo="Etapas do onboarding do workspace" />
    </div>
  );
}

function DemoBadgeOverflow() {
  return (
    <div className="grid min-w-0 max-w-full gap-1.5">
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Permissões do papel Financeiro</span>
      <div className="min-w-0 max-w-full">
        <BadgeOverflow
          itens={["Faturas", "Relatórios", "SSO", "Auditoria", "API", "Webhooks", "Cobrança automática", "SLA 99,98%"]}
          maxVisiveis={3}
          rotulo="Mais permissões"
          className="min-w-0 max-w-full"
        />
      </div>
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
    <div className="grid w-full max-w-[640px] min-w-0 gap-3">
      <PromptComposer
        valor={texto}
        onChange={setTexto}
        modoInicial="explicar"
        modos={[
          { valor: "explicar", rotulo: "Explicar" },
          { valor: "resumir", rotulo: "Resumir MRR" },
          { valor: "cobranca", rotulo: "Redigir cobrança" },
        ]}
        placeholder="Pergunte à IA sobre MRR, churn ou faturas… (Enter envia, Shift+Enter quebra linha)"
        onEnviar={(conteudo, modo) => {
          setMensagens((lista) => [{ id: Date.now(), modo: modo ?? "explicar", texto: conteudo }, ...lista]);
        }}
      />
      <ul className="grid min-w-0 max-w-full gap-2">
        {mensagens.length === 0 ? (
          <li className="min-w-0 text-[12px] text-texto-3">Envie uma pergunta para ver o histórico aqui.</li>
        ) : (
          mensagens.slice(0, 5).map((m) => (
            <li key={m.id} className="min-w-0 max-w-full rounded-md border border-linha bg-painel px-3 py-2">
              <span className="font-mono text-[10px] uppercase tracking-wide text-acento">{m.modo}</span>
              <p className="mt-0.5 min-w-0 break-words text-[12px] text-texto-2">{m.texto}</p>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
const CODIGO_SIDEBAR = `<SidebarNav itens={itens} titulo="Aurora Cloud" iconeTitulo="nuvem"
  recolhida={recolhida} onAlternarRecolher={() => setRecolhida(!recolhida)} />`;

const CODIGO_STATS = `<StatCard rotulo="MRR (R$)" valor={48920} unidade="/mês" anterior={44100}
  comparadoA="mês anterior" serie={[41200, 42800, 44100, 45200, 46700, 47800, 48920]}
  carregando={carregando} />`;

const CODIGO_BARRA = `<BarraAcoesFlutuante contagem={selecionados.length} aoLimpar={() => setSelecionados([])}
  acoes={[
    { id: "pagar", rotulo: "Marcar pagas", icone: "ok", aoExecutar: pagar },
    { id: "exportar", rotulo: "Exportar CSV", icone: "exportar", aoExecutar: exportar },
    { id: "cancelar", rotulo: "Cancelar", icone: "apagar", perigo: true, aoExecutar: cancelar },
  ]} />`;

const CODIGO_EDITABLE = `<Editable valor={nome} onConfirmar={setNome} editavel
  validar={(v) => (v.trim().length < 3 ? "Use ao menos 3 caracteres." : null)} />

<SegmentedControl valor={periodo} onChange={setPeriodo}
  opcoes={[{ valor: "dia", rotulo: "Dia" }, { valor: "semana", rotulo: "Semana" }]} />`;

const CODIGO_DATAS = `<DateRangePicker valor={intervalo} onChange={setIntervalo} />
<TimePicker valor={hora} onChange={setHora} passo={15} />

<Dropzone aceitar={[".pdf", ".csv", ".xlsx", "image/*"]} maxBytes={8 * 1024 * 1024}
  arquivos={arquivos} onChange={setArquivos} />`;

const CODIGO_STEPPER = `<Stepper etapas={etapas} estadoAtual={etapa} onEtapa={setEtapa} orientacao="vertical" />
<BadgeOverflow itens={permissoes} maxVisiveis={3} rotulo="Mais permissões" />`;

const CODIGO_PROMPT = `<PromptComposer valor={texto} onChange={setTexto}
  modos={[{ valor: "explicar", rotulo: "Explicar" }, { valor: "resumir", rotulo: "Resumir MRR" }]}
  onEnviar={(conteudo, modo) => enviarParaIA(conteudo, modo)} />`;
export function ProdutoSaaS() {
  return (
    <article className="mx-auto w-full min-w-0 max-w-[1180px] overflow-x-clip px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Produto · App / SaaS & IA"
        titulo="Blocos prontos para produtos e dashboards"
        resumo="A camada @craft/ui/app reúne casca de aplicação, KPIs, seleção em lote, edição inline, filtros de período, upload, etapas, badges e um composer de prompts para apps com IA — tudo responsivo de 390px a 1440px."
      />
      <div className="mt-8 min-w-0 max-w-full space-y-8 overflow-x-clip">
        <BlocoDemo
          titulo="SidebarNav em miniatura"
          descricao="Um mini-SaaS funcional: Visão Geral com KPIs e movimentos recentes, Faturas com seleção em lote, Equipe com papéis editáveis e permissões, e Assistente IA com respostas simuladas."
          codigo={CODIGO_SIDEBAR}
        >
          <DemoMiniApp />
        </BlocoDemo>
        <BlocoDemo
          titulo="StatCard"
          descricao="KPIs de SaaS com variação comparativa, sparkline, ícone e estado de carregamento acessível."
          codigo={CODIGO_STATS}
        >
          <DemoStats />
        </BlocoDemo>
        <BlocoDemo
          titulo="BarraAcoesFlutuante"
          descricao="A barra só aparece quando há faturas selecionadas, permite limpar tudo com um clique ou Esc e quebra em linhas no mobile sem cortar."
          codigo={CODIGO_BARRA}
        >
          <DemoBarraFlutuante />
        </BlocoDemo>
        <BlocoDemo
          titulo="Editable e SegmentedControl"
          descricao="Edição inline do nome do workspace com validação e Enter/Esc, e controle segmentado acessível com setas do teclado."
          codigo={CODIGO_EDITABLE}
        >
          <div className="grid min-w-0 max-w-full gap-5">
            <DemoEditable />
            <DemoSegmentedControl />
          </div>
        </BlocoDemo>
        <BlocoDemo
          titulo="DateRangePicker, TimePicker e Dropzone"
          descricao="Ciclo de faturamento com presets e calendário nativo, horário do relatório semanal e área de envio com validação de formato e tamanho."
          codigo={CODIGO_DATAS}
        >
          <div className="grid min-w-0 max-w-full gap-5">
            <DemoDatasHoras />
            <DemoDropzone />
          </div>
        </BlocoDemo>
        <BlocoDemo
          titulo="Stepper e BadgeOverflow"
          descricao="Etapas do onboarding do workspace navegáveis por teclado e lista de permissões com popover para os itens excedentes."
          codigo={CODIGO_STEPPER}
        >
          <div className="grid min-w-0 max-w-full gap-5">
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

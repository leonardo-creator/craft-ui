import { useEffect, useRef, useState } from "react";
import {
  DISCIPLINAS,
  GraficoXY,
  Icone,
  METADADOS_DISCIPLINAS,
  PRODUTOS,
  Segmentado,
  aplicarTema,
  intersecoes,
  useComandosOpcional,
  type NomeIcone,
  type Produto,
} from "@craft/ui";
import { PromptComposer, SegmentedControl, StatCard } from "@craft/ui/app";
import {
  AnimatedBeam,
  AuroraBackground,
  BorderBeam,
  DockMacOS,
  MagneticButton,
  MorphingDialog,
  OrbitingBadges,
  ShimmerButton,
  SpotlightCard,
  TextEffect,
  TiltCard,
  type DockMacOSItem,
} from "@craft/ui/marketing";
import { NumeroAnimado } from "@craft/ui/motion";
import type { PropsPagina, Tema } from "../rotas";

const BOMBA: [number, number][] = Array.from({ length: 31 }, (_, i) => [i * 2, 52 - 0.012 * (i * 2) ** 2]);
const SISTEMA: [number, number][] = Array.from({ length: 31 }, (_, i) => [i * 2, 12 + 0.009 * (i * 2) ** 2]);
const OPERACAO = intersecoes(BOMBA, SISTEMA)[0];

const FERRAMENTAS_MINI: NomeIcone[] = ["selecionar", "mover", "tubo", "no", "cota", "grade"];
const ARVORE_MINI = ["Rede hidráulica", "Reservatório R-01", "Bomba B-01", "Válvula V-01", "Nós J-01…J-06"];

type AbaPalco = "saas" | "ia" | "landing" | "cad";

const DOCK_HOME: DockMacOSItem[] = [
  { id: "catalogo", rotulo: "Catálogo", href: "#/catalogo", icone: <Icone nome="grade" tamanho={18} /> },
  { id: "primitivas", rotulo: "Primitivas", href: "#/primitivas", icone: <Icone nome="camadas" tamanho={18} /> },
  { id: "efeitos", rotulo: "Efeitos", href: "#/efeitos", icone: <Icone nome="processar" tamanho={18} /> },
  { id: "motion", rotulo: "Motion", href: "#/motion", icone: <Icone nome="relogio" tamanho={18} /> },
  { id: "app", rotulo: "SaaS & IA", href: "#/app", icone: <Icone nome="assistente" tamanho={18} /> },
  { id: "engenharia", rotulo: "Engenharia 3D", href: "#/viewport3d", icone: <Icone nome="vista3d" tamanho={18} /> },
];

const METRICAS_BENTO = [
  {
    valor: 120,
    sufixo: undefined,
    rotulo: "Componentes",
    descricao: "Core, Motion, App, Marketing, Engineering e Viewport no mesmo monorepo.",
  },
  {
    valor: 420,
    sufixo: "+",
    rotulo: "Testes verdes",
    descricao: "Teclado, foco, ARIA, contraste OKLCH e movimento reduzido cobertos.",
  },
  {
    valor: 0,
    sufixo: " kB",
    rotulo: "Three.js no core",
    descricao: "O viewport 3D é isolado: o restante do sistema nunca paga esse bundle.",
  },
];

function MiniWorkbench() {
  return (
    <div className="papel p-2.5 sm:p-4">
      <div className="cartao-elevado overflow-hidden rounded bg-painel">
        <div className="flex items-center gap-0.5 border-b border-linha bg-painel-2 px-1.5 pt-1 font-mono text-[9.5px]">
          {["ARQUIVO", "DESENHAR", "MODIFICAR", "EXIBIR"].map((t, i) => (
            <span
              key={t}
              className={`-mb-px border border-b-0 px-2 py-1 ${
                i === 1 ? "border-linha bg-painel font-semibold text-texto" : "border-transparent text-texto-3"
              }`}
            >
              {t}
            </span>
          ))}
          <span className="ml-auto hidden pr-1 text-[8.5px] text-texto-3 sm:inline">Ctrl+K</span>
        </div>
        <div className="flex items-center gap-0.5 border-b border-linha px-2 py-1">
          {FERRAMENTAS_MINI.map((n, i) => (
            <span
              key={n}
              className={`flex h-6 w-6 items-center justify-center rounded-sm border ${
                i === 0 ? "border-acento-borda bg-acento-suave text-acento" : "border-transparent text-texto-2"
              }`}
            >
              <Icone nome={n} tamanho={13} />
            </span>
          ))}
          <span className="ml-auto font-mono text-[9px] text-texto-3">B-01 selecionada</span>
        </div>        <div className="flex h-[236px] sm:h-[258px]">
          <div className="hidden w-[118px] shrink-0 border-r border-linha p-2 text-[10px] sm:block">
            <div className="mb-1.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-texto-3">Projeto</div>
            {ARVORE_MINI.map((t, i) => (
              <div
                key={t}
                className={`mb-0.5 truncate rounded-sm px-1.5 py-0.5 ${
                  i === 2 ? "bg-acento-suave font-semibold text-acento" : i === 0 ? "font-semibold text-texto" : "pl-3 text-texto-2"
                }`}
              >
                {t}
              </div>
            ))}
          </div>

          <div className="relative min-w-0 flex-1">
            <svg viewBox="0 0 420 230" className="block h-full w-full" role="img" aria-label="Rede hidráulica de exemplo">
              <defs>
                <pattern id="mini-grade" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M20 0H0V20" fill="none" stroke="var(--cr-grade-fina)" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="420" height="230" fill="url(#mini-grade)" opacity="0.5" />

              <g fill="none" stroke="var(--cr-acento)" strokeLinecap="round">
                <path d="M80 124H98" strokeWidth="4" />
                <path d="M129 124H162" strokeWidth="4" />
                <path d="M181 124H236" strokeWidth="3.4" />
                <path d="M236 124V76M236 124V176" strokeWidth="2.6" />
                <path d="M236 76H312M236 176H312" strokeWidth="2.2" />
              </g>
              <g fill="none" stroke="var(--cr-painel)" strokeWidth="1.3" strokeLinecap="round">
                <path d="M129 124H162" />
              </g>

              {[[143, 124], [208, 124], [236, 98], [274, 76], [274, 176]].map(([x, y], i) => (
                <path
                  key={i}
                  d={`M${x - 3} ${y - 3.5}L${x + 3} ${y}L${x - 3} ${y + 3.5}Z`}
                  fill="var(--cr-painel)"
                  opacity="0.9"
                />
              ))}
              <rect x="30" y="92" width="50" height="66" rx="3" fill="var(--cr-acento-suave)" stroke="var(--cr-acento)" strokeWidth="2" />
              <path d="M31 116H79V157H31Z" fill="var(--cr-acento)" opacity="0.32" />
              <path d="M31 116q12-3 24 0t24 0" fill="none" stroke="var(--cr-acento)" strokeWidth="1.5" />
              <path d="M70 106l6 6-6 6z" fill="var(--cr-acento)" />
              <text x="55" y="178" textAnchor="middle" fill="var(--cr-texto)" fontFamily="var(--font-mono)" fontSize="8.5" fontWeight="600">
                R-01 · 78%
              </text>
              <text x="55" y="190" textAnchor="middle" fill="var(--cr-texto-3)" fontFamily="var(--font-mono)" fontSize="7.5">
                cota 312,40 m
              </text>

              <circle cx="114" cy="124" r="15" fill="var(--cr-acento-suave)" stroke="var(--cr-acento)" strokeWidth="2" />
              <g stroke="var(--cr-acento)" strokeWidth="1.6" strokeLinecap="round">
                <path d="M114 124l6-6M114 124l-2 8M114 124l-7-4" />
              </g>
              <circle cx="114" cy="124" r="2.6" fill="var(--cr-acento)" />
              <text x="114" y="158" textAnchor="middle" fill="var(--cr-texto)" fontFamily="var(--font-mono)" fontSize="8.5" fontWeight="600">
                B-01 · 42 L/s
              </text>
              <g>
                <path d="M163 112V136L181 124ZM181 112V136L163 124Z" fill="var(--cr-acento-suave)" stroke="var(--cr-acento)" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M172 124V104" stroke="var(--cr-acento)" strokeWidth="1.8" />
                <path d="M165 104H179" stroke="var(--cr-acento)" strokeWidth="2.4" strokeLinecap="round" />
                <text x="172" y="158" textAnchor="middle" fill="var(--cr-texto)" fontFamily="var(--font-mono)" fontSize="8.5" fontWeight="600">
                  V-01 DN 200
                </text>
              </g>

              {[
                [236, 124, "J-01 · 26 bar", 146],
                [236, 76, "J-02 · 23 bar", 58],
                [236, 176, "J-03 · 24 bar", 198],
                [312, 76, "J-04 · 21 bar", 58],
                [312, 176, "J-05 · 22 bar", 198],
              ].map(([x, y, rotulo, ty]) => (
                <g key={rotulo as string}>
                  <circle cx={x as number} cy={y as number} r="4.5" fill="var(--cr-painel)" stroke="var(--cr-acento)" strokeWidth="1.8" />
                  <circle cx={x as number} cy={y as number} r="1.6" fill="var(--cr-acento)" />
                  <text x={x as number} y={ty as number} textAnchor="middle" fill="var(--cr-texto-2)" fontFamily="var(--font-mono)" fontSize="7.8">
                    {rotulo as string}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <div className="hidden w-[128px] shrink-0 border-l border-linha p-2 text-[10px] lg:block">
            <div className="mb-1.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-texto-3">Propriedades</div>
            <div className="mb-1 bg-painel-2 px-1 py-0.5 font-mono text-[8px] uppercase tracking-wide text-texto-3">Seção</div>
            {[
              ["Largura b", "0,20 m"],
              ["Altura h", "0,50 m"],
              ["Material", "C30"],
              ["DN", "200"],
              ["Pressão", "26,0 bar"],
            ].map(([r, v]) => (
              <div key={r} className="flex items-center justify-between border-b border-linha py-1">
                <span className="text-texto-2">{r}</span>
                <span className="font-mono text-texto">{v}</span>
              </div>
            ))}
            <div className="mt-2 rounded-sm border border-acento-borda bg-acento-suave px-1.5 py-1 text-[9px] text-acento">Ponto de operação atualizado</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 overflow-hidden border-t border-linha bg-painel px-2 py-1 font-mono text-[8.5px] text-texto-2">
          <span>m · kN · L/s</span>
          <span className="ml-auto">GRADE</span>
          <span className="font-semibold text-acento">SNAP</span>
          <span>ORTO</span>
        </div>
      </div>
    </div>
  );
}
const PROJETOS_SAAS = [
  { id: "aurora", nome: "Edifício Aurora", area: "Estrutura · Bloco A", valor: 612 },
  { id: "norte", nome: "Residencial Norte", area: "Hidráulica · 12 pav.", valor: 184 },
  { id: "claro", nome: "Ponte Rio Claro", area: "Fundação · 4 pilares", valor: 940 },
  { id: "solar", nome: "Parque Solar Oeste", area: "Proposta comercial", valor: 1280 },
];

function PalcoSaaS() {
  const [mes, setMes] = useState(0);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const receita = 184.5 + mes * 12.4;
  const receitaAnterior = receita - 12.4;
  const obras = 24 + mes;
  const obrasAnterior = obras - 1;
  const prazo = Math.max(2, 18 - mes * 0.4);
  const prazoAnterior = prazo + 0.4;
  const serieReceita = [148, 154, 161, 168, 173, 179, 184].map((v) => v + mes * 8);
  const serieObras = [14, 16, 17, 19, 20, 22, 24].map((v) => v + mes);
  const seriePrazo = [26, 25, 23, 22, 21, 19, 18].map((v) => Math.max(1, v - mes * 0.4));

  const totalSelecionado = PROJETOS_SAAS.filter((p) => selecionados.includes(p.id)).reduce((soma, p) => soma + p.valor, 0);
  const alternarProjeto = (id: string) => {
    setMensagem(null);
    setSelecionados((lista) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]));
  };
  const aprovar = () => {
    if (!selecionados.length) return;
    setMensagem(`${selecionados.length} projeto(s) aprovado(s) · R$ ${totalSelecionado.toLocaleString("pt-BR")} mil na carteira`);
  };
  const exportar = () => {
    if (!selecionados.length) return;
    setMensagem(`${selecionados.length} projeto(s) exportado(s) para CSV`);
  };
  const limpar = () => {
    setSelecionados([]);
    setMensagem("Seleção limpa.");
  };

  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMes((m) => m + 1)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-acento px-3 text-[12px] font-medium text-acento-texto transition-[filter] hover:brightness-110"
          >
            <Icone nome="processar" tamanho={13} /> Simular mês seguinte
          </button>
          <span className="font-mono text-[11px] text-texto-3">cenário: mês +{mes}</span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-texto-3">SaaS Dashboard · ao vivo</span>
      </div>

      <div className="grid min-w-0 gap-3 sm:grid-cols-3">
        <StatCard rotulo="Receita recorrente" valor={receita} casas={1} unidade="mil R$" anterior={receitaAnterior} comparadoA="mês anterior" serie={serieReceita} icone="grafico" />
        <StatCard rotulo="Obras ativas" valor={obras} anterior={obrasAnterior} comparadoA="mês anterior" serie={serieObras} icone="projetos" />
        <StatCard rotulo="Prazo médio de aprovação" valor={prazo} casas={1} unidade="dias" anterior={prazoAnterior} melhorQuando="menor" comparadoA="mês anterior" serie={seriePrazo} icone="relogio" />
      </div>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[1.15fr_1fr]">
        <div className="min-w-0 overflow-hidden rounded-lg border border-linha bg-painel">
          <div className="flex items-center justify-between gap-2 border-b border-linha bg-painel-2 px-3 py-1.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Projetos em carteira</span>
            <span className="font-mono text-[10px] text-texto-3">{selecionados.length}/4 marcados</span>
          </div>
          <ul className="divide-y divide-linha">
            {PROJETOS_SAAS.map((p) => (
              <li key={p.id}>
                <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-[12px] text-texto hover:bg-painel-2">
                  <input
                    type="checkbox"
                    checked={selecionados.includes(p.id)}
                    onChange={() => alternarProjeto(p.id)}
                    className="h-3.5 w-3.5 shrink-0 accent-[var(--cr-acento)]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-texto">{p.nome}</span>
                    <span className="block truncate text-[11px] text-texto-3">{p.area}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[10.5px] text-texto-3">R$ {p.valor.toLocaleString("pt-BR")} mil</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-linha bg-painel-2/60 p-3">
          <div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Resumo contextual</span>
            <p className="mt-1 text-[12.5px] leading-relaxed text-texto-2" aria-live="polite">
              {selecionados.length === 0
                ? "Marque um ou mais projetos para ver o total da carteira e liberar as ações rápidas."
                : `${selecionados.length} projeto(s) selecionado(s) · R$ ${totalSelecionado.toLocaleString("pt-BR")} mil em carteira.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={!selecionados.length}
              onClick={aprovar}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-acento px-2.5 text-[12px] font-medium text-acento-texto transition-[filter] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Icone nome="ok" tamanho={13} /> Aprovar
            </button>
            <button
              type="button"
              disabled={!selecionados.length}
              onClick={exportar}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-linha-forte bg-painel px-2.5 text-[12px] text-texto transition-colors hover:border-acento-borda hover:bg-acento-suave disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Icone nome="exportar" tamanho={13} /> Exportar
            </button>
            <button
              type="button"
              disabled={!selecionados.length}
              onClick={limpar}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-linha bg-painel px-2.5 text-[12px] text-texto-2 transition-colors hover:border-acento-borda hover:text-texto disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Icone nome="fechar" tamanho={13} /> Limpar
            </button>
          </div>
          {mensagem && (
            <p className="rounded-md border border-acento-borda bg-acento-suave px-2.5 py-1.5 text-[11.5px] text-acento" role="status">
              {mensagem}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
interface MensagemCopiloto {
  id: number;
  autor: "usuario" | "ia";
  texto: string;
}

const MENSAGENS_INICIAIS: MensagemCopiloto[] = [
  { id: 1, autor: "usuario", texto: "Resuma o consumo de aço da torre B." },
  { id: 2, autor: "ia", texto: "A torre B consumiu 18,4 t de aço CA-50 — 3% abaixo do orçado, com folga até o pilar P-12." },
];

const SUGESTOES_IA = ["Quais vigas atrasaram no nível 4?", "Resuma o status para a diretoria"];

function responderCopiloto(pergunta: string, modo?: string) {
  const q = pergunta.toLocaleLowerCase("pt-BR");
  if (q.includes("viga") || q.includes("prazo") || q.includes("atras")) {
    return "Três vigas do nível 4 estão 2 dias à frente do previsto; o caminho crítico passa pela V-12. Priorize a concretagem do bloco B para recuperar o prazo.";
  }
  if (q.includes("diretoria") || q.includes("resum")) {
    return "Resumo executivo: 88% das entregas no prazo, custo 2,1% abaixo do orçado e quatro frentes liberadas para a próxima medição.";
  }
  if (q.includes("aço") || q.includes("consumo")) {
    return "A torre B consumiu 18,4 t de aço CA-50, 3% abaixo do orçado, com folga até o pilar P-12.";
  }
  const rotulo = modo === "gerar" ? "Memorial rascunhado" : modo === "revisar" ? "Revisão normativa" : "Resposta";
  return `${rotulo}: analisei “${pergunta}” com os dados do projeto e destaquei as três ações de maior impacto para a próxima reunião.`;
}
function PalcoIA() {
  const [texto, setTexto] = useState("");
  const [mensagens, setMensagens] = useState<MensagemCopiloto[]>(MENSAGENS_INICIAIS);
  const proximoId = useRef(3);
  const listaRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = listaRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensagens]);

  const enviar = (conteudo: string, modo?: string) => {
    const limpo = conteudo.trim();
    if (!limpo) return;
    const idUsuario = proximoId.current++;
    const idIa = proximoId.current++;
    setMensagens((lista) => [
      ...lista,
      { id: idUsuario, autor: "usuario", texto: limpo },
      { id: idIa, autor: "ia", texto: responderCopiloto(limpo, modo) },
    ]);
  };
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[1.1fr_1fr]">
      <div className="min-w-0 overflow-hidden rounded-lg border border-linha bg-painel">
        <div className="flex items-center justify-between gap-2 border-b border-linha bg-painel-2 px-3 py-1.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Copiloto de obra</span>
          <span className="font-mono text-[10px] text-texto-3">{mensagens.length} mensagens</span>
        </div>
        <ul ref={listaRef} className="grid max-h-[280px] gap-2 overflow-y-auto p-3" aria-live="polite">
          {mensagens.map((m) => (
            <li
              key={m.id}
              className={`min-w-0 max-w-full rounded-lg border px-3 py-2 ${
                m.autor === "usuario" ? "border-acento-borda bg-acento-suave" : "border-linha bg-painel-2"
              }`}
            >
              <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-texto-3">
                {m.autor === "usuario" ? "Você" : "Copiloto"}
              </span>
              <p className="mt-0.5 break-words text-[12.5px] leading-relaxed text-texto-2">{m.texto}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Sugestões rápidas</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {SUGESTOES_IA.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => enviar(s, "resumir")}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-linha bg-painel px-2.5 py-1 text-left text-[11.5px] text-texto-2 transition-colors hover:border-acento-borda hover:bg-acento-suave hover:text-acento"
              >
                <Icone nome="assistente" tamanho={12} className="shrink-0" />
                <span className="min-w-0 truncate">{s}</span>
              </button>
            ))}
          </div>
        </div>
        <PromptComposer
          valor={texto}
          onChange={setTexto}
          modoInicial="resumir"
          modos={[
            { valor: "resumir", rotulo: "Resumir" },
            { valor: "revisar", rotulo: "Revisar norma" },
            { valor: "gerar", rotulo: "Gerar memorial" },
          ]}
          placeholder="Pergunte ao copiloto sobre o projeto…"
          onEnviar={(conteudo, modo) => enviar(conteudo, modo)}
        />
        <p className="text-[11.5px] leading-relaxed text-texto-3">
          Digite ou clique em uma sugestão: a resposta entra na conversa na hora, com modos de resposta do PromptComposer.
        </p>
      </div>
    </div>
  );
}
const CARTOES_LANDING = [
  { id: "01", rotulo: "Performance", titulo: "Velocidade de linha de comando", desc: "Entrada por teclado, paleta Ctrl+K e estados de foco visíveis em qualquer tema." },
  { id: "02", rotulo: "Acessibilidade", titulo: "Testada com 420 testes verdes", desc: "Teclado, foco, ARIA e contraste OKLCH cobertos por testes automatizados." },
  { id: "03", rotulo: "Entrega", titulo: "Do produto ao deploy", desc: "Core, Motion, App e Marketing no mesmo monorepo, sem inchaço no bundle." },
];

function PalcoLanding() {
  return (
    <div className="hero-malha min-w-0 rounded-lg border border-linha p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        {["v2.4 Universal", "Base UI + Motion", "100% OKLCH"].map((b) => (
          <span key={b} className="rounded-full border border-linha bg-painel/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">
            {b}
          </span>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-[46ch]">
          <h3 className="titulo-vitrine text-[26px] leading-[1.05] font-extrabold tracking-tight text-texto sm:text-[34px]">
            Sua landing com a precisão de um workbench.
          </h3>
          <p className="mt-2 text-[13px] leading-relaxed text-texto-2">
            Hero, bento, spotlight e planos usando os mesmos tokens do produto — sem carregar Three.js.
          </p>
        </div>
        <a
          href="#/marketing"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-acento px-4 text-[13px] font-semibold text-acento-texto transition-[filter] hover:brightness-110"
        >
          Conhecer planos <Icone nome="seta" tamanho={15} />
        </a>
      </div>      <div className="mt-5 grid min-w-0 gap-3 md:grid-cols-3">
        {CARTOES_LANDING.map((c) => (
          <SpotlightCard key={c.id} className="min-w-0 rounded-xl">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-acento">
              {c.id} · {c.rotulo}
            </span>
            <h4 className="mt-1.5 text-[14px] font-semibold tracking-[-0.01em] text-texto">{c.titulo}</h4>
            <p className="mt-1.5 text-[12px] leading-relaxed text-texto-2">{c.desc}</p>
          </SpotlightCard>
        ))}
      </div>
    </div>
  );
}

function PalcoCAD() {
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[1.3fr_1fr]">
      <div className="min-w-0 overflow-hidden rounded-lg border border-linha bg-painel">
        <div className="flex items-center justify-between gap-2 border-b border-linha bg-painel-2 px-3 py-1.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Workbench · prévia ao vivo</span>
          <span className="font-mono text-[10px] text-texto-3">Nereu · hidráulica</span>
        </div>
        <MiniWorkbench />
      </div>
      <div className="min-w-0 overflow-hidden rounded-lg border border-linha bg-painel p-3">        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Gráfico XY · bomba × sistema</span>
          {OPERACAO && (
            <span className="font-mono text-[10px] text-acento">
              Q {OPERACAO[0].toFixed(1).replace(".", ",")} · H {OPERACAO[1].toFixed(1).replace(".", ",")}
            </span>
          )}
        </div>
        <GraficoXY
          altura={190}
          zoom={false}
          yComZero
          tituloX="Vazão"
          unidadeX="L/s"
          tituloY="Altura"
          unidadeY="m.c.a."
          series={[
            { id: "bomba", nome: "Bomba", pontos: BOMBA, cor: "var(--cr-acento)" },
            { id: "sistema", nome: "Sistema", pontos: SISTEMA, cor: "var(--cr-texto-3)" },
          ]}
          pontos={OPERACAO ? [{ x: OPERACAO[0], y: OPERACAO[1], rotulo: "operação", cor: "var(--cr-texto)" }] : []}
          referencias={[{ eixo: "y", valor: 15, rotulo: "mín. 15 m.c.a.", cor: "var(--cr-alerta)" }]}
        />
        <p className="mt-2.5 border-t border-linha pt-2 text-[11.5px] leading-relaxed text-texto-3">
          Curva da bomba × sistema com ponto de operação calculado em intersecoes() e referência de altura mínima.
        </p>
      </div>
    </div>
  );
}
function useIdentidadeDom() {
  const [identidade, setIdentidade] = useState<{ produto: string | null; disciplina: string | null }>(() => ({
    produto: typeof document !== "undefined" ? (document.documentElement.dataset.produto ?? null) : null,
    disciplina: typeof document !== "undefined" ? (document.documentElement.dataset.disciplina ?? null) : null,
  }));

  useEffect(() => {
    const atualizar = () =>
      setIdentidade({
        produto: document.documentElement.dataset.produto ?? null,
        disciplina: document.documentElement.dataset.disciplina ?? null,
      });
    const observador = new MutationObserver(atualizar);
    observador.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-produto", "data-disciplina"],
    });
    atualizar();
    return () => observador.disconnect();
  }, []);

  return identidade;
}

export function Inicio({ tema, disciplina, definirTema, definirDisciplina }: PropsPagina) {
  const [aba, setAba] = useState<AbaPalco>("saas");
  const metaDisciplina = METADADOS_DISCIPLINAS[disciplina];
  const { produto: produtoDom, disciplina: disciplinaDom } = useIdentidadeDom();
  const comandos = useComandosOpcional();

  const trocarProduto = (p: Produto) => {
    const id = `produto-${p}`;
    if (comandos?.comandos.has(id)) comandos.executar(id);
    else aplicarTema({ modo: tema, produto: p });
  };

  return (
    <article className="w-full min-w-0 max-w-full overflow-x-clip">
      <AuroraBackground intensidade="vibrante" grade className="min-w-0 max-w-full">
        <div className="mx-auto flex w-full min-w-0 max-w-[1400px] flex-col items-center px-4 pt-14 pb-12 text-center sm:px-8 sm:pt-20 sm:pb-16 lg:px-10 lg:pt-24">
          <a
            href="#/catalogo"
            className="vidro-flutuante inline-flex max-w-full min-w-0 items-center gap-2 rounded-full px-3 py-1.5 text-acento transition-colors hover:border-acento-borda"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-acento" />
            <span className="min-w-0 truncate font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] sm:text-[10.5px]">
              v2.4 Universal · 120 componentes · 6 entrypoints · Zero Bloat
            </span>
            <Icone nome="seta" tamanho={13} className="shrink-0" />
          </a>

          <TextEffect
            texto="Construa SaaS, IA, Landings e CAD em uma só base."
            efeito="slide-up"
            modo="palavra"
            intervalo={58}
            duracao={340}
            as="h1"
            className="texto-gradiente titulo-vitrine mt-6 w-full max-w-[24ch] text-[40px] leading-[0.98] font-extrabold tracking-[-0.04em] sm:text-[60px] lg:text-[76px]"
          />
          <p className="mt-5 max-w-[62ch] text-[14.5px] leading-relaxed text-texto-2 sm:text-[16.5px]">
            Um Design System cinematográfico para dashboards, copilotos de IA, landing pages e CAD — os mesmos tokens OKLCH, acessibilidade e movimento com propósito em seis entrypoints isolados.
          </p>
          <div className="mt-8 flex w-full max-w-full flex-wrap items-center justify-center gap-2.5">
            <ShimmerButton href="#/catalogo" className="h-11 px-5 text-[13.5px]">
              Explorar 120+ Componentes
              <Icone nome="seta" tamanho={15} />
            </ShimmerButton>
            <MagneticButton href="#/efeitos" variante="vidro" className="h-11 px-5">
              Ver Efeitos &amp; Motion
            </MagneticButton>
            <button
              type="button"
              onClick={() => comandos?.abrirPaleta(true)}
              aria-label="Abrir paleta de comandos (Ctrl+K)"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-transparent px-3 text-[12px] text-texto-3 transition-colors hover:border-linha hover:bg-painel/60 hover:text-texto"
            >
              <kbd>Ctrl+K</kbd> navegar
            </button>
          </div>

          <div className="mt-10 flex w-full min-w-0 max-w-full justify-start overflow-x-auto pb-1 sm:justify-center">
            <DockMacOS itens={DOCK_HOME} rotulo="Atalhos da vitrine" className="mx-auto" data-testid="home-dock" />
          </div>
        </div>
      </AuroraBackground>

      <section aria-label="Palco interativo multi-app" className="w-full min-w-0 max-w-full overflow-x-clip">
        <div className="mx-auto w-full min-w-0 max-w-[1400px] px-4 pt-14 sm:px-8 sm:pt-16 lg:px-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-texto-3">Palco interativo · ao vivo</p>
              <h2 className="titulo-vitrine mt-1 text-[24px] leading-tight font-extrabold tracking-tight text-texto sm:text-[32px]">
                Quatro aplicações, uma única base.
              </h2>
            </div>
            <p className="max-w-[54ch] text-[12.5px] leading-relaxed text-texto-2">
              Tudo aqui é componente real de @craft/ui: alterne as abas e interaja — tema, disciplina e densidade continuam valendo.
            </p>
          </div>

          <div className="relative min-w-0 max-w-full rounded-2xl">
            <div className="vidro-flutuante min-w-0 max-w-full overflow-hidden rounded-2xl">
              <div className="flex items-center gap-2 border-b border-linha/70 px-3 py-2 sm:px-4">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--cr-acento)" }} />
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--cr-contexto)" }} />
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--cr-linha-forte)" }} />
                <span className="ml-2 min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.12em] text-texto-3">
                  craft/ui — vitrine universal
                </span>
                <span className="ml-auto hidden shrink-0 items-center gap-1.5 font-mono text-[10px] text-texto-3 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-acento" /> ao vivo
                </span>
              </div>
              <div className="min-w-0 p-3 sm:p-4 lg:p-5">
                <div className="mb-3 min-w-0 max-w-full overflow-x-auto">
                  <SegmentedControl<AbaPalco>
                    rotulo="Palco interativo multi-app"
                    valor={aba}
                    onChange={setAba}
                    opcoes={[
                      { valor: "saas", rotulo: "SaaS Dashboard" },
                      { valor: "ia", rotulo: "App de IA" },
                      { valor: "landing", rotulo: "Landing Page" },
                      { valor: "cad", rotulo: "Workbench CAD" },
                    ]}
                  />
                </div>
                {aba === "saas" && <PalcoSaaS />}
                {aba === "ia" && <PalcoIA />}
                {aba === "landing" && <PalcoLanding />}
                {aba === "cad" && <PalcoCAD />}
              </div>
            </div>
            <BorderBeam tamanho={280} duracao={9} espessura={1.5} />
          </div>
        </div>
      </section>

      <section aria-label="Design Engineering: física, luz e arquitetura" className="w-full min-w-0 max-w-full overflow-x-clip">
        <div className="mx-auto w-full min-w-0 max-w-[1400px] px-4 pt-16 sm:px-8 lg:px-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-texto-3">Design Engineering</p>
              <h2 className="titulo-vitrine mt-1 text-[24px] leading-tight font-extrabold tracking-tight text-texto sm:text-[32px]">
                Física, luz e arquitetura.
              </h2>
            </div>
            <p className="max-w-[56ch] text-[12.5px] leading-relaxed text-texto-2">
              Feixes animados, órbitas, inclinação 3D e diálogos que morfam — cada efeito é opt-in e desliga sob prefers-reduced-motion.
            </p>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12">
            <AnimatedBeam
              className="lg:col-span-7"
              centro={{ rotulo: "@craft/ui", subtitulo: "v2.4 Universal" }}
              esquerda={[
                { id: "core", rotulo: "Core", tag: "Base UI" },
                { id: "motion", rotulo: "Motion", tag: "OKLCH" },
                { id: "ia", rotulo: "AI-Native", tag: "DESIGN.md" },
              ]}
              direita={[
                { id: "saas", rotulo: "SaaS & Dashboards", tag: "App" },
                { id: "ia-apps", rotulo: "Apps com IA", tag: "Prompt" },
                { id: "landing", rotulo: "Landing Pages", tag: "Marketing" },
                { id: "cad", rotulo: "CAD 2D/3D", tag: "Engineering" },
              ]}
              data-testid="home-beam"
            />

            <div className="min-w-0 max-w-full rounded-2xl border border-linha bg-painel p-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">Stack viva</span>
                <span className="font-mono text-[10px] text-acento">8 tecnologias</span>
              </div>
              <OrbitingBadges
                className="mt-2"
                centro="craft/ui"
                interno={["React 19", "Tailwind 4", "Base UI", "OKLCH"]}
                externo={["Motion", "NumberFlow", "Popover API", "Three.js"]}
                data-testid="home-orbit"
              />
            </div>
            {METRICAS_BENTO.map((m) => (
              <TiltCard key={m.rotulo} anguloMax={14} className="lg:col-span-4">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">{m.rotulo}</span>
                <NumeroAnimado
                  valor={m.valor}
                  sufixo={m.sufixo}
                  aria-label={`${m.valor}${m.sufixo ?? ""} ${m.rotulo}`}
                  className="mt-2 block font-mono text-[42px] leading-none font-semibold tracking-tight text-texto"
                />
                <p className="mt-3 text-[12.5px] leading-relaxed text-texto-2">{m.descricao}</p>
              </TiltCard>
            ))}

            <MorphingDialog
              className="lg:col-span-6"
              tag="Fundação"
              titulo="Arquitetura AI-Native"
              subtitulo="DESIGN.md + registry.json"
              resumo="Cada componente nasce com contrato de props, teste e registro — legível por humanos e por agentes."
              detalhe={
                <ul className="grid gap-2.5">
                  <li>
                    <strong className="font-semibold text-texto">DESIGN.md</strong> define tokens, densidade, disciplina e regras de motion antes de qualquer componente existir.
                  </li>
                  <li>
                    <strong className="font-semibold text-texto">registry.json</strong> mapeia entrypoint, categoria e props — a vitrine e os agentes leem a mesma fonte.
                  </li>
                  <li>
                    <strong className="font-semibold text-texto">Seis entrypoints</strong> isolam Core, Motion, App, Marketing, Engineering e Viewport para manter o bundle honesto.
                  </li>
                  <li className="rounded-lg border border-linha bg-painel-2 p-2.5 font-mono text-[11px] text-texto-2">
                    <code>@craft/ui/core</code> · <code>motion</code> · <code>app</code> · <code>marketing</code> · <code>engineering</code> · <code>viewport</code>
                  </li>
                </ul>
              }
              data-testid="home-dialog-arquitetura"
            />
            <MorphingDialog
              className="lg:col-span-6"
              tag="Movimento"
              titulo="Disciplina de Motion"
              subtitulo="Funcional vs Vitrine"
              resumo="Animação só quando comunica estado; o resto entra como vitrine opt-in e respeita o movimento reduzido."
              detalhe={
                <ul className="grid gap-2.5">
                  <li>
                    <strong className="font-semibold text-texto">Funcional:</strong> indicadores deslizantes, feedback de envio, números animados e transições de foco.
                  </li>
                  <li>
                    <strong className="font-semibold text-texto">Vitrine:</strong> AuroraBackground, BorderBeam, AnimatedBeam, OrbitingBadges e TiltCard — espetáculo sob demanda.
                  </li>
                  <li>
                    <strong className="font-semibold text-texto">Gate:</strong> useMovimentoReduzido desliga tudo e os componentes caem em variantes estáticas com o mesmo layout.
                  </li>
                  <li className="rounded-lg border border-acento-borda bg-acento-suave px-2.5 py-2 text-[11.5px] text-acento">
                    Regra prática: se a animação não informa nada, ela é opt-in.
                  </li>
                </ul>
              }
              data-testid="home-dialog-motion"
            />
          </div>
        </div>
      </section>

      <section aria-label="Identidade visual" className="w-full min-w-0 max-w-full overflow-x-clip">
        <div className="mx-auto w-full min-w-0 max-w-[1400px] px-4 pt-16 sm:px-8 lg:px-10">
          <div className="hero-malha cartao-elevado min-w-0 max-w-full rounded-2xl p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-texto-3">Identidade viva</p>
                <h2 className="titulo-vitrine mt-1 text-[24px] leading-tight font-extrabold tracking-tight text-texto sm:text-[30px]">
                  Troque tema, produtos e disciplinas em 1 clique.
                </h2>
                <p className="mt-2 max-w-[62ch] text-[12.5px] leading-relaxed text-texto-2">
                  A cor de acento percorre a Aurora, o BorderBeam, o AnimatedBeam e todos os componentes na hora.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">Tema</span>
                <Segmentado<Tema>
                  rotulo="Tema da vitrine"
                  valor={tema}
                  onChange={definirTema}
                  opcoes={[
                    { valor: "claro", rotulo: "Claro" },
                    { valor: "escuro", rotulo: "Escuro" },
                  ]}
                />
              </div>
            </div>

            <div className="mt-5 grid min-w-0 gap-3 sm:grid-cols-2">
              <div className="min-w-0 rounded-lg border border-linha bg-painel-2/60 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">Temas de produto</span>
                  <span className="truncate font-mono text-[10px] text-texto-3">{produtoDom ? `produto ${produtoDom}` : "disciplina ativa"}</span>
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Trocar tema de produto">
                  {PRODUTOS.map((p) => {
                    const ativa = produtoDom === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={ativa}
                        onClick={() => trocarProduto(p)}
                        className={`inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-[12px] transition-colors ${
                          ativa
                            ? "border-acento bg-acento-suave font-semibold text-acento"
                            : "border-linha bg-painel text-texto-2 hover:border-acento-borda hover:bg-acento-suave hover:text-acento"
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full border border-linha-forte bg-acento" />
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="min-w-0 rounded-lg border border-linha bg-painel-2/60 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">7 disciplinas Craft</span>
                  <span className="truncate font-mono text-[10px] text-texto-3">{metaDisciplina.nome}</span>
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Trocar disciplina em um clique">
                  {DISCIPLINAS.map((d) => {
                    const meta = METADADOS_DISCIPLINAS[d];
                    const ativa = disciplinaDom === d;
                    const cor = tema === "claro" ? meta.corClaro : meta.corEscuro;
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={ativa}
                        onClick={() => definirDisciplina(d)}
                        title={meta.nome}
                        className={`inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-[12px] transition-colors ${
                          ativa
                            ? "border-acento bg-acento-suave font-semibold text-acento"
                            : "border-linha bg-painel text-texto-2 hover:border-acento-borda hover:bg-acento-suave hover:text-acento"
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full border border-linha-forte" style={{ background: cor }} />
                        {meta.rotuloCurto}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Chamada final para o catálogo" className="w-full min-w-0 max-w-full overflow-x-clip">
        <div className="mx-auto w-full min-w-0 max-w-[1400px] px-4 pt-16 pb-16 sm:px-8 sm:pb-20 lg:px-10">
          <div className="hero-malha cartao-elevado relative min-w-0 max-w-full overflow-hidden rounded-3xl p-6 text-center sm:p-10">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-acento">Catálogo completo</p>
            <h2 className="titulo-vitrine mx-auto mt-2 max-w-[26ch] text-[26px] leading-[1.05] font-extrabold tracking-tight text-texto sm:text-[38px]">
              Pronto para ver os 120 componentes ao vivo?
            </h2>
            <p className="mx-auto mt-3 max-w-[56ch] text-[13px] leading-relaxed text-texto-2 sm:text-[14px]">
              Cada peça com código copiável, props reais e o mesmo token OKLCH que você acabou de trocar aqui em cima.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <ShimmerButton href="#/catalogo" className="h-11 px-5 text-[13.5px]">
                Explorar Catálogo Completo
                <Icone nome="seta" tamanho={15} />
              </ShimmerButton>
              <MagneticButton href="#/efeitos" variante="secundario" className="h-11 px-5">
                Ver Efeitos &amp; Motion
              </MagneticButton>
            </div>
            <BorderBeam tamanho={240} duracao={7} atraso={1} espessura={1.5} />
          </div>
        </div>
      </section>
    </article>
  );
}

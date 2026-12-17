import { useState } from "react";
import { Icone } from "@craft/ui/core";
import {
  BentoCard,
  BentoGrid,
  GradePlanos,
  HeroTecnico,
  Marquee,
  MorphingCard,
  SecaoTransicao,
  SpotlightCard,
  TabelaComparativa,
  TextEffect,
  type ColunaComparativa,
  type EfeitoText,
  type LinhaComparativa,
  type ModoText,
  type PlanoPreco,
} from "@craft/ui/marketing";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

const EFEITOS: EfeitoText[] = ["slide-up", "blur", "fade"];

const KPIS_PREVIA = [
  { rotulo: "MRR", valor: "R$ 128,4 mil", variacao: "▲ 18,2%", classe: "text-sucesso" },
  { rotulo: "Assinaturas", valor: "1.284", variacao: "▲ 6,4%", classe: "text-sucesso" },
  { rotulo: "Uptime", valor: "99,98%", variacao: "30 dias", classe: "text-acento" },
];

const BARRAS_PREVIA = [34, 48, 42, 60, 54, 72, 68, 88, 82, 96];
function PreviaHero() {
  return (
    <div className="min-w-0 max-w-full rounded-lg bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--cr-acento)_14%,transparent),transparent_65%)] p-2 sm:p-3">
      <div className="min-w-0 overflow-hidden rounded-lg border border-linha-forte bg-painel shadow-flutuante">
        <div className="flex min-w-0 items-center gap-2 border-b border-linha bg-painel-2 px-3 py-2">
          <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-erro/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-alerta/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-sucesso/80" />
          </span>
          <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-texto-3">app.aurora.com.br/painel</span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-acento-borda bg-acento-suave px-2 py-0.5 font-mono text-[9.5px] font-medium text-acento">
            <span className="h-1.5 w-1.5 rounded-full bg-acento motion-safe:animate-pulse" aria-hidden="true" />
            Deploy ativo · 99,98%
          </span>
        </div>
        <div className="grid min-w-0 gap-3 p-3">
          <div className="grid min-w-0 gap-2 sm:grid-cols-3">
            {KPIS_PREVIA.map((kpi) => (
              <div key={kpi.rotulo} className="min-w-0 rounded-md border border-linha bg-painel-2/60 p-2">
                <div className="truncate font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-texto-3">{kpi.rotulo}</div>
                <div className="mt-1 truncate font-mono text-[15px] leading-none font-semibold text-texto">{kpi.valor}</div>
                <div className={`mt-1.5 truncate text-[9.5px] font-medium ${kpi.classe}`}>{kpi.variacao}</div>
              </div>
            ))}
          </div>
          <div className="grid min-w-0 gap-3 rounded-md border border-linha bg-painel-2/60 p-2.5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <span className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-texto-3">MRR · últimos 8 meses</span>
                <span className="shrink-0 font-mono text-[10px] font-medium text-sucesso">+18,2%</span>
              </div>
              <svg viewBox="0 0 180 44" className="mt-2 h-11 w-full" preserveAspectRatio="none" role="img" aria-label="Evolução do MRR">
                <polygon points="2,36 26,32 50,33 74,25 98,26 122,17 146,14 178,5 178,44 2,44" style={{ fill: "color-mix(in oklch, var(--cr-acento) 16%, transparent)" }} />
                <polyline points="2,36 26,32 50,33 74,25 98,26 122,17 146,14 178,5" fill="none" stroke="var(--cr-acento)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="178" cy="5" r="2.5" fill="var(--cr-acento)" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="mb-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-texto-3">Assentos</div>
              <div className="flex h-11 min-w-0 items-end gap-1" aria-hidden="true">
                {BARRAS_PREVIA.map((altura, i) => (
                  <span key={i} className="min-w-0 flex-1 rounded-t-[2px]" style={{ height: `${altura}%`, background: i === BARRAS_PREVIA.length - 1 ? "var(--cr-acento)" : "color-mix(in oklch, var(--cr-acento) 32%, transparent)" }} />
                ))}
              </div>
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-linha pt-2 font-mono text-[10px] text-texto-3">
            <span>Faturas: <span className="text-texto">142</span></span>
            <span>Churn: <span className="text-texto">2,1%</span></span>
            <span className="ml-auto inline-flex items-center gap-1 text-acento"><Icone nome="ok" tamanho={12} /> SLA 1h12</span>
          </div>
        </div>
      </div>
    </div>
  );
}
function DemoHero() {
  const [efeito, setEfeito] = useState<EfeitoText>("slide-up");
  const [chave, setChave] = useState(0);
  return (
    <div className="grid min-w-0 max-w-full gap-3 overflow-x-clip">
      <div className="flex flex-wrap items-center gap-1.5">
        {EFEITOS.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={efeito === e}
            onClick={() => {
              setEfeito(e);
              setChave((k) => k + 1);
            }}
            className={`inline-flex h-7 items-center rounded-md border px-2.5 text-[11.5px] transition-colors motion-reduce:transition-none ${
              efeito === e
                ? "border-acento bg-acento-suave font-semibold text-acento"
                : "border-linha bg-painel text-texto-2 hover:border-acento-borda"
            }`}
          >
            {e}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setChave((k) => k + 1)}
          className="inline-flex h-7 items-center rounded-md border border-linha-forte bg-painel px-2.5 text-[11.5px] text-texto transition-colors hover:border-acento-borda motion-reduce:transition-none"
        >
          Reproduzir
        </button>
      </div>
      <div className="relative min-w-0 max-w-full overflow-hidden overflow-x-clip rounded-lg border border-linha">
        <HeroTecnico
          key={chave}
          eyebrow="@craft/ui · Plataforma Universal v2.4"
          titulo="Da engenharia ao SaaS, uma só base."
          subtitulo="Componentes técnicos, camadas de produto e marketing compartilham tokens, acessibilidade e movimento funcional."
          ctaPrimario={
            <button type="button" className="inline-flex h-9 items-center rounded-md bg-acento px-4 text-[13px] font-medium text-acento-texto transition-[filter] hover:brightness-110 motion-reduce:transition-none">
              Começar agora
            </button>
          }
          ctaSecundario={
            <button type="button" className="inline-flex h-9 items-center rounded-md border border-linha-forte bg-painel px-4 text-[13px] text-texto transition-colors hover:border-acento-borda hover:bg-acento-suave motion-reduce:transition-none">
              Explorar componentes
            </button>
          }
          previa={<PreviaHero />}
          previaPosicao="lateral"
          grade
          efeitoTitulo={efeito}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--cr-acento)_14%,transparent),transparent_65%)]" />
      </div>
    </div>
  );
}
function DemoTextEffect() {
  const [efeito, setEfeito] = useState<EfeitoText>("slide-up");
  const [modo, setModo] = useState<ModoText>("palavra");
  const [chave, setChave] = useState(0);
  const botao = "inline-flex h-7 items-center rounded-md border px-2.5 text-[11.5px] transition-colors motion-reduce:transition-none";
  return (
    <div className="grid min-w-0 max-w-full gap-3 overflow-x-clip">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {EFEITOS.map((e) => (
            <button
              key={e}
              type="button"
              aria-pressed={efeito === e}
              onClick={() => { setEfeito(e); setChave((k) => k + 1); }}
              className={`${botao} ${efeito === e ? "border-acento bg-acento-suave font-semibold text-acento" : "border-linha bg-painel text-texto-2 hover:border-acento-borda"}`}
            >
              {e}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {(["palavra", "caractere"] as ModoText[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={modo === m}
              onClick={() => { setModo(m); setChave((k) => k + 1); }}
              className={`${botao} ${modo === m ? "border-acento bg-acento-suave font-semibold text-acento" : "border-linha bg-painel text-texto-2 hover:border-acento-borda"}`}
            >
              {m}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setChave((k) => k + 1)} className="inline-flex h-7 items-center rounded-md border border-linha-forte bg-painel px-2.5 text-[11.5px] text-texto transition-colors hover:border-acento-borda motion-reduce:transition-none">
          Reproduzir
        </button>
      </div>
      <div className="min-h-12 min-w-0 max-w-full overflow-x-clip rounded-md border border-linha bg-painel p-4">
        <TextEffect
          key={chave}
          texto="Precisão que escala com a obra."
          efeito={efeito}
          modo={modo}
          intervalo={38}
          duracao={280}
          as="span"
          className="text-[20px] font-semibold tracking-tight text-texto"
        />
      </div>
    </div>
  );
}
const TOKENS_OKLCH = [
  { nome: "acento", var: "--cr-acento" },
  { nome: "sucesso", var: "--cr-sucesso" },
  { nome: "alerta", var: "--cr-alerta" },
  { nome: "erro", var: "--cr-erro" },
  { nome: "contexto", var: "--cr-contexto" },
];

const TEMPOS_MOTION = [
  { rotulo: "micro", valor: "100ms", pct: 24 },
  { rotulo: "base", valor: "160ms", pct: 38 },
  { rotulo: "lenta", valor: "280ms", pct: 67 },
  { rotulo: "vitrine", valor: "420ms", pct: 100 },
];

function DemoBento() {
  return (
    <BentoGrid>
      <BentoCard
        colSpan={2}
        icone={<Icone nome="camadas" tamanho={16} />}
        titulo="Plataforma Universal"
        descricao="Core, Motion, App/SaaS, Marketing e Engenharia compartilham a mesma base de tokens OKLCH e acessibilidade."
      >
        <div className="grid min-w-0 gap-3">
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {TOKENS_OKLCH.map((token) => (
              <span key={token.nome} className="inline-flex items-center gap-1.5 rounded-md border border-linha bg-painel-2 px-2 py-1 font-mono text-[10px] text-texto-2">
                <span className="h-3 w-3 shrink-0 rounded-sm border border-linha-forte" style={{ background: `var(${token.var})` }} aria-hidden="true" />
                {token.nome}
                <span className="text-texto-3">OKLCH</span>
              </span>
            ))}
          </div>
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {["Core", "Motion", "App", "Marketing", "Engenharia"].map((t) => (
              <span key={t} className="rounded-full border border-acento-borda bg-acento-suave px-2 py-0.5 text-[11px] text-acento">{t}</span>
            ))}
          </div>
        </div>
      </BentoCard>
      <BentoCard
        icone={<Icone nome="buscar" tamanho={16} />}
        titulo="Paleta de comandos"
        descricao="Busca global com atalho Ctrl+K e ações rápidas por teclado."
      >
        <div className="min-w-0 overflow-hidden rounded-md border border-linha bg-painel-2">
          <div className="flex items-center gap-2 border-b border-linha px-2.5 py-1.5">
            <Icone nome="buscar" tamanho={13} className="shrink-0 text-texto-3" />
            <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-texto-2">Buscar componente…</span>
            <kbd className="shrink-0">Ctrl+K</kbd>
          </div>
          <ul className="divide-y divide-linha">
            {["Ir para Faturas", "Trocar tema", "Abrir paleta"].map((item, i) => (
              <li key={item} className={`flex items-center gap-2 px-2.5 py-1.5 text-[11px] ${i === 0 ? "bg-acento-suave font-medium text-acento" : "text-texto-2"}`}>
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-acento" aria-hidden="true" />
                <span className="truncate">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </BentoCard>
      <BentoCard
        icone={<Icone nome="processar" tamanho={16} />}
        titulo="Motion funcional"
        descricao="Curvas e durações padronizadas com respeito a data-motion e prefers-reduced-motion."
      >
        <div className="grid min-w-0 gap-1.5">
          {TEMPOS_MOTION.map((item) => (
            <div key={item.rotulo} className="flex min-w-0 items-center gap-2 font-mono text-[10px] text-texto-3">
              <span className="w-14 shrink-0">{item.rotulo}</span>
              <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-painel-2">
                <span className="block h-full rounded-full bg-acento" style={{ width: `${item.pct}%` }} />
              </span>
              <span className="w-10 shrink-0 text-right tabular-nums text-texto-2">{item.valor}</span>
            </div>
          ))}
        </div>
      </BentoCard>
      <BentoCard
        colSpan={2}
        icone={<Icone nome="grafico" tamanho={16} />}
        titulo="Engenharia + Produto"
        descricao="Do workbench CAD ao dashboard SaaS, a mesma densidade de informação e precisão tipográfica — sem carregar Three.js onde não há 3D."
      >
        <div className="grid min-w-0 gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sucesso/40 bg-sucesso/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sucesso">
              <Icone nome="ok" tamanho={12} />0 kB Three.js
            </span>
            <span className="rounded-full border border-acento-borda bg-acento-suave px-2 py-0.5 font-mono text-[10px] text-acento">Core 12 kB</span>
            <span className="rounded-full border border-linha bg-painel-2 px-2 py-0.5 font-mono text-[10px] text-texto-2">App 8 kB</span>
            <span className="rounded-full border border-linha bg-painel-2 px-2 py-0.5 font-mono text-[10px] text-texto-2">Marketing 6 kB</span>
          </div>
          <pre className="min-w-0 max-w-full overflow-x-auto rounded-md border border-linha bg-painel-2 p-2.5 font-mono text-[10.5px] leading-relaxed text-texto-2">
{`import { HeroTecnico } from "@craft/ui/marketing";
import { StatCard } from "@craft/ui/app";`}
          </pre>
        </div>
      </BentoCard>
    </BentoGrid>
  );
}
function DemoSpotlight() {
  return (
    <div className="grid min-w-0 max-w-full gap-4 overflow-x-clip md:grid-cols-2">
      <SpotlightCard className="min-h-[148px] min-w-0 max-w-full">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-acento-borda bg-acento-suave text-acento">
            <Icone nome="processar" tamanho={19} />
          </span>
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">Latência do brilho</div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="font-mono text-[26px] leading-none font-semibold text-texto">180ms</span>
              <span className="rounded-full border border-sucesso/40 bg-sucesso/10 px-1.5 py-0.5 text-[10px] font-medium text-sucesso">60 fps</span>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-texto-2">
              O brilho radial acompanha o ponteiro com contraste nítido e é desligado por completo em movimento reduzido.
            </p>
          </div>
        </div>
      </SpotlightCard>
      <SpotlightCard className="min-h-[148px] min-w-0 max-w-full" raio={180}>
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-acento-borda bg-acento-suave text-acento">
            <Icone nome="camadas" tamanho={19} />
          </span>
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">Isolamento de camadas</div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="font-mono text-[26px] leading-none font-semibold text-texto">7</span>
              <span className="text-[12px] text-texto-2">disciplinas com acento próprio</span>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-texto-2">
              O raio do gradiente pode ser ajustado por prop sem alterar o contorno, o foco ou o estado hover do cartão.
            </p>
          </div>
        </div>
      </SpotlightCard>
    </div>
  );
}
const TECNOLOGIAS = ["React 19", "Tailwind 4", "Base UI", "Motion", "TypeScript", "Vitest", "OKLCH", "A11y AA"];

function DemoMarquee() {
  return (
    <div className="min-w-0 max-w-full overflow-hidden overflow-x-clip rounded-md border border-linha bg-painel py-3">
      <Marquee
        rotulo="Tecnologias da plataforma"
        itens={TECNOLOGIAS.map((tecnologia) => (
          <span key={tecnologia} className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-linha-forte bg-painel-2 px-3 py-1 text-[11.5px] font-medium text-texto-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-acento" aria-hidden="true" />
            {tecnologia}
          </span>
        ))}
      />
    </div>
  );
}
function DemoMorphing() {
  return (
    <div className="grid min-w-0 max-w-full gap-3 overflow-x-clip md:grid-cols-2">
      <MorphingCard
        icone={<Icone nome="relatorio" tamanho={17} />}
        titulo="Memorial descritivo"
        resumo="NBR 9050 · acessibilidade"
        detalhe={
          <ul className="list-inside list-disc space-y-1">
            <li>Rotas acessíveis com largura mínima de 1,20 m.</li>
            <li>Rampas com inclinação máxima de 8,33%.</li>
            <li>Sanitários PCD conforme dimensões normativas.</li>
          </ul>
        }
      />
      <MorphingCard
        icone={<Icone nome="quantitativo" tamanho={17} />}
        titulo="Composição de custos"
        resumo="SINAPI · referência mensal"
        detalhe={<p>Mão de obra, materiais e equipamentos agrupados por etapa com composição própria e encargos sociais.</p>}
      />
    </div>
  );
}

function DemoSecaoTransicao() {
  const [chave, setChave] = useState(0);
  return (
    <div className="grid min-w-0 max-w-full gap-3 overflow-x-clip">
      <button
        type="button"
        onClick={() => setChave((k) => k + 1)}
        className="inline-flex h-7 w-fit items-center rounded-md border border-linha-forte bg-painel px-2.5 text-[11.5px] text-texto transition-colors hover:border-acento-borda motion-reduce:transition-none"
      >
        Remontar seção
      </button>
      <SecaoTransicao key={chave} efeito="slide-up" rotulo="Exemplo de seção com transição">
        <div className="flex min-w-0 flex-wrap items-start gap-3 rounded-md border border-linha bg-painel p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-acento-borda bg-acento-suave text-acento">
            <Icone nome="processar" tamanho={17} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-wrap items-baseline gap-2">
              <span className="text-[13px] font-semibold text-texto">SecaoTransicao</span>
              <span className="font-mono text-[10px] text-texto-3">420ms · once</span>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-texto-2">
              A seção entra com fade + slide-up quando cruza o viewport e renderiza visível imediatamente em movimento reduzido.
            </p>
          </div>
        </div>
      </SecaoTransicao>
    </div>
  );
}
const PLANOS: PlanoPreco[] = [
  {
    id: "essencial",
    nome: "Essencial",
    preco: "R$ 0",
    periodo: "/mês",
    descricao: "Para validar o design system em um projeto.",
    recursos: ["Core e Motion", "1 workspace ativo", "1.000 visualizações/mês", "Comunidade"],
    cta: (
      <button type="button" className="inline-flex h-8 w-full items-center justify-center rounded-md border border-linha-forte bg-painel text-[12px] text-texto transition-colors hover:border-acento-borda motion-reduce:transition-none">
        Começar grátis
      </button>
    ),
  },
  {
    id: "pro",
    nome: "Profissional",
    preco: "R$ 89",
    periodo: "/mês por assento",
    descricao: "Para times de engenharia e produto em produção.",
    recursos: ["Tudo do Essencial", "App / SaaS & IA", "20 workspaces ativos", "SSO básico", "Suporte prioritário em 1 dia útil"],
    destaque: true,
    selo: (
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-acento" aria-hidden="true" />
        Recomendado
      </span>
    ),
    cta: (
      <button type="button" className="inline-flex h-8 w-full items-center justify-center rounded-md bg-acento text-[12px] font-medium text-acento-texto transition-[filter] hover:brightness-110 motion-reduce:transition-none">
        Assinar Pro
      </button>
    ),
  },
  {
    id: "empresa",
    nome: "Empresa",
    preco: "Sob consulta",
    descricao: "Para operações com múltiplos times, SSO e auditoria.",
    recursos: ["Tudo do Profissional", "Workspaces ilimitados", "SSO SAML e auditoria", "SLA dedicado 99,98%", "Gerente de conta"],
    cta: (
      <button type="button" className="inline-flex h-8 w-full items-center justify-center rounded-md border border-linha-forte bg-painel text-[12px] text-texto transition-colors hover:border-acento-borda motion-reduce:transition-none">
        Falar com vendas
      </button>
    ),
  },
];

const COLUNAS: ColunaComparativa[] = [
  { id: "essencial", nome: "Essencial" },
  { id: "pro", nome: "Profissional", destaque: true },
  { id: "empresa", nome: "Empresa" },
];

const LINHAS: LinhaComparativa[] = [
  { nome: "Workspaces ativos", valores: { essencial: "1", pro: "20", empresa: "Ilimitados" } },
  { nome: "Core + Motion", valores: { essencial: true, pro: true, empresa: true } },
  { nome: "App / SaaS & IA", valores: { essencial: false, pro: true, empresa: true } },
  { nome: "SSO SAML", valores: { essencial: false, pro: "parcial", empresa: true } },
  { nome: "Auditoria e logs", valores: { essencial: false, pro: false, empresa: true } },
  { nome: "SLA de suporte", valores: { essencial: "48h", pro: "24h", empresa: "1h · 99,98%" } },
  { nome: "Viewport 3D", valores: { essencial: false, pro: "parcial", empresa: true } },
];
const CODIGO_HERO = `<HeroTecnico eyebrow="@craft/ui · Plataforma Universal v2.4"
  titulo="Da engenharia ao SaaS, uma só base." subtitulo="…"
  ctaPrimario={<button>Começar agora</button>}
  previa={<PreviaHero />} previaPosicao="lateral" grade efeitoTitulo="slide-up" />`;

const CODIGO_TEXT = `<TextEffect texto="Precisão que escala com a obra." efeito="slide-up"
  modo="palavra" intervalo={38} duracao={280} as="span" />`;

const CODIGO_BENTO = `<BentoGrid>
  <BentoCard colSpan={2} titulo="Plataforma Universal" descricao="…">
    <TokensOKLCH />
  </BentoCard>
  <BentoCard titulo="Paleta de comandos" descricao="…"><BarraCtrlK /></BentoCard>
</BentoGrid>

<SpotlightCard raio={180}>…</SpotlightCard>`;

const CODIGO_MARQUEE = `<Marquee rotulo="Tecnologias da plataforma"
  itens={["React 19", "Tailwind 4", "Base UI", "Motion"]} />`;

const CODIGO_MORPH = `<MorphingCard titulo="Memorial descritivo" resumo="NBR 9050 · acessibilidade" detalhe={<ul>…</ul>} />

<SecaoTransicao efeito="slide-up" rotulo="Exemplo de seção com transição"><div>…</div></SecaoTransicao>`;

const CODIGO_PLANOS = `<GradePlanos planos={PLANOS} titulo="Planos" subtitulo="Escolha o nível ideal." />

<TabelaComparativa planos={COLUNAS} recursos={LINHAS} legenda="Parcial = sob consulta." />`;
export function MarketingLanding() {
  return (
    <article className="mx-auto w-full min-w-0 max-w-[1180px] overflow-x-clip px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Produto · Marketing & Landing"
        titulo="Landing pages com a mesma base técnica"
        resumo="A camada @craft/ui/marketing traz hero, animação de texto, bento grid, spotlight, marquee, cartão morfológico, transição de seção, planos e tabela comparativa — responsivos e fiéis aos tokens do design system."
      />
      <div className="mt-8 min-w-0 max-w-full space-y-8 overflow-x-clip">
        <BlocoDemo
          titulo="HeroTecnico + TextEffect"
          descricao="Hero com grade, prévia lateral rica de produto, CTAs e efeito de entrada no título configurável entre slide-up, blur e fade."
          codigo={CODIGO_HERO}
          previewClassName=""
        >
          <DemoHero />
        </BlocoDemo>
        <BlocoDemo
          titulo="TextEffect"
          descricao="Anima o texto por palavra ou caractere com atraso escalonado; em movimento reduzido renderiza estático imediatamente."
          codigo={CODIGO_TEXT}
        >
          <DemoTextEffect />
        </BlocoDemo>
        <BlocoDemo
          titulo="BentoGrid, BentoCard e SpotlightCard"
          descricao="Grade bento assimétrica com previews visuais reais dentro de cada card e cartões com brilho radial que segue o ponteiro."
          codigo={CODIGO_BENTO}
        >
          <div className="grid min-w-0 max-w-full gap-5 overflow-x-clip">
            <DemoBento />
            <DemoSpotlight />
          </div>
        </BlocoDemo>
        <BlocoDemo
          titulo="Marquee"
          descricao="Faixa infinita com chips de acento, pausa no hover e fallback estático em movimento reduzido."
          codigo={CODIGO_MARQUEE}
        >
          <DemoMarquee />
        </BlocoDemo>
        <BlocoDemo
          titulo="MorphingCard e SecaoTransicao"
          descricao="Cartão expansível acessível por teclado e seção que revela com fade/slide-up ao entrar no viewport."
          codigo={CODIGO_MORPH}
        >
          <div className="grid min-w-0 max-w-full gap-5 overflow-x-clip">
            <DemoMorphing />
            <DemoSecaoTransicao />
          </div>
        </BlocoDemo>
        <BlocoDemo
          titulo="GradePlanos e TabelaComparativa"
          descricao="Planos com destaque do recomendado e tabela comparativa com scroll horizontal seguro no mobile."
          codigo={CODIGO_PLANOS}
          previewClassName=""
        >
          <div className="min-w-0 max-w-full overflow-x-clip">
            <GradePlanos
              planos={PLANOS}
              titulo="Planos da plataforma"
              subtitulo="Comece grátis e evolua conforme o time cresce."
              colunas={3}
              className="min-w-0 max-w-full overflow-x-clip"
            />
            <div className="min-w-0 max-w-full overflow-x-clip border-t border-linha bg-painel p-4 sm:p-5">
              <TabelaComparativa
                planos={COLUNAS}
                recursos={LINHAS}
                rotulo="Comparação dos planos"
                legenda="Parcial = disponível sob consulta."
              />
            </div>
          </div>
        </BlocoDemo>
      </div>
    </article>
  );
}

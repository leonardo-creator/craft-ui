import { useState } from "react";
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

function PreviaHero() {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-texto-3">Avanço da obra</span>
        <span className="rounded-full border border-acento-borda bg-acento-suave px-2 py-0.5 font-mono text-[10px] text-acento">
          tempo real
        </span>
      </div>
      <div className="font-mono text-[26px] leading-none font-semibold text-texto">62,4%</div>
      <div className="h-1.5 overflow-hidden rounded-full bg-painel-2">
        <div className="h-full w-[62%] rounded-full bg-acento" />
      </div>
      <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-texto-2">
        <span>Prazo: 42 dias</span>
        <span className="text-right">1.284 medições</span>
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
            className={`inline-flex h-7 items-center rounded-md border px-2.5 text-[11.5px] transition-colors ${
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
          className="inline-flex h-7 items-center rounded-md border border-linha-forte bg-painel px-2.5 text-[11.5px] text-texto hover:border-acento-borda"
        >
          Reproduzir
        </button>
      </div>
      <div className="min-w-0 max-w-full overflow-hidden overflow-x-clip rounded-md border border-linha">
        <HeroTecnico
          key={chave}
          eyebrow="@craft/ui · Plataforma Universal v2.4"
          titulo="Da engenharia ao SaaS, uma só base."
          subtitulo="Componentes técnicos, camadas de produto e marketing compartilham tokens, acessibilidade e movimento funcional."
          ctaPrimario={
            <button
              type="button"
              className="inline-flex h-9 items-center rounded-md bg-acento px-4 text-[13px] font-medium text-acento-texto hover:brightness-110"
            >
              Começar agora
            </button>
          }
          ctaSecundario={
            <button
              type="button"
              className="inline-flex h-9 items-center rounded-md border border-linha-forte bg-painel px-4 text-[13px] text-texto hover:border-acento-borda hover:bg-acento-suave"
            >
              Explorar componentes
            </button>
          }
          previa={<PreviaHero />}
          previaPosicao="lateral"
          grade
          efeitoTitulo={efeito}
        />
      </div>
    </div>
  );
}

function DemoTextEffect() {
  const [efeito, setEfeito] = useState<EfeitoText>("slide-up");
  const [modo, setModo] = useState<ModoText>("palavra");
  const [chave, setChave] = useState(0);
  return (
    <div className="grid min-w-0 max-w-full gap-3 overflow-x-clip">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {EFEITOS.map((e) => (
            <button
              key={e}
              type="button"
              aria-pressed={efeito === e}
              onClick={() => {
                setEfeito(e);
                setChave((k) => k + 1);
              }}
              className={`inline-flex h-7 items-center rounded-md border px-2.5 text-[11.5px] transition-colors ${
                efeito === e
                  ? "border-acento bg-acento-suave font-semibold text-acento"
                  : "border-linha bg-painel text-texto-2 hover:border-acento-borda"
              }`}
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
              onClick={() => {
                setModo(m);
                setChave((k) => k + 1);
              }}
              className={`inline-flex h-7 items-center rounded-md border px-2.5 text-[11.5px] transition-colors ${
                modo === m
                  ? "border-acento bg-acento-suave font-semibold text-acento"
                  : "border-linha bg-painel text-texto-2 hover:border-acento-borda"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setChave((k) => k + 1)}
          className="inline-flex h-7 items-center rounded-md border border-linha-forte bg-painel px-2.5 text-[11.5px] text-texto hover:border-acento-borda"
        >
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

function DemoBento() {
  return (
    <BentoGrid>
      <BentoCard
        colSpan={2}
        titulo="Plataforma Universal"
        descricao="Core, Motion, App/SaaS, Marketing e Engenharia compartilham a mesma base de tokens e acessibilidade."
      >
        <div className="flex flex-wrap gap-1.5">
          {["Core", "Motion", "App", "Marketing", "Engenharia"].map((t) => (
            <span key={t} className="rounded-full border border-linha bg-painel-2 px-2 py-0.5 text-[11px] text-texto-2">
              {t}
            </span>
          ))}
        </div>
      </BentoCard>
      <BentoCard titulo="Motion funcional" descricao="Curvas e durações padronizadas com respeito a data-motion e prefers-reduced-motion." />
      <BentoCard titulo="7 disciplinas" descricao="Acento e identidade visual trocados por dataset sem alterar componentes." />
      <BentoCard
        colSpan={2}
        titulo="Engenharia + Produto"
        descricao="Do workbench CAD ao dashboard SaaS, a mesma densidade de informação e precisão tipográfica."
      />
    </BentoGrid>
  );
}

function DemoSpotlight() {
  return (
    <div className="grid min-w-0 max-w-full gap-4 overflow-x-clip md:grid-cols-2">
      <SpotlightCard className="min-h-[140px]">
        <div className="text-[13px] font-semibold text-texto">SpotlightCard</div>
        <p className="mt-1 text-[12px] leading-relaxed text-texto-2">
          Mova o ponteiro sobre o cartão: o brilho radial acompanha a posição e é desligado em movimento reduzido.
        </p>
      </SpotlightCard>
      <SpotlightCard className="min-h-[140px]" raio={180}>
        <div className="text-[13px] font-semibold text-texto">Raio customizado</div>
        <p className="mt-1 text-[12px] leading-relaxed text-texto-2">
          O raio do gradiente pode ser ajustado por prop sem mudar o estilo do contorno ou do estado hover.
        </p>
      </SpotlightCard>
    </div>
  );
}

function DemoMarquee() {
  return (
    <div className="min-w-0 max-w-full overflow-hidden overflow-x-clip rounded-md border border-linha bg-painel py-3">
      <Marquee
        rotulo="Tecnologias da plataforma"
        itens={["React 19", "Tailwind 4", "Base UI", "Motion", "Three.js", "TypeScript", "Vitest", "OKLCH"]}
      />
    </div>
  );
}

function DemoMorphing() {
  return (
    <div className="grid min-w-0 max-w-full gap-3 overflow-x-clip md:grid-cols-2">
      <MorphingCard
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
        className="inline-flex h-7 w-fit items-center rounded-md border border-linha-forte bg-painel px-2.5 text-[11.5px] text-texto hover:border-acento-borda"
      >
        Remontar seção
      </button>
      <SecaoTransicao key={chave} efeito="slide-up" rotulo="Exemplo de seção com transição">
        <div className="rounded-md border border-linha bg-painel p-4">
          <div className="text-[13px] font-semibold text-texto">SecaoTransicao</div>
          <p className="mt-1 text-[12px] leading-relaxed text-texto-2">
            A seção entra com fade + slide-up quando cruza o viewport e renderiza visível imediatamente em movimento reduzido.
          </p>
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
    descricao: "Para começar com o core e componentes base.",
    recursos: ["Core e Motion", "1 projeto ativo", "Comunidade"],
    cta: (
      <button type="button" className="inline-flex h-8 w-full items-center justify-center rounded-md border border-linha-forte bg-painel text-[12px] text-texto hover:border-acento-borda">
        Começar grátis
      </button>
    ),
  },
  {
    id: "pro",
    nome: "Profissional",
    preco: "R$ 89",
    periodo: "/mês",
    descricao: "Para equipes de engenharia e produto.",
    recursos: ["Tudo do Essencial", "App / SaaS & IA", "20 projetos ativos", "Suporte prioritário"],
    destaque: true,
    selo: "Mais popular",
    cta: (
      <button type="button" className="inline-flex h-8 w-full items-center justify-center rounded-md bg-acento text-[12px] font-medium text-acento-texto hover:brightness-110">
        Assinar Pro
      </button>
    ),
  },
  {
    id: "empresa",
    nome: "Empresa",
    preco: "Sob consulta",
    descricao: "Para operações com múltiplos times e SSO.",
    recursos: ["Tudo do Profissional", "Workspaces ilimitados", "SSO e auditoria", "SLA dedicado"],
    cta: (
      <button type="button" className="inline-flex h-8 w-full items-center justify-center rounded-md border border-linha-forte bg-painel text-[12px] text-texto hover:border-acento-borda">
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
  { nome: "Projetos ativos", valores: { essencial: "1", pro: "20", empresa: "Ilimitados" } },
  { nome: "Core + Motion", valores: { essencial: true, pro: true, empresa: true } },
  { nome: "App / SaaS & IA", valores: { essencial: false, pro: true, empresa: true } },
  { nome: "Viewport 3D", valores: { essencial: false, pro: "parcial", empresa: true } },
  { nome: "SSO e auditoria", valores: { essencial: false, pro: false, empresa: true } },
];

const CODIGO_HERO = `<HeroTecnico
  eyebrow="@craft/ui · Plataforma Universal v2.4"
  titulo="Da engenharia ao SaaS, uma só base."
  subtitulo="Componentes técnicos e de produto na mesma base."
  ctaPrimario={<button>Começar agora</button>}
  previa={<PreviaHero />}
  previaPosicao="lateral"
  grade
  efeitoTitulo="slide-up"
/>`;

const CODIGO_TEXT = `<TextEffect
  texto="Precisão que escala com a obra."
  efeito="slide-up"
  modo="palavra"
  intervalo={38}
  duracao={280}
  as="span"
/>`;

const CODIGO_BENTO = `<BentoGrid>
  <BentoCard colSpan={2} titulo="Plataforma Universal" descricao="…" />
  <BentoCard titulo="Motion funcional" descricao="…" />
</BentoGrid>

<SpotlightCard raio={180}>…</SpotlightCard>`;

const CODIGO_MARQUEE = `<Marquee
  rotulo="Tecnologias da plataforma"
  itens={["React 19", "Tailwind 4", "Base UI", "Motion"]}
/>`;

const CODIGO_MORPH = `<MorphingCard
  titulo="Memorial descritivo"
  resumo="NBR 9050 · acessibilidade"
  detalhe={<ul>…</ul>}
/>

<SecaoTransicao efeito="slide-up" rotulo="Exemplo de seção com transição">
  <div>…</div>
</SecaoTransicao>`;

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
          descricao="Hero com grade, prévia lateral, CTAs e efeito de entrada no título configurável entre slide-up, blur e fade."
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
          descricao="Grade bento responsiva de 1 a 3 colunas e cartões com brilho radial que segue o ponteiro."
          codigo={CODIGO_BENTO}
        >
          <div className="grid min-w-0 max-w-full gap-5 overflow-x-clip">
            <DemoBento />
            <DemoSpotlight />
          </div>
        </BlocoDemo>
        <BlocoDemo
          titulo="Marquee"
          descricao="Faixa infinita com pausa no hover e fallback estático em movimento reduzido."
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
          descricao="Planos com destaque e tabela comparativa com scroll horizontal seguro no mobile."
          codigo={CODIGO_PLANOS}
          previewClassName=""
        >
          <div className="min-w-0 max-w-full overflow-x-clip">
            <GradePlanos planos={PLANOS} titulo="Planos da plataforma" subtitulo="Comece grátis e evolua conforme o time cresce." colunas={3} />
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

# 01 — Visão, Objetivo e Arquitetura Modular do `@craft/ui` Universal

> **Status:** Proposta canônica (aguardando validação do gate de alinhamento)
> **Base auditada:** `@craft/ui@2.3.0` (`G:\WEB\craftui\craft-ui`, commit `6204757`)
> **Vitrine:** https://craft-ui-tan.vercel.app

---

## 1. Diagnóstico do Estado Atual (`v2.3.0`)

Na auditoria do repositório atual, o `@craft/ui` apresenta uma base técnica sólida para engenharia, porém estruturalmente acoplada:

- **Inventário real:** 66 arquivos de código (`.ts`/`.tsx`) e 27 arquivos de teste (321 testes no Vitest) em `packages/ui/src`, cobrindo 9 pastas (`base`, `comandos`, `dialogo`, `docks`, `arquivo`, `tabela`, `viewport`, `graficos`, `web`).
- **Baseline de testes auditado:** 320/321 testes passando em `vitest run` (1 timeout de 5000ms em `src/docks/DockResultados.test.tsx` causado por contenção de ambiente jsdom em paralelo — 68,6s totais). Estabilizar a execução do Vitest entra na Onda 0.
- **Acoplamento no barrel principal:** `packages/ui/package.json` expõe apenas 3 entrypoints: `"."` (`./src/index.ts`), `"./viewport"` (`./src/viewport/index.ts`) e `"./styles.css"`. O entrypoint raiz `"."` re-exporta **tudo junto** — controles básicos, `Ribbon`, `AreaTrabalho`, `Gantt`, `Canvas2DInfinito`, renderers 2D de hidráulica/saneamento/estrutural/MEP/MEF, `cadInput` e peças `web/`.
- **Tokens e temas:** `packages/ui/src/styles.css` define tokens `--cr-*` em hex estáticos para claro/escuro (`data-tema="escuro"`) e 7 disciplinas (`data-disciplina="krono|atlas|hefesto|nereu|styx|metis|ares"`). Ainda não há camada `OKLCH`, tokens de motion, nem suporte a temas genéricos de SaaS/produto fora das 7 frentes.
- **Overlays e primitivos:** `Dialogo`, `PaletaComandos`, `Ribbon`, `MenuContexto`, `Selecao`, `Alternar`, `Abas` e `Acordeao` são implementados manualmente (foco via `setTimeout`, `fixed`/`z-[100]`), sem primitiva headless padronizada nem Popover API / Anchor Positioning.
- **Vitrine (`apps/galeria`):** expõe 7 rotas principais (`Início`, `Fundação`, `Controles`, `Workbench`, `Canvas 2D`, `Viewport 3D`, `Gantt & Gráficos`), deixando parte dos componentes `web/` e novos cenários SaaS/IA/Landing fora da vitrine navegável.
- **Descoberta por agentes:** não existe `DESIGN.md` nem `registry.json` legível por máquina para consumo direto por agentes (Agy, Claude Code, Codex, OpenCode, Vibe, Hermes, `cmdc`).

---

## 2. O Que é o Novo `@craft/ui` Universal

O `@craft/ui` deixa de ser apenas a biblioteca de *Technical Engineering Workbench* das 7 frentes Craft para se tornar o **Design System e Plataforma de Componentes Universal** de **todos** os aplicativos de Leonardo Juvencio:

| Categoria de Aplicação | Exemplos Reais | Necessidades Principais |
|---|---|---|
| **1. Engenharia & Workbench Técnico** | Krono, Atlas, Hefesto, Nereu, Métis, Styx, Ares | Alta densidade, `InputEngenharia`, `Ribbon`, `AreaTrabalho` (docks), `PaletaComandos`, `TabelaDados`, `Gantt`, `Canvas2DInfinito`, `Viewport3D`, atalhos de teclado, `tabular-nums`. |
| **2. SaaS, Dashboards & Apps Internos** | ERP/Oficina, Gestão de Obra/RDO, Conformidade, SaneaControl, Controle Pessoal, Plataformas de Estudo | Navegação limpa (AppShell/Sidebar), KPIs com transição numérica, tabelas filtráveis, formulários ricos, fluxos guiados, auth, upload, ações contextuais em lote, estados completos (`loading`/`empty`/`error`/`success`). |
| **3. Apps com IA & Agentes** | Copilotos, chats técnicos, revisores, dashboards de agentes | Prompt composer adaptativo (`field-sizing: content`), streaming feedback, citações/diffs, barras de ação contextual, painéis laterais e command stacks. |
| **4. Marketing, Landing Pages & Vitrine** | `apps/galeria` (`craft-ui-tan.vercel.app`), páginas comerciais de produtos | Hero de alto impacto, Bento grids editoriais, comparativos, pricing, social proof, motion expressivo controlado, zero dependência de Three.js/CAD/Gantt. |

---

## 3. Limites de Escopo (O que NÃO entra no `@craft/ui`)

Para evitar que a biblioteca vire um monólito incontrolável:

1. **Zero lógica de negócio ou acoplamento a backend:** o `@craft/ui` nunca faz `fetch`, não conhece Prisma, Supabase, Auth.js, Stripe ou endpoints específicos. Componentes como `FormularioAcesso` e `EnvioArquivo` apenas coletam/validam input e delegam via callbacks.
2. **Zero CSS-in-JS em runtime:** toda estilização continua baseada em **Tailwind CSS v4** (`@source "./"`, `@theme inline`) + variáveis CSS `--cr-*`.
3. **Zero dependência obrigatória pesada no core:** `three`, `@react-three/fiber`, `@react-three/drei`, `motion/react` e `@number-flow/react` **nunca** entram como dependência obrigatória de `@craft/ui/core`.
4. **Zero clones visuais genéricos (anti-slop):** absorver arquitetura e padrões das referências de mercado, mas mantendo a identidade técnica, limpa, de alto contraste e anti-excesso-de-cards do ecossistema Craft.

---

## 4. Arquitetura Modular de Entrypoints (Zero Bloat)

O pacote `@craft/ui` passa a expor subpaths especializados e tree-shakeable no `packages/ui/package.json`. Um app escolhe exatamente as camadas que precisa:

```text
@craft/ui
├── ./styles.css          # Tokens base (--cr-*, OKLCH, motion, foco, utilitários nativos)
├── ./themes/*.css        # (Opcional) Presets extras de tema/produto além das 7 disciplinas
├── ./core                # Primitivas headless + estilizadas (Botao, Campo, Input, Select, Switch,
│                         #   Tabs, Accordion, Dialog, Popover, Tooltip, Menu, Badge, Alert,
│                         #   Skeleton, EmptyState, Icone, temas) — ZERO 3D, ZERO CAD, ZERO Gantt
├── ./app                 # Camada de produto SaaS/Dashboard/IA (AppShell, Sidebar, Indicador/KPI,
│                         #   BarraFiltros, Paginacao, Assistente, LinhaDoTempo, FormularioAcesso,
│                         #   EnvioArquivo, ActionBar, CommandStack, FacetedFilter, Editable,
│                         #   MaskInput, SegmentedInput, TabelaDados, QuadroKanban, AI PromptBox)
├── ./motion              # Camada de micro-interações e animações (MotionProvider, NumberFlow
│                         #   wrapper, SlidingTabs, MorphDialog, AnimatedList, presets funcional
│                         #   vs vitrine, respeito estrito a prefers-reduced-motion)
├── ./marketing           # Blocos de Landing Page e Vitrine (Hero, FeatureBento, MetricStrip,
│                         #   PricingTable, ComparisonGrid, TestimonialMarquee, CtaBanner,
│                         #   SpotlightCard — usados em apps/galeria e sites comerciais)
├── ./engineering         # Camada técnica/workbench (Ribbon, BarraFerramentas, PaletaComandos,
│                         #   AreaTrabalho, Arvore, AbasDocumento, DockResultados,
│                         #   GradePropriedades, InputEngenharia, parseEngenharia, IndicadorCalculo,
│                         #   ArquivoProjeto, GuardaAlteracoes, GradeTarefas, Gantt, Cronograma,
│                         #   GraficoXY, GraficoCombo, DiagramaBarra, PerfilLongitudinal,
│                         #   DiagramaNos, Sparkline, Canvas2DInfinito, Prancheta2D, cadInput,
│                         #   renderers2d/*)
├── ./viewport            # Camada 3D isolada (Viewport3D, GradeAdaptativa, ViewCube,
│                         #   GizmoEdicao3D, primitivas3d/*) — única entrada que puxa three/R3F
└── . (raiz legado)       # Barrel de compatibilidade 100% retrocompatível com v2.3.0
```

### Regra de Grafo de Dependências Interno (Acíclico)

```mermaid
flowchart TD
    Styles["@craft/ui/styles.css"] --> Core["@craft/ui/core"]
    Core --> Motion["@craft/ui/motion"]
    Core --> App["@craft/ui/app"]
    Core --> Engineering["@craft/ui/engineering"]
    Core --> Marketing["@craft/ui/marketing"]
    Motion -.->|"opcional"| App
    Motion -.->|"opcional"| Marketing
    Engineering --> Viewport["@craft/ui/viewport (Three/R3F)"]
    Core --> Legacy["@craft/ui (raiz compat v2.3)"]
    App --> Legacy
    Engineering --> Legacy
```

- **Regra rígida:** `./core` nunca importa de `./app`, `./engineering`, `./marketing`, `./motion` ou `./viewport`.
- **Regra rígida:** `./app` e `./marketing` nunca importam de `./engineering` nem `./viewport` (garantindo bundle enxuto em SaaS e landing pages).
- **Regra rígida:** `sideEffects: ["*.css"]` no `package.json` para maximizar tree-shaking nos bundlers (Vite, Next.js/Turbopack, esbuild).

---

## 5. Política de Retrocompatibilidade com `@craft/ui@2.3.0`

As 7 frentes Craft (Krono, Atlas, Hefesto, Nereu, Métis, Styx, Ares) já consomem `@craft/ui` e `@craft/ui/viewport`. A política é **zero quebra silenciosa**:

1. **Exports preservados na raiz (`"."`) e em `"./viewport"`:** todos os símbolos atualmente exportados em `packages/ui/src/index.ts` e `packages/ui/src/viewport/index.ts` continuam existindo com a mesma assinatura e comportamento (inclusive `comandos/compat.ts`).
2. **Tokens CSS preservados:** todos os nomes `--cr-*` e mapeamentos `@theme inline` (`--color-fundo`, `--color-acento`, etc.) permanecem válidos. A evolução para `OKLCH` e tokens de motion é **aditiva** e mantém fallback seguro.
3. **Atributos de tema preservados:** `data-tema="escuro"` e `data-disciplina="krono|atlas|..."` continuam funcionando exatamente como hoje; novos atributos (`data-produto`, `data-densidade`, `data-motion`) são opcionais com defaults retrocompatíveis.
4. **Critérios U01–U17 preservados e expandidos:** nenhum dos 17 critérios atuais em `docs/CRITERIOS.md` pode regredir; novos critérios (U18+ cobrindo Motion, SaaS/Responsividade, Popover/Anchor e AI-Native) serão adicionados sem invalidar os existentes.
5. **Migração gradual (opt-in):** as 7 frentes podem permanecer importando de `"@craft/ui"` sem pressa; novos apps (SaaS, IA, landing pages) já nascem importando de `"@craft/ui/core"`, `"@craft/ui/app"`, `"@craft/ui/motion"` e `"@craft/ui/marketing"`.

---

## 6. Padrões Inegociáveis de Qualidade

- **Stack base:** React 19, TypeScript `strict: true`, Tailwind CSS v4 (`@source "./"`, `@theme inline`).
- **Acessibilidade:** WCAG 2.2 AA (contraste verificado em claro e escuro, navegação completa por teclado, foco visível, `aria-*` corretos, alvos de clique adequados em mobile).
- **Densidade configurável:**
  - `data-densidade="compacta"` (default em workbenches de engenharia: `13px`, inputs `h-7`/`h-8`, tabelas densas).
  - `data-densidade="confortavel"` (default recomendado para SaaS/dashboards: `14px`, inputs `h-9`, maior respiro).
  - `data-densidade="editorial"` (landing pages e vitrine: tipografia expressiva e espaçamento amplo).
- **Disciplina de Motion:**
  - **Produto / Workbench:** `100–180ms`, curvas rápidas e precisas (`ease-out` / spring sem bounce exagerado), nunca bloqueia input nem atrasa atalho de teclado.
  - **Vitrine / Landing:** `250–500ms`, entrada coordenada e micro-efeitos visuais restritos a `@craft/ui/marketing` e `apps/galeria`.
  - **Acessibilidade de movimento:** `prefers-reduced-motion: reduce` e atributo `data-motion="reduzido"` desativam/simplificam animações em todas as camadas.

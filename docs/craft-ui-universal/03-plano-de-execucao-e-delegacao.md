# 03 — Plano de Execução em Ondas e Protocolo de Delegação (`cmdc` + DeepSeek)

> **Regra de Execução:** O Arquiteto/Orquestrador **não escreve código de produção diretamente**. Cada lote é especificado, delegado ao **Command Code (`cmdc`)** rodando **DeepSeek** (`deepseek/deepseek-v4.1-flash`), validado por gates reais e revisado criticamente antes de qualquer merge em `main`.

## Decisões Técnicas Fechadas (ADR)
1. **Sincronização inicial:** `git fetch origin` validado — `main` em paridade exata com `origin/main` (`6204757`).
2. **Versionamento:** preservar 100% de retrocompatibilidade em `"."` e `"./viewport"`; evoluir para **`v2.4.0`** ao fechar a evolução universal (sem breaking changes para as 7 frentes).
3. **Dependências aprovadas:** `@base-ui/react` (core headless tree-shakeable), `motion` (`motion/react`, peerDependency opcional para `@craft/ui/motion` e `@craft/ui/marketing`) e `@number-flow/react` (peerDependency opcional para transições numéricas `tabular-nums`).
4. **Tokens de Motion canônicos:** `--cr-dur-micro` (`100ms`), `--cr-dur-base` (`160ms`), `--cr-dur-lenta` (`280ms`), `--cr-dur-vitrine` (`420ms`), curvas `--cr-ease-out`, `--cr-ease-spring-snappy` e `--cr-ease-spring-gentle` via `linear(...)`, todos zerados sob `@media (prefers-reduced-motion: reduce)` e `:root[data-motion="reduzido"]`.
5. **Distribuição:** manter source TS direto via workspace/submodule/git (padrão atual das frentes) com `exports` limpos e `sideEffects: ["*.css"]` em `packages/ui/package.json`.

---

## 1. Roadmap em Ondas (Onda 0 a Onda 5)

| Onda | Objetivo Principal | Lotes Principais | Status |
|---|---|---|---|
| **Onda 0 — Fundação Modular, Tokens & Baseline Verde** | Separar entrypoints sem quebrar `v2.3.0`, evoluir `styles.css` (`OKLCH` + densidades + motion CSS + `@starting-style`), estabilizar Vitest e criar `DESIGN.md` inicial. | `L0.1` Entrypoints & `package.json` (`./core`, `./app`, `./engineering`, `./motion`, `./marketing`, `./viewport`, `.` compat)<br>`L0.2` Tokens `OKLCH`, `data-densidade`, `data-produto`, `data-motion`, `linear()` springs e `@starting-style` em `styles.css`<br>`L0.3` Estabilização da suíte Vitest (resolver timeout de contenção em `DockResultados.test.tsx` e garantir 100% GREEN)<br>`L0.4` Criação de `DESIGN.md` na raiz + regras de grafo de dependências | `concluída` |
| **Onda 1 — Camada Headless (`@craft/ui/core` sobre Base UI + Nativo)** | Migrar controles interativos do `./core` para `@base-ui/react` + Popover/Anchor Positioning progressivo, preservando 100% da API atual das 7 frentes. | `L1.1` Primitivas de overlay (`Dialogo`, `Popover`, `Tooltip`, `MenuContexto`) sobre Base UI + Popover API / Anchor Positioning<br>`L1.2` Primitivas de formulário e navegação (`Selecao`, `Alternar`, `Checkbox`, `Radio`, `Abas`, `Acordeao`, `Segmentado`) sobre Base UI<br>`L1.3` Testes de acessibilidade/teclado (WCAG 2.2 AA, focus trap, Escape, roving tabindex) + regressão das 7 frentes | `concluída` |
| **Onda 2 — Camada de Motion (`@craft/ui/motion`)** | Criar camada opt-in de Design Engineering com separação estrita entre motion funcional (`100–180ms`) e vitrine (`250–500ms`), respeitando `prefers-reduced-motion`. | `L2.1` `CraftMotionProvider`, presets de transição e `AbasDeslizantes` / `SegmentadoDeslizante` (estilo Linear)<br>`L2.2` `NumeroAnimado` (`@number-flow/react`) + integração opt-in no `Indicador` (KPI) e `DockResultados`<br>`L2.3` `DialogoMorfico`, `ListaAnimada` e testes de `prefers-reduced-motion` / `data-motion="reduzido"` | `concluída` |
| **Onda 3 — Componentes Universais de Produto & IA (`@craft/ui/app`)** | Preencher lacunas reais para SaaS, dashboards, apps internos e apps com IA (Dice UI / Kibo UI / BoardUI). | `L3.1` `AppShell` + `SidebarNav` + `PageHeader` (responsivo mobile-first, 3 densidades)<br>`L3.2` `ActionBar` contextual flutuante + `CommandStack` (drill-down no `Ctrl+K`)<br>`L3.3` `FacetedFilter`, `Editable`, `MaskInput`, `SegmentedInput`<br>`L3.4` `AngleSlider` / `ScrubInput` (engenharia + produto) + `PromptComposer` (`field-sizing: content` para apps com IA)<br>`L3.5` Evolução de `EnvioArquivo` (dropzone avançada) e `Indicador` (KPI + sparkline + `NumeroAnimado`) | `concluída` |
| **Onda 4 — Camada Marketing & Nova Vitrine (`@craft/ui/marketing` + `apps/galeria`)** | Criar blocos de landing page e transformar `craft-ui-tan.vercel.app` numa vitrine universal de referência (Engenharia + SaaS + IA + Marketing). | `L4.1` Blocos `@craft/ui/marketing` (`HeroTecnico`, `FeatureBento`, `MetricStrip`, `ComparisonTable`, `PricingGrid`, `SpotlightCard`, `CtaSection`)<br>`L4.2` Reestruturação de `apps/galeria`: novas seções (SaaS & AppShell, Motion, IA, Marketing/Landing), seletor de **Densidade** e **Modo Motion** ao vivo no header, e `ShowcaseFrame` com código copiável<br>`L4.3` Validação visual real (desktop + mobile, claro + escuro, todas as disciplinas/produtos) | `concluída` |
| **Onda 5 — Governança AI-Native & Release** | Fechar o ciclo para consumo autônomo por todos os agentes e publicar a nova versão. | `L5.1` Gerador e validador automático de `packages/ui/registry.json` (exportado como `@craft/ui/registry.json`)<br>`L5.2` Atualização de `docs/CRITERIOS.md` (U18–U21), `README.md`, `DESIGN.md` e guia de consumo para novos apps<br>`L5.3` Gate final de release (bundle size check por entrypoint, typecheck, vitest 100%, vite build, deploy Vercel) | `concluída` |

---

## 2. Critérios de Pronto (Definition of Done) e Gates Obrigatórios

Nenhum lote ou onda é considerado concluído sem evidência real de todos os gates aplicáveis:

1. **Typecheck estrito (zero erros):**
   ```powershell
   npm run typecheck
   ```
2. **Suíte de testes unitários e de integração (100% GREEN, zero testes pulados sem justificativa):**
   ```powershell
   npm test
   ```
3. **Build de produção da vitrine (zero erro de bundle/CSS/TS):**
   ```powershell
   npm run build
   ```
4. **Verificação de isolamento de bundle (a partir da Onda 0):**
   - Confirmar que `./core`, `./app` e `./marketing` não importam (direta ou transitivamente) `three`, `@react-three/*`, `Canvas2DInfinito` ou `Gantt`.
   - Confirmar que `./core` não importa `motion/react` nem `@number-flow/react`.
5. **Regressão de retrocompatibilidade:**
   - Todos os exports existentes em `packages/ui/src/index.ts` e `packages/ui/src/viewport/index.ts` permanecem intactos e testados.
6. **Validação visual real (para lotes com UI / Onda 4):**
   - Renderização real da `apps/galeria` em tema claro e escuro, desktop e mobile, sem overflow horizontal, sem contraste quebrado e respeitando `prefers-reduced-motion`.

---

## 3. Protocolo de Delegação ao Command Code (`cmdc` + DeepSeek)

O ambiente já foi auditado e validado:
- **CLI:** `cmdc` v1.99.0 (`C:\Users\ghost\AppData\Roaming\npm\cmdc.ps1`)
- **Autenticação:** ativo como `leonardo-creator` (Plan: GOAT)
- **Modelos DeepSeek disponíveis no `cmdc --list-models`:**
  - Padrão para lotes de implementação: `deepseek/deepseek-v4.1-flash` (rápido, default no `cmdc`)
  - Alternativa para lotes complexos de refactor/arquitetura: `deepseek/deepseek-v4-pro`

### 3.1 Regras de Fatiamento e Isolamento
1. **1 lote = 1 objetivo claro e arquivos disjuntos:** nunca delegar dois lotes paralelos que editem o mesmo arquivo (`styles.css`, `package.json`, `index.ts` são editados em lotes sequenciais ou integrados pelo orquestrador).
2. **Worktree isolado:** cada lote roda em git worktree dedicado (`cmdc -w lote-XX` ou `git worktree add ../craft-ui-wt-lote-XX -b wt/lote-XX`), mantendo `main` sempre limpo.
3. **Prompt externo em arquivo (Windows PowerShell 5.1):** para evitar problemas de aspas/encoding inline no PowerShell, o briefing de cada lote é gravado em arquivo temporário fora do git (ex.: `<artifactDir>/scratch/lote-XX-brief.md`) e enviado ao `cmdc` em modo headless (`-p`).
4. **Limite de concorrência de build/teste:** na máquina local (Ryzen 5 2600X, 32 GB RAM), rodar no máximo **2 instâncias paralelas** de `cmdc` quando houver edição de código, e **apenas 1 execução de `vitest run` / `vite build` por vez** para evitar contenção de CPU/jsdom.

### 3.2 Comando Padrão de Invocação do `cmdc`

```powershell
# Exemplo de invocação controlada em worktree isolado
$brief = Get-Content -Raw -Encoding UTF8 "<caminho-do-brief-lote-XX.md>"
cmdc -p $brief `
  -m deepseek/deepseek-v4.1-flash `
  -w "lote-01" `
  --permission-mode accept-edits `
  --max-turns 40 `
  --skip-onboarding `
  --output-format text
```

> **Nota sobre permissões:** usar `--permission-mode accept-edits` (ou `--yolo` apenas quando o lote precisar rodar comandos de gate internamente no worktree isolado, nunca em `main`).

### 3.3 Template Obrigatório de Briefing por Lote
Todo briefing enviado ao DeepSeek via `cmdc` deve conter exatamente estas 7 seções:

1. **Objetivo do lote** (1 parágrafo curto, sem ambiguidade).
2. **Escopo de arquivos permitido** (lista exata de arquivos a criar/editar; qualquer arquivo fora da lista é proibido).
3. **Contrato de API, tipos e exports** (assinaturas TypeScript exatas e regra de retrocompatibilidade).
4. **Tokens e regras visuais** (`--cr-*`, proibido hex solto, acessibilidade WCAG 2.2 AA, `prefers-reduced-motion`).
5. **Testes exigidos** (lista dos cenários de teste que o lote deve adicionar no Vitest).
6. **Comandos de gate obrigatórios** (`npm run typecheck`, `npm test`, `npm run build` ou recorte do lote).
7. **Formato de entrega** (resumo dos arquivos alterados + saída real dos comandos de gate).

### 3.4 Revisão Crítica do Arquiteto (Antes de Merge)
Ao receber o retorno do `cmdc`, o Arquiteto/Orquestrador executa obrigatoriamente:
1. Inspecionar `git status` e `git diff` no worktree do lote.
2. Verificar:
   - Aderência estrita aos tokens `--cr-*` (zero cores hardcoded).
   - Zero quebra de retrocompatibilidade em `@craft/ui` raiz e `@craft/ui/viewport`.
   - Zero dependência indevida cruzando fronteira de entrypoint (ex.: `./core` puxando `./engineering` ou `motion`).
   - Qualidade de acessibilidade (teclado, ARIA, foco, `prefers-reduced-motion`).
   - Ausência de mocks, código morto ou arquivos fora do escopo.
3. Re-executar os gates localmente no branch/worktree (`npm run typecheck`, `npm test`, `npm run build`).
4. Só então fazer merge para `main`, remover o worktree temporário e atualizar a tabela de status deste documento.

---

## 4. Registro de Execução (Atualizado a Cada Onda)

| Onda / Lote | Modelo `cmdc` | Branch / Worktree | Gates (`typecheck` / `test` / `build`) | Commit / Data |
|---|---|---|---|---|
| Baseline auditado (`v2.3.0`) | — | `main` | `test`: 320/321 (1 timeout em `DockResultados.test.tsx`) | `6204757` |
| Onda 0 (Docs + deps) | Arquiteto (`agy`) | `main` | `@base-ui/react`, `motion`, `@number-flow/react` instalados | `3fb0869` |
| Onda 1 (Fundação Modular + OKLCH/Motion) | `deepseek/deepseek-v4.1-flash-fast` | `wt/onda1-fundacao` | `typecheck` ✅ / `test` 28/349 ✅ / `build` ✅ | `943bb80` |
| Onda 2 (Base UI + Overlays Nativos) | `deepseek/deepseek-v4.1-flash-fast` | `wt/onda2-primitivas` | `typecheck` ✅ / `test` 29/358 ✅ / `build` ✅ | `29b4231` |
| Onda 3B (App / SaaS & IA — 10 comps) | `deepseek/deepseek-v4.1-flash-fast` | `wt/onda3b-app` | `typecheck` ✅ / `test` 30/372 ✅ / `build` ✅ | `f80583b` |
| Onda 3A (Motion Funcional + Workbench) | `deepseek/deepseek-v4.1-flash-fast` | `wt/onda3a-motion` | `typecheck` ✅ / `test` 33/387 ✅ / `build` ✅ | `9d84fe9` |
| Onda 4 (Marketing + `DESIGN.md` + `registry.json`) | `deepseek/deepseek-v4.1-flash-fast` | `wt/onda4-marketing-ai` | `typecheck` ✅ / `test` 35/414 ✅ / `build` ✅ | `4f4e96f` |
| Onda 5 (`apps/galeria` + QA visual `1440px`/`390px` + `v2.4.0`) | `deepseek/deepseek-v4.1-flash-fast` | `wt/onda5-galeria` + `main` | `typecheck` ✅ / `test` 35/414 ✅ / `build` ✅ / Playwright 20/20 ✅ / `esbuild` 0 Three/CAD ✅ | `f765d7f` + release `v2.4.0` |

# 02 — Inspirações de Mercado e Arquitetura Técnica

> **Objetivo:** Mapear exatamente o que absorver, adaptar ou descartar das referências modernas de 2026 para o `@craft/ui`, evitando inflação de dependências e mantendo rigor técnico.

---

## 1. Matriz de Referências de Mercado

| Referência | Categoria | Decisão | O Que Absorver no `@craft/ui` | O Que Descartar / Restringir |
|---|---|---|---|---|
| **Base UI** (`@base-ui/react`) | Primitivas Headless | **Adotar (Core)** | Base headless acessível e unstyled para `Dialog`, `Popover`, `Tooltip`, `Menu`, `Select`, `Switch`, `Tabs`, `Accordion`, `Slider`, `NumberField`, `Checkbox`, `Radio`. Substitui gerenciamento manual de foco/portal/aria. | Não expor API crua do Base UI vazando para consumidores; encapsular com tokens `--cr-*` e props semânticas PT-BR/bilíngues do `@craft/ui`. |
| **coss ui** | Acabamento Visual sobre Base UI + TW4 | **Adaptar (Estilo/Ergonomia)** | Acabamento fino de bordas (`1px`), estados de foco, sombras sutis, composição limpa de slots e integração idiomática com Tailwind v4. | Não copiar componentes 1:1 nem adotar paleta genérica; manter paleta neutra fria + acentos por disciplina/produto. |
| **React Aria Components** | Acessibilidade / Teclado / i18n | **Referência de Contrato** | Regras de navegação por teclado (roving tabindex, typeahead, `Home`/`End`, roving em grids/trees), formatação `pt-BR` e semântica ARIA rigorosa. | Não instalar `@react-aria/*` junto com Base UI para evitar duplicação de runtime headless. |
| **Dice UI** | Componentes Avançados de Produto | **Adaptar (Implementação Própria sobre Base UI)** | Padrões de `CommandStack` (pilha navegável no `Ctrl+K`), `ActionBar` (barra contextual flutuante para seleção em lote), `AngleSlider` (útil em CAD/orientação), `QueryBuilder` / `FacetedFilter`, `Editable` (edição inline), `MaskInput`, `SegmentedInput` (OTP/códigos), `Tour`. | Não adicionar dependência externa de registro de terceiros; implementar enxuto no `@craft/ui/app` e `@craft/ui/engineering`. |
| **Kibo UI** | Compostos Complexos | **Adaptar (Padrões Seletivos)** | Padrões de `Dropzone` avançada (evoluindo o atual `EnvioArquivo`), `ColorPicker`, `DateRangePicker`, `Kanban` drag-and-drop (evoluindo `QuadroKanban`), `CodeBlock` com cópia e highlight leve. | Não importar pacote inteiro nem blocos que dupliquem `Gantt`/`TabelaDados` já maduros no `@craft/ui`. |
| **BoardUI / AlignUI / Reshaped** | Densidade & Dashboards SaaS | **Referência de Layout/Densidade** | Ritmo de espaçamento em 3 densidades (`compacta`, `confortavel`, `editorial`), tabelas limpas sem excesso de cards, headers de página, barras de métricas e listas com divisores. | Não adotar sistemas de tokens concorrentes; traduzir para `--cr-*`. |
| **Motion (`motion/react`) + Motion Primitives** | Design Engineering / Animação | **Adotar (Peer Opcional em `./motion`)** | `layoutId` para indicador deslizante de abas/segmentados, `AnimatePresence` para morphing dialogs/drawers/listas, presets de mola calibrados. | Proibido exigir `motion/react` em `./core`. Todo efeito em `./core` usa CSS puro primeiro; `./motion` adiciona camada rica opt-in. |
| **Animate UI** | Micro-interações Funcionais | **Adaptar (CSS + `./motion`)** | Indicador deslizante de aba estilo Linear (`Abas`, `Segmentado`), transição suave de `Alternar` (switch), abertura/fechamento de `Acordeao`, colapso de sidebar. | Evitar animações decorativas em controles de alta frequência (ex.: digitação em `TabelaDados` ou `InputEngenharia`). |
| **NumberFlow (`@number-flow/react`)** | Transição Numérica | **Adotar (Peer Opcional em `./motion`)** | Transição suave de dígitos com `tabular-nums` no `Indicador` (KPIs), resultados de cálculo em `DockResultados` e contadores dinâmicos. | Não usar em células sendo editadas em tempo real ou streams de >20 updates/seg (usar throttle ou texto estático). |
| **React Bits / Skiper UI / Smooth UI** | Vitrine & Landing | **Restringir a `./marketing` e `apps/galeria`** | Efeitos de vitrine (spotlight, text reveal, bento interativo, marquee, background grid sutil) para elevar `craft-ui-tan.vercel.app` e landing pages comerciais. | **Proibido** em `@craft/ui/core`, `@craft/ui/app` e `@craft/ui/engineering`. |
| **21st.dev** | Catálogo de Padrões | **Referência Pontual** | Consulta de micro-padrões isolados (ex.: empty states, pricing tables, prompt inputs de IA). | Nunca colar snippets sem higienizar para tokens `--cr-*`, acessibilidade e TS estrito. |
| **HTML Popover API + CSS Anchor Positioning** | Plataforma Web Nativa 2026 | **Adotar (Progressivo)** | Top-layer nativo (`popover="auto" | "manual"`) + `anchor-name`, `position-anchor`, `position-try-fallbacks` para menus da `Ribbon`, `MenuContexto`, `Tooltip` e `Popover`, eliminando guerras de `z-index` e clipping por `overflow: hidden`. | Manter fallback via Base UI Positioning / Floating para navegadores que ainda não suportam totalmente CSS Anchor Positioning. |
| **`@starting-style` + `allow-discrete`** | CSS Nativo de Entrada/Saída | **Adotar no `styles.css`** | Animações de entrada/saída de `dialog`, `[popover]`, menus e toasts em **zero JS**. | Sempre envolver com `@media (prefers-reduced-motion: reduce)` desligando transições. |
| **Curvas de Mola CSS `linear()`** | CSS Nativo de Motion | **Adotar no `styles.css`** | Tokens `--cr-ease-spring-snappy` e `--cr-ease-spring-gentle` usando `linear(...)` para micro-interações no `./core` sem precisar carregar JS de física. | Não usar molas elásticas com overshoot alto em botões/menus de workbench técnico. |
| **`OKLCH` + `contrast-color()`** | Cor Perceptualmente Uniforme | **Adotar (Progressivo no `styles.css`)** | Definir paleta e derivação de superfícies/acentos em `oklch(...)`, garantindo luminosidade perceptual coerente entre as 7 disciplinas e novos produtos. Usar `contrast-color()` atrás de `@supports (color: contrast-color(red))` com fallback explícito. | Nunca quebrar contraste em navegadores sem `contrast-color()`; sempre manter fallback hex/oklch validado em WCAG AA. |
| **`field-sizing: content`** | CSS Nativo de Inputs | **Adotar em Inputs/Textareas** | Textareas adaptativos (ex.: AI Prompt Composer, comentários, notas) e inputs compactos que crescem conforme o conteúdo sem `ResizeObserver`/JS. | Sempre combinar com `min-height`/`max-height` (ou `min-width`/`max-width`) para evitar explosão de layout. |
| **Fragments UI + `DESIGN.md` + `registry.json`** | Design System AI-Native | **Adotar (Núcleo de Governança)** | Raiz do repo com `DESIGN.md` (regras visuais, tokens, antipadrões) e `registry.json` (catálogo estruturado de todos os componentes, entrypoints, props, exemplos e critérios U01–U20) gerado/validado via script. | Não manter `registry.json` editado na mão sem verificação automatizada (risco de drift com o código real). |

---

## 2. Estratégia de Tokens (`packages/ui/src/styles.css`)

### 2.1 Evolução de Cores para `OKLCH` + Temas de Produto
Todos os nomes `--cr-*` da `v2.3.0` são preservados. A migração interna para `oklch()` permite gerar qualquer novo tema de produto (SaaS, app pessoal, app de IA) definindo apenas **matiz (H)** e **croma (C)** do acento:

```css
/* Exemplo conceitual — preserva 100% dos nomes --cr-* atuais */
:root {
  --cr-acento-h: 258; /* default azul técnico */
  --cr-acento-c: 0.19;
  --cr-acento: oklch(0.54 var(--cr-acento-c) var(--cr-acento-h));
  --cr-acento-suave: oklch(0.96 0.02 var(--cr-acento-h));
  --cr-acento-borda: oklch(0.86 0.06 var(--cr-acento-h));
  --cr-acento-texto: #ffffff;
}

@supports (color: contrast-color(red)) {
  :root {
    --cr-acento-texto: contrast-color(var(--cr-acento));
  }
}
```

- **Disciplinas legadas (`data-disciplina`):** `krono`, `atlas`, `hefesto`, `nereu`, `styx`, `metis`, `ares` continuam funcionando exatamente com suas identidades cromáticas, calibradas em `OKLCH` com contraste WCAG AA (>= 4.5:1 para texto normal, >= 3:1 para UI/texto grande).
- **Temas universais (`data-produto` / override CSS):** qualquer novo app pode usar um preset neutro (`neutro`, `esmeralda`, `indigo`, `ambar`, `grafite`) ou definir apenas `--cr-acento-h` e `--cr-acento-c` no seu `app.css`.

### 2.2 Tokens de Densidade (`data-densidade`)
- `data-densidade="compacta"` (default atual, retrocompatível com as 7 frentes): `--cr-font-size-base: 13px`, `--cr-control-h: 28px`, `--cr-radius: 4px`, `--cr-gap: 8px`.
- `data-densidade="confortavel"` (SaaS, dashboards, apps internos): `--cr-font-size-base: 14px`, `--cr-control-h: 36px`, `--cr-radius: 6px`, `--cr-gap: 12px`.
- `data-densidade="editorial"` (landing pages e vitrine): `--cr-font-size-base: 15px`, `--cr-control-h: 40px`, `--cr-radius: 8px`, `--cr-gap: 16px`.

### 2.3 Tokens de Motion (Disciplina Funcional vs. Vitrine)
```css
:root {
  /* Motion Funcional (Produto / Workbench) — rápido, preciso, 60fps */
  --cr-dur-instant: 90ms;
  --cr-dur-fast: 140ms;
  --cr-dur-base: 180ms;
  --cr-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --cr-ease-spring-snappy: linear(
    0, 0.009, 0.035 2.1%, 0.141, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%,
    1.017, 1.041 21.5%, 1.028 28.5%, 1.003 38.5%, 1
  );

  /* Motion de Vitrine / Landing (restrito a ./marketing e apps/galeria) */
  --cr-dur-showcase: 360ms;
  --cr-dur-reveal: 480ms;
  --cr-ease-spring-gentle: linear(
    0, 0.006, 0.025 2.8%, 0.101 6.1%, 0.539 18.9%, 0.721 25.3%,
    0.849 31.5%, 0.937 38.1%, 0.985 45.2%, 1.004 53.5%, 1
  );
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --cr-dur-instant: 0ms;
    --cr-dur-fast: 0ms;
    --cr-dur-base: 0ms;
    --cr-dur-showcase: 0ms;
    --cr-dur-reveal: 0ms;
  }
}

:root[data-motion="reduzido"] {
  --cr-dur-instant: 0ms;
  --cr-dur-fast: 0ms;
  --cr-dur-base: 0ms;
  --cr-dur-showcase: 0ms;
  --cr-dur-reveal: 0ms;
}
```

---

## 3. Camada Headless (Base UI + Plataforma Nativa)

### Por que Base UI como espinha dorsal do `@craft/ui/core`
Hoje os componentes interativos de `packages/ui/src` reimplementam manualmente:
- Focus trap e restauração de foco (`Dialogo.tsx` usa `querySelectorAll` + `setTimeout`).
- Navegação por setas e roving tabindex (`Abas`, `Segmentado`, `MenuContexto`).
- Portals, posicionamento e prevenção de colisão de borda de viewport (`PaletaComandos`, `Ribbon` submenus, `MenuContexto`).

Adotar `@base-ui/react` internamente em `@craft/ui/core` traz:
1. **Acessibilidade WCAG 2.2 AA testada em produção** (foco, inert background, ARIA, teclado, screen readers).
2. **Tree-shaking real** por componente (`@base-ui/react/dialog`, `@base-ui/react/popover`, `@base-ui/react/tabs`, etc.).
3. **Alinhamento com o padrão de mercado 2026** (mesma fundação de shadcn/ui e coss ui).
4. **Camada de compatibilidade transparente:** `Dialogo`, `Selecao`, `Alternar`, `Abas`, `Acordeao`, `MenuContexto`, `Tooltip` e `Popover` mantêm suas props atuais do `@craft/ui`, trocando apenas o motor interno para Base UI + tokens `--cr-*` + `@starting-style`.

### Popover API + CSS Anchor Positioning (Estratégia Progressiva)
- Para `Tooltip`, `Popover`, submenus da `Ribbon` e `MenuContexto`:
  - Usar top-layer (`popover`) + `anchor-name` / `position-anchor` / `position-try-fallbacks: flip-block, flip-inline` quando suportado (`@supports (anchor-name: --a)`), eliminando bugs de `z-index` e clipping dentro de painéis com `overflow: auto` (como `AreaTrabalho` e `TabelaDados`).
  - Manter o posicionamento JS do Base UI como fallback automático em engines sem Anchor Positioning completo.

---

## 4. Micro-interações & Componentes Avançados de Produto

### 4.1 Camada `@craft/ui/motion` (Opt-in)
- **`CraftMotionProvider`**: lê `prefers-reduced-motion` e `data-motion`, define `MotionConfig reducedMotion="user"` e expõe o modo (`funcional` vs `vitrine`).
- **`NumeroAnimado`** (wrapper sobre `@number-flow/react`): formatação `pt-BR`, `tabular-nums`, sufixo/prefixo de unidade, integrado opcionalmente ao `Indicador` (KPI) e `DockResultados`.
- **`AbasDeslizantes` / `SegmentadoDeslizante`**: indicador de aba ativa deslizante estilo Linear (usando `layoutId` em `./motion` ou CSS transition leve no `./core`).
- **`DialogoMorfico` / `ListaAnimada`**: transições suaves controladas para SaaS e vitrine.

### 4.2 Novos Componentes de Produto em `@craft/ui/app` (Lacunas do Ecossistema)
Inspirados em **Dice UI**, **Kibo UI** e **BoardUI/AlignUI**:
1. **`AppShell` + `SidebarNav`**: estrutura responsiva para SaaS/dashboards (sidebar colapsável com atalho, header compacto, mobile drawer, breadcrumbs).
2. **`ActionBar`** (Dice UI): barra flutuante contextual na base da tela quando 1+ itens estão selecionados em `TabelaDados` ou listas (ex.: "3 selecionados · Aprovar · Exportar · Excluir" + `Esc` limpa seleção).
3. **`CommandStack`** (Dice UI): evolução da `PaletaComandos` (`Ctrl+K`) com navegação em pilha (submenus/drill-down com `Backspace`, breadcrumbs e preview lateral).
4. **`FacetedFilter` / `QueryBuilder` leve** (Dice UI): filtros facetados combináveis com contagem e chips removíveis (evoluindo `BarraFiltros`).
5. **`Editable`** (Dice UI): edição inline de títulos/células com confirmação em `Enter`, cancelamento em `Esc` e restauração em erro (U17).
6. **`MaskInput` & `SegmentedInput`** (Dice UI): máscaras pt-BR (CPF, CNPJ, telefone, moeda/centavos, CEP) e inputs segmentados (OTP/códigos).
7. **`AngleSlider` & `ScrubInput`** (Dice UI + Design Engineering): arraste horizontal sobre o rótulo numérico para ajustar valores/ângulos em tempo real (com `Shift` = passo fino, `Alt` = passo grosso) — altamente útil tanto em engenharia quanto em ferramentas criativas/dashboards.
8. **`PromptComposer`** (Apps com IA): textarea com `field-sizing: content`, anexos, seletor de modelo/modo, `Ctrl+Enter` para enviar, botão de parar streaming e indicador de contexto.

### 4.3 Novos Blocos de Vitrine/Landing em `@craft/ui/marketing`
Exclusivos para `apps/galeria` e landing pages comerciais:
- `HeroTecnico`, `FeatureBento`, `MetricStrip`, `ComparisonTable`, `PricingGrid`, `SpotlightCard`, `CtaSection`, `ShowcaseFrame` (palco interativo com preview + código copiável + troca de tema/densidade ao vivo).

---

## 5. Camada AI-Native (`DESIGN.md` + `registry.json`)

Inspirado em **Fragments UI** e nos padrões de governança para agentes de código:

1. **`DESIGN.md` (raiz do repositório):**
   - Contrato canônico em linguagem direta para LLMs:
     - Qual entrypoint importar para cada tipo de app (`./core`, `./app`, `./motion`, `./marketing`, `./engineering`, `./viewport`).
     - Regras de tokens (`--cr-*`, proibido hex hardcoded em componentes).
     - Regras de densidade, estados obrigatórios (`loading`, `empty`, `error`, `success`), acessibilidade (WCAG 2.2 AA) e anti-card.
     - Regras de motion (funcional vs vitrine, `prefers-reduced-motion`).
     - Mapeamento "Quando usar X vs Y" (ex.: `TabelaDados` vs lista, `Dialogo` vs `Popover` vs `ActionBar`).
2. **`registry.json` (raiz de `packages/ui/registry.json`, exportado como `@craft/ui/registry.json`):**
   - Metadados estruturados por componente:
     - `name`, `entrypoint`, `category`, `status` (`stable` | `beta` | `legacy-compat`), `description`
     - `props` principais, `tokensUsed`, `criteria` (`U01`–`U20`), `dependencies`, `snippet` de uso mínimo.
   - **Geração/validação automatizada:** um script (`scripts/build-registry.ts` ou teste no Vitest) valida que todo componente listado no `registry.json` existe no entrypoint declarado e que nenhum export público novo fique sem documentação no registry.
3. **Benefício imediato:** qualquer agente (Agy, Claude Code, Codex, OpenCode, Vibe, Hermes, `cmdc`) lê `DESIGN.md` + `registry.json` em segundos antes de criar qualquer tela, eliminando duplicação de componentes e invenção de classes.

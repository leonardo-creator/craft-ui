# DESIGN.md — Contrato canônico do `@craft/ui` para agentes

> Documento canônico para agentes de código (`agy`, `cmdc`, Claude Code, Codex,
> OpenCode, Vibe, Hermes). Leia este arquivo e `packages/ui/registry.json` antes
> de criar qualquer tela. Em caso de dúvida, o código e o `registry.json` são a
> fonte da verdade.

## 1. Mapa de entrypoints

| Entrypoint | Import | Conteúdo |
|---|---|---|
| Core | `@craft/ui/core` | Primitivas acessíveis, campos, ícones, diálogo, listas, retorno e overlays Base UI. Sem motion/three. |
| Motion | `@craft/ui/motion` | `CraftMotionProvider`, `NumeroAnimado`, `IndicadorAbaDeslizante`, presets e `useMovimentoReduzido`. |
| App | `@craft/ui/app` | Componentes de produto/SaaS: `AppShell`, `StatCard`, `PromptComposer`, `Dropzone`, `Stepper`, etc. |
| Marketing | `@craft/ui/marketing` | Vitrine e landing: `HeroTecnico`, `TextEffect`, `BentoGrid`, `SpotlightCard`, `Marquee`, `MorphingCard`, `SecaoTransicao`, `GradePlanos`, `TabelaComparativa`. |
| Engineering | `@craft/ui/engineering` | Ferramentas técnicas: comandos, docks, tabela, gráficos, `InputEngenharia`, `Prancheta2D`. |
| Viewport | `@craft/ui/viewport` | Único entrypoint que puxa `three` + R3F (`Viewport3D`, cenas 3D, `GradeAdaptativa`). |
| Estilos | `@craft/ui/styles.css` | Tokens `--cr-*`, temas, densidades, motion e utilitários nativos. |
| Catálogo | `@craft/ui/registry.json` | Catálogo legível por máquina de componentes, props, tokens e snippets. |

## 2. Regra de ouro de tokens

- Use **somente** tokens `--cr-*` (ou classes semânticas do Tailwind mapeadas em
  `@theme inline`: `bg-painel`, `text-texto-2`, `border-linha`, `text-acento`...).
- **Proibido hex hardcoded** (`#fff`, `#2563eb`), `rgb()`/`hsl()` soltos ou cores
  nomeadas dentro de componentes. Cores vivem em `oklch(...)` no `styles.css`.
- Contraste mínimo **WCAG 2.2 AA**: 4.5:1 para texto e 3:1 para UI/texto grande.
  Cor nunca é a única pista de estado — sempre acompanhe com texto/ícone.
- Estados obrigatórios quando aplicável: carregando (`Esqueleto`/`Spinner`),
  vazio (`EstadoVazio`), erro (`Destaque`/`role="alert"`), sucesso (texto claro).
- Foco visível sempre preservado (`:focus-visible` com `--cr-acento`).

## 3. Densidades e temas

| Dimensão | Atributo | Valores |
|---|---|---|
| Tema claro/escuro | `data-tema` | `claro` \| `escuro` |
| Disciplina (7 frentes) | `data-disciplina` | `krono`, `atlas`, `hefesto`, `nereu`, `styx`, `metis`, `ares` |
| Produto | `data-produto` | `neutro`, `esmeralda`, `indigo`, `ambar`, `grafite` |
| Densidade | `data-densidade` | `compacta` \| `confortavel` \| `editorial` |
| Motion | `data-motion` | `normal` \| `reduzido` |

| Densidade | Espaço | Altura | Texto | Uso |
|---|---|---|---|---|
| `compacta` | 6px | 24px | 12px | Workbench CAD, tabelas densas, 7 frentes |
| `confortavel` | 8px | 28px | 13px | Dashboards e apps internos |
| `editorial` | 12px | 32px | 14px | Landing pages e vitrines |

## 4. Regras de Motion

| Camada | Duração | Tokens | Onde |
|---|---|---|---|
| Funcional (produto/engine) | **100–180ms** | `--cr-dur-micro` (100ms), `--cr-dur-base` (160ms) | Hover, foco, seleção, abas, controles |
| Showcase / vitrine | **280–420ms** | `--cr-dur-lenta` (280ms), `--cr-dur-vitrine` (420ms) | Landing, reveal, morphing, marquee |
| Amortecimentos | — | `--cr-ease-out`, `--cr-ease-spring-snappy`, `--cr-ease-spring-gentle` | Presets oficiais |

- `prefers-reduced-motion: reduce` e `data-motion="reduzido"` zeram durações. Todo
  componente de movimento deve usar `useMovimentoReduzido()` e/ou
  `motion-reduce:transition-none`/`motion-reduce:animate-none`, com fallback
  estático imediato (texto visível, marquee sem duplicar, sem glow).
- `@craft/ui/marketing` é isolado: **não** importa `three`, `@react-three/*`,
  `viewport`, `Canvas2DInfinito`, `Prancheta2D` ou `Gantt`.
- `@craft/ui/core` não importa `motion/react` nem `@number-flow/react`.
- Animação decorativa nunca vai para controles de alta frequência (digitação,
  tabela em edição) nem para `core`/`app`/`engineering` sem justificativa funcional.

## 5. Qual componente usar

| Necessidade | Use | Evite |
|---|---|---|
| Botão de ação | `Botao` ou `<button>` com tokens | `<div onClick>`, botão sem foco/aria |
| Campo de texto | `CampoTexto` / `AreaTexto` (Base UI, `field-sizing`) | `<input>` solto sem rótulo/erro |
| Valor numérico de engenharia | `InputEngenharia` (unidades, ↑/↓, scrub) | `type="number"` cru |
| Modal / confirmação | `Dialogo` (perigo não é padrão) | `fixed inset-0` artesanal, `confirm()` |
| Menu contextual | `MenuDropdown` / `ContextMenu` | menu absoluto com z-index manual |
| Popover / tooltip | `Popover`, `Tooltip` (Base UI + anchor) | posicionamento JS frágil |
| Feedback passageiro | `avisar` + `<Avisos />` | alerta silencioso, `alert()` |
| Estado vazio | `EstadoVazio` | "Nenhum item" sem ação |
| Tabela densa | `TabelaDados` | grid de `<div>` sem semântica |
| Tarefas / cronograma | `GradeTarefas` + `Gantt`/`Cronograma` | tabela e Gantt dessincronizados |
| Gráfico/diagrama | `GraficoXY`, `GraficoCombo`, `Sparkline` | canvas ad-hoc sem eixos |
| Landing / vitrine | `HeroTecnico`, `BentoGrid`, `SpotlightCard`, `Marquee` | efeitos em telas de trabalho |
| Reveal de seção | `SecaoTransicao` (`once: true`) | observar viewport a cada scroll |
| Preço / comparação | `GradePlanos`, `TabelaComparativa` | cards repetidos sem hierarquia |
| App SaaS | `AppShell`, `SidebarNav`, `StatCard`, `PromptComposer` | layout copiado entre produtos |

## 6. Antipadrões proibidos

- Copiar componente de um app para dentro de outro em vez de importar de `@craft/ui`.
- Hex/rgb/hsl hardcoded, `bg-white`/`text-black` fora de tokens, sombras empilhadas.
- Criar novo entrypoint ou importar `@craft/ui/viewport` em apps sem 3D.
- Usar efeitos de vitrine (`SpotlightCard`, `Marquee`, `TextEffect`) no workbench.
- Animar sem `prefers-reduced-motion` ou esconder conteúdo atrás de animação.
- Editar `packages/ui/registry.json` sem rodar `npm test` (há teste de drift contra os exports reais).
- Duplicar `Ribbon`, `Docks`, `Visao3D`, `InputEngenharia` ou `icones` localmente (regra U15).

## 7. Como consumir o catálogo

- `packages/ui/registry.json` lista todos os componentes públicos por entrypoint
  com `props`, `tokensUsed` e `snippet` mínimo.
- `@craft/ui/registry.json` está exposto no `package.json` do pacote.
- Antes de criar um componente, procure no registry; se existir, compose. Se for
  criar algo novo, adicione o export e atualize o registry (o teste falha em drift).
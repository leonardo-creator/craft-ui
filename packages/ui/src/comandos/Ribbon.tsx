/**
 * Ribbon guiado por dados — substitui as 6 cópias de `Ribbon.tsx` (252 a
 * 1815 linhas cada, um callback por botão). Aqui as guias são DADO
 * (ids de comandos) e o ribbon:
 *  - mostra guia CONTEXTUAL colorida quando há seleção (ex.: "Barra");
 *  - cada grupo tem botões GRANDES (`comandos`) e botões PEQUENOS em colunas
 *    de 3 linhas (`pequenos`), como a faixa dos programas de referência;
 *  - NUNCA rola: quando falta largura, primeiro os pequenos ficam só com
 *    ícone, depois os grupos do fim viram um botão-menu (da direita p/ a
 *    esquerda); a largura volta → tudo reabre;
 *  - pode ser minimizado (duplo clique na guia ou Ctrl+F1) e lembra disso;
 *  - lembra a última guia aberta (ou segue a guia controlada por `guia`).
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { NomeIcone } from "../base/icones";
import { Icone } from "../base/icones";
import { BotaoComando } from "./BotaoComando";
import { gravarArmazenado, lerArmazenado, useComandos } from "./registro";

/** Item do submenu de um botão do ribbon (L08). */
export interface ItemSubmenu {
  id: string;
  rotulo: string;
  icone?: NomeIcone;
  executar?: () => void;
}

/** Combo embutido no grupo (L08) — ex.: escala, estilo de exibição. */
export interface ComboRibbon {
  id: string;
  valor: string;
  opcoes: { valor: string; rotulo: string }[];
  aoTrocar: (valor: string) => void;
}

export interface GrupoRibbon {
  rotulo: string;
  /** Botões grandes (ícone em cima, rótulo embaixo). */
  comandos: string[];
  /** Botões pequenos, empilhados em colunas de 3 linhas depois dos grandes. */
  pequenos?: string[];
  /** Submenu por id de comando (L08): o botão ganha ▾ com itens extras. */
  submenu?: Record<string, ItemSubmenu[]>;
  /** Um combo por grupo (L08), renderizado após os botões. */
  combo?: ComboRibbon;
}
export interface GuiaRibbon {
  id: string;
  rotulo: string;
  grupos: GrupoRibbon[];
}

const LINHAS_PEQUENOS = 3;

export function registrarFechamentoSubmenu(
  alvo: Pick<Window, "addEventListener" | "removeEventListener">,
  contemAlvo: (target: EventTarget | null) => boolean,
  fecharSubmenu: () => void,
): () => void {
  const fechar = (e: MouseEvent) => {
    if (!contemAlvo(e.target)) fecharSubmenu();
  };
  const esc = (e: KeyboardEvent) => {
    if (e.key === "Escape") fecharSubmenu();
  };
  alvo.addEventListener("mousedown", fechar);
  alvo.addEventListener("keydown", esc);
  return () => {
    alvo.removeEventListener("mousedown", fechar);
    alvo.removeEventListener("keydown", esc);
  };
}

function colunas<T>(itens: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < itens.length; i += n) out.push(itens.slice(i, i + n));
  return out;
}

export function Ribbon({
  id,
  guias,
  guiasContextuais = {},
  contexto,
  aDireita,
  prefixoTestid,
  prefixoTestidGuia,
  guia: guiaControlada,
  aoTrocarGuia,
  colorido = true,
  guiasComoBotao = false,
}: {
  /** Chave de persistência. */
  id: string;
  guias: GuiaRibbon[];
  /** Guia extra por tipo de seleção: { barra: {...}, no: {...} }. */
  guiasContextuais?: Record<string, GuiaRibbon>;
  contexto?: string | null;
  /** Conteúdo no canto direito da linha de guias (busca, usuário...). */
  aDireita?: React.ReactNode;
  /** Prefixo legado de testid (L02): "rb" → data-testid="rb-<id>". */
  prefixoTestid?: string;
  /** Prefixo do testid das guias: "guia" → data-testid="guia-<id da guia>". */
  prefixoTestidGuia?: string;
  /** Guia aberta controlada pelo app (ex.: um comando da paleta abre a guia dele). */
  guia?: string;
  aoTrocarGuia?: (id: string) => void;
  /** Ícones na cor da família (padrão: sim). */
  colorido?: boolean;
  /** Contrato legado (L02): guias com papel `button` em vez de `tab`. */
  guiasComoBotao?: boolean;
}) {
  const chave = `craft-ui:ribbon:${id}`;
  const salvo = lerArmazenado<{ guia?: string; minimizado?: boolean }>(chave, {});
  const [guiaInterna, setGuiaInterna] = useState(salvo.guia ?? guias[0]?.id);
  const guiaAtual = guiaControlada ?? guiaInterna;
  const setGuia = (g: string) => {
    setGuiaInterna(g);
    aoTrocarGuia?.(g);
  };
  const [minimizado, setMinimizado] = useState(!!salvo.minimizado);
  // 0 = tudo aberto; 1 = pequenos só com ícone; 2.. = (n−1) grupos recolhidos do fim
  const [aperto, setAperto] = useState(0);
  const [menuGrupo, setMenuGrupo] = useState<number | null>(null);
  const [submenuAberto, setSubmenuAberto] = useState<string | null>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const faixa = useRef<HTMLDivElement>(null);
  const { abrirPaleta } = useComandos();

  useEffect(() => {
    if (!submenuAberto) return;
    return registrarFechamentoSubmenu(
      window,
      (target) => Boolean(submenuRef.current?.contains(target as Node)),
      () => setSubmenuAberto(null),
    );
  }, [submenuAberto]);

  const ctx = contexto ? guiasContextuais[contexto] : undefined;
  const todas = ctx ? [...guias, { ...ctx, id: `ctx:${ctx.id}` }] : guias;
  const guia = todas.find((g) => g.id === guiaAtual) ?? todas[0];

  // Ao selecionar algo com guia contextual, abre a guia contextual.
  useEffect(() => {
    if (ctx) setGuia(`ctx:${ctx.id}`);
    else if (guiaAtual?.startsWith("ctx:")) setGuia(guias[0]?.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contexto]);

  useEffect(() => {
    if (!guiaAtual?.startsWith("ctx:")) gravarArmazenado(chave, { guia: guiaAtual, minimizado });
  }, [chave, guiaAtual, minimizado]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "F1") {
        e.preventDefault();
        setMinimizado((m) => !m);
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  // Aperta enquanto a faixa transbordar (sem scroll, nunca).
  useLayoutEffect(() => setAperto(0), [guia?.id]);
  useLayoutEffect(() => {
    const el = faixa.current;
    if (!el || !guia) return;
    if (el.scrollWidth > el.clientWidth + 1 && aperto < guia.grupos.length + 1) setAperto((a) => a + 1);
  });
  useEffect(() => {
    const el = faixa.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let largura = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth > largura) setAperto(0);
      largura = el.clientWidth;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [minimizado]);

  if (!guia) return null;
  const soIconePequenos = aperto >= 1;
  const recolhidos = Math.max(0, aperto - 1);
  const nAbertos = guia.grupos.length - recolhidos;
  const ehCtx = guia.id.startsWith("ctx:");
  const tid = (sufixo: string) => `${prefixoTestid ? `${prefixoTestid}-` : ""}${sufixo}`;

  const botaoComMais = (cid: string, gr: GrupoRibbon, el: React.ReactNode) => (
    <div key={cid} className="relative flex items-center">
      {el}
      {gr.submenu?.[cid] && (
        <div className="relative" ref={submenuAberto === cid ? submenuRef : undefined}>
          <button
            type="button"
            aria-label={`mais opções de ${cid}`}
            data-testid={tid(`${cid}-mais`)}
            onClick={() => setSubmenuAberto(submenuAberto === cid ? null : cid)}
            className="h-5 w-4 text-[9px] text-texto-3 hover:text-texto"
          >
            ▾
          </button>
          {submenuAberto === cid && (
            <div
              onClick={() => setSubmenuAberto(null)}
              className="absolute left-0 top-full z-40 mt-1 flex min-w-[160px] flex-col border border-linha bg-painel p-1 shadow-flutuante"
            >
              {gr.submenu[cid].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-testid={tid(item.id)}
                  onClick={() => {
                    setSubmenuAberto(null);
                    item.executar?.();
                  }}
                  className="flex items-center gap-2 px-2 py-1 text-left text-[11px] hover:bg-acento-suave"
                >
                  {item.icone && <Icone nome={item.icone} tamanho={14} colorido={colorido} />}
                  {item.rotulo}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="border-b border-linha bg-painel" data-craft-ribbon="">
      <div role={guiasComoBotao ? undefined : "tablist"} className="flex items-end gap-0.5 border-b border-linha bg-painel-2 px-2 pt-1">
        {todas.map((g) => {
          const c = g.id.startsWith("ctx:");
          const ativa = g.id === guia.id;
          return (
            <button
              key={g.id}
              type="button"
              role={guiasComoBotao ? undefined : "tab"}
              aria-selected={ativa}
              data-testid={prefixoTestidGuia ? `${prefixoTestidGuia}-${g.id}` : undefined}
              onClick={() => {
                setGuia(g.id);
                if (minimizado) setMinimizado(false);
              }}
              onDoubleClick={() => setMinimizado((m) => !m)}
              className={`relative -mb-px border border-b-0 px-3 py-1 text-[11px] font-medium tracking-wide transition-all duration-[var(--cr-dur-base)] ease-[var(--cr-ease-spring-snappy)] motion-reduce:transition-none ${
                ativa ? "border-linha bg-painel text-texto" : "border-transparent text-texto-2 hover:text-texto"
              } ${c ? "text-contexto" : ""}`}
            >
              {c && <span className="absolute inset-x-0 top-0 h-0.5 bg-contexto" />}
              {g.rotulo}
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-2 pb-1">
          {aDireita}
          <button
            type="button"
            onClick={() => abrirPaleta(true)}
            className="flex h-6 items-center gap-2 border border-linha bg-painel px-2 text-[11px] text-texto-3 hover:border-acento-borda"
            title="Buscar qualquer comando"
          >
            <Icone nome="buscar" tamanho={13} /> Buscar comando <kbd>Ctrl</kbd>
            <kbd>K</kbd>
          </button>
          <button
            type="button"
            title={minimizado ? "Expandir ribbon (Ctrl+F1)" : "Minimizar ribbon (Ctrl+F1)"}
            onClick={() => setMinimizado((m) => !m)}
            className="flex h-6 w-6 items-center justify-center text-texto-3 hover:text-texto"
          >
            <Icone nome="setaBaixo" tamanho={14} className={minimizado ? "" : "rotate-180"} />
          </button>
        </div>
      </div>
      {!minimizado && (
        <div
          ref={faixa}
          data-craft-ribbon-faixa=""
          data-aperto={aperto}
          className={`flex h-[86px] items-stretch overflow-hidden px-1 ${ehCtx ? "bg-contexto-suave" : ""}`}
        >
          {guia.grupos.slice(0, nAbertos).map((gr) => (
            <div key={gr.rotulo} className="flex shrink-0 flex-col border-r border-linha px-1" data-grupo-ribbon={gr.rotulo}>
              <div className="flex flex-1 items-center gap-0.5">
                {gr.comandos.map((cid) =>
                  botaoComMais(cid, gr, <BotaoComando id={cid} grande colorido={colorido} contextual={ehCtx} prefixoTestid={prefixoTestid} />),
                )}
                {colunas(gr.pequenos ?? [], LINHAS_PEQUENOS).map((col, i) => (
                  <div key={i} className="flex flex-col justify-center">
                    {col.map((cid) =>
                      botaoComMais(
                        cid,
                        gr,
                        <BotaoComando
                          id={cid}
                          compacto
                          densidade={soIconePequenos ? "icone" : "rotulo"}
                          colorido={colorido}
                          contextual={ehCtx}
                          prefixoTestid={prefixoTestid}
                        />,
                      ),
                    )}
                  </div>
                ))}
                {gr.combo && (
                  <select
                    aria-label={gr.combo.id}
                    data-testid={tid(gr.combo.id)}
                    value={gr.combo.valor}
                    onChange={(e) => gr.combo!.aoTrocar(e.target.value)}
                    className="ml-1 h-8 border border-linha bg-painel px-1 text-[11px] text-texto"
                  >
                    {gr.combo.opcoes.map((o) => (
                      <option key={o.valor} value={o.valor}>{o.rotulo}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className="pb-0.5 text-center text-[10px] text-texto-3">{gr.rotulo}</div>
            </div>
          ))}
          {guia.grupos.slice(nAbertos).map((gr, i) => (
            <div key={gr.rotulo} className="relative flex shrink-0 flex-col border-r border-linha px-1">
              <button
                type="button"
                data-testid={tid(`grupo-${gr.rotulo}`)}
                onClick={() => setMenuGrupo(menuGrupo === i ? null : i)}
                className="flex flex-1 flex-col items-center justify-center gap-0.5 px-2 text-[11px] hover:bg-acento-suave"
              >
                <Icone nome="setaBaixo" tamanho={18} />
                {gr.rotulo}
              </button>
              {menuGrupo === i && (
                <div
                  onClick={() => setMenuGrupo(null)}
                  className="fixed z-40 mt-[78px] flex max-h-[70vh] flex-col overflow-y-auto border border-linha bg-painel p-1 shadow-flutuante"
                >
                  {[...gr.comandos, ...(gr.pequenos ?? [])].map((cid) => (
                    <BotaoComando key={cid} id={cid} compacto colorido={colorido} prefixoTestid={prefixoTestid} />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

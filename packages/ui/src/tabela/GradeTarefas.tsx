/**
 * GradeTarefas — a "tabela do projeto" (L04). UI PURA: cálculo de domínio
 * (dias úteis, roll-up de datas, conversões) é do HOST via callbacks — este
 * componente nunca calcula datas por conta própria.
 *
 * Cada defeito real da auditoria da 04 é resolvido POR CONSTRUÇÃO:
 *  - TB-06: a coluna de nº mostra o ID ESTÁVEL da tarefa (posição no plano);
 *    recolher/agrupar/filtrar não renumera; cabeçalhos de grupo não contam.
 *  - TB-01/02: alturaLinha/alturaCabecalho compartilhadas com o Gantt via
 *    Cronograma (rolagem vertical espelhada, nunca dois scrollers livres).
 *  - TB-03: colar do Excel mapeia pelas COLUNAS VISÍVEIS a partir da âncora;
 *    coluna somenteLeitura é pulada com aviso; nada é colado por ordem oculta.
 *  - TB-04: o editor abre com `valorEditor` (o MESMO valor exibido); a
 *    gravação entrega o valor BRUTO ao host (`onEditar`).
 *  - Delete emite `onExcluir` UMA vez com todos os ids selecionados (a
 *    confirmação é do host — nunca silencioso aqui).
 */
import { useEffect, useRef, useState } from "react";

export interface ColunaTarefa<T> {
  nome: string;
  rotulo: string;
  largura?: number;
  tipo?: "texto" | "numero" | "data" | "enum" | "somenteLeitura";
  opcoes?: { valor: string; rotulo: string }[];
  align?: "left" | "right";
  /** Texto exibido na célula. */
  formatar?: (linha: T) => string;
  /** Valor com que o EDITOR abre (TB-04: mesmo valor exibido, bruto). */
  valorEditor?: (linha: T) => string;
}

interface Props<T> {
  linhas: T[];
  colunas: ColunaTarefa<T>[];
  /** Altura de linha — a MESMA do Gantt (default 26). */
  alturaLinha?: number;
  /** Altura do cabeçalho — a MESMA do Gantt (default 60). */
  alturaCabecalho?: number;
  /** Rolagem standalone: avisa o host (quando fora de um Cronograma). */
  onRolagem?: (scrollTop: number) => void;
  /** Espelha rolagem externa sem disparar loop. */
  scrollTopExterno?: number;
  /** Ordenação exibida (a ordenação real é do host). */
  ordenacao?: { coluna: string; dir: "asc" | "desc" };
  onOrdenar?: (coluna: string, dir: "asc" | "desc") => void;
  onOcultarColuna?: (nome: string) => void;
  onFiltrar?: (coluna: string, valores: string[]) => void;
  onEditar?: (id: string, coluna: string, valorBruto: string) => void;
  onExcluir?: (ids: string[]) => void;
  onInserir?: (refId: string, posicao: "antes" | "depois") => void;
  onRecuar?: (id: string) => void;
  onAvancar?: (id: string) => void;
  /** Colar (TB-03): entrega células mapeadas pelas colunas visíveis. */
  onColar?: (ancora: { id: string; coluna: string }, valores: { linha: number; coluna: string; valor: string }[]) => void;
  onAviso?: (msg: string) => void;
}

const valorCelula = <T,>(c: ColunaTarefa<T>, l: T): string =>
  c.formatar ? c.formatar(l) : String((l as Record<string, unknown>)[c.nome] ?? "");

export function GradeTarefas<T extends { id: string; nivel?: number; resumo?: boolean }>({
  linhas,
  colunas,
  alturaLinha = 26,
  alturaCabecalho = 60,
  onRolagem,
  scrollTopExterno,
  ordenacao,
  onOrdenar,
  onOcultarColuna,
  onFiltrar,
  onEditar,
  onExcluir,
  onInserir,
  onRecuar,
  onAvancar,
  onColar,
  onAviso,
}: Props<T>) {
  const [recolhidos, setRecolhidos] = useState<ReadonlySet<string>>(() => new Set());
  const [selecao, setSelecao] = useState<ReadonlySet<string>>(() => new Set());
  const [ancoraSel, setAncora] = useState<string | null>(null);
  const [editando, setEditando] = useState<{ id: string; coluna: string } | null>(null);
  const [menuCol, setMenuCol] = useState<string | null>(null);
  const [menuCtx, setMenuCtx] = useState<{ id: string; coluna: string; x: number; y: number } | null>(null);
  const [filtroCol, setFiltroCol] = useState<{ coluna: string; busca: string } | null>(null);
  const ancoraCedula = useRef<{ id: string; coluna: string } | null>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const espelhando = useRef(false);

  // ---- visibilidade (resumos recolhidos escondem os filhos de nível maior) ----
  const visiveis: T[] = [];
  let escondeAte: number | null = null;
  for (const l of linhas) {
    const nv = l.nivel ?? 0;
    if (escondeAte != null && nv > escondeAte) continue;
    escondeAte = null;
    visiveis.push(l);
    if (l.resumo && recolhidos.has(l.id)) escondeAte = nv;
  }
  const indiceVisivel = new Map(visiveis.map((l, i) => [l.id, i]));

  // ---- rolagem: espelha a externa (sem loop) e avisa o host ----
  useEffect(() => {
    if (scrollTopExterno === undefined || !corpo.current || espelhando.current) return;
    corpo.current.scrollTop = scrollTopExterno;
  }, [scrollTopExterno]);

  function rolar(e: React.UIEvent<HTMLDivElement>) {
    if (espelhando.current) return;
    onRolagem?.(e.currentTarget.scrollTop);
  }

  // ---- TB-03: colar pelas colunas visíveis a partir da âncora ----
  function colar(e: React.ClipboardEvent) {
    if (!onColar || !ancoraCedula.current) return;
    e.preventDefault();
    const editaveis = colunas.filter((c) => c.tipo !== "somenteLeitura");
    const idx = colunas.findIndex((c) => c.nome === ancoraCedula.current!.coluna);
    if (idx < 0) return;
    const bruto = e.clipboardData.getData("text/plain");
    const linhasColadas = bruto.replace(/\r/g, "").split("\n").filter((l) => l !== "");
    const valores: { linha: number; coluna: string; valor: string }[] = [];
    let visIdx = colunas.slice(0, idx + 1).filter((c) => c.tipo !== "somenteLeitura").length - 1;
    const posAncora = visiveis.findIndex((l) => l.id === ancoraCedula.current!.id);
    for (const linha of linhasColadas) {
      const celulas = linha.split("\t");
      for (let k = 0; k < celulas.length; k++) {
        while (visIdx + k < editaveis.length && editaveis[visIdx + k]?.tipo === "somenteLeitura") visIdx++;
        const col = editaveis[visIdx + k];
        if (!col) break;
        valores.push({ linha: posAncora + linhasColadas.indexOf(linha), coluna: col.nome, valor: celulas[k] });
      }
    }
    if (colunas.some((c) => c.tipo === "somenteLeitura") && onAviso) {
      onAviso("Colunas somente leitura foram puladas na colagem.");
    }
    onColar(ancoraCedula.current, valores);
  }

  function copiar(e: React.ClipboardEvent) {
    if (selecao.size === 0) return;
    e.preventDefault();
    const alvo = linhas.filter((l) => selecao.has(l.id));
    const tsv = alvo
      .map((l) => colunas.map((c) => valorCelula(c, l)).join("\t"))
      .join("\n");
    e.clipboardData.setData("text/plain", tsv);
  }

  // ---- Delete: UMA chamada com todos os selecionados ----
  function tecla(e: React.KeyboardEvent) {
    if (e.key !== "Delete" || !onExcluir || selecao.size === 0) return;
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    e.preventDefault();
    onExcluir([...selecao]);
  }

  function clicarLinha(l: T, e: React.MouseEvent) {
    if (e.shiftKey && ancoraSel) {
      const a = indiceVisivel.get(ancoraSel) ?? 0;
      const b = indiceVisivel.get(l.id) ?? 0;
      const faixa = visiveis.slice(Math.min(a, b), Math.max(a, b) + 1).map((x) => x.id);
      setSelecao(new Set(faixa));
    } else if (e.ctrlKey || e.metaKey) {
      setSelecao((s) => {
        const n = new Set(s);
        if (n.has(l.id)) n.delete(l.id);
        else n.add(l.id);
        return n;
      });
    } else {
      setSelecao(new Set([l.id]));
    }
    setAncora(l.id);
  }

  const colunasVisiveis = colunas;
  const larguraTotal = 44 + colunasVisiveis.reduce((s, c) => s + (c.largura ?? 110), 0);

  return (
    <div className="flex h-full flex-col border border-linha bg-painel text-[12px]" onPaste={colar} onCopy={copiar} onKeyDown={tecla}>
      {/* cabeçalho — MESMA altura do Gantt (TB-01) */}
      <div className="overflow-hidden border-b border-linha bg-painel-2" style={{ height: alturaCabecalho }}>
        <table className="border-collapse" style={{ width: larguraTotal }}>
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-11 border-r border-b border-linha bg-painel-2 px-1 text-[10px] font-semibold text-texto-3" style={{ height: alturaCabecalho / 2 }}>
                nº
              </th>
              {colunasVisiveis.map((c) => (
                <th
                  key={c.nome}
                  className="relative border-r border-b border-linha px-1 text-left align-top text-[10px] font-semibold text-texto-2"
                  style={{ width: c.largura, height: alturaCabecalho / 2 }}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      className="flex-1 truncate text-left hover:text-texto"
                      onClick={() => onOrdenar?.(c.nome, ordenacao?.dir === "asc" ? "desc" : "asc")}
                      title={`Ordenar por ${c.rotulo}`}
                    >
                      {c.rotulo}
                      {ordenacao?.coluna === c.nome ? (ordenacao.dir === "asc" ? " ▲" : " ▼") : ""}
                    </button>
                    <button
                      type="button"
                      aria-label={`opções de ${c.rotulo}`}
                      data-testid={`gt-col-${c.nome}-menu`}
                      className="px-0.5 text-texto-3 hover:text-texto"
                      onClick={() => setMenuCol(menuCol === c.nome ? null : c.nome)}
                    >
                      ▾
                    </button>
                  </div>
                  {menuCol === c.nome && (
                    <div className="absolute left-0 top-full z-30 mt-0.5 min-w-[180px] border border-linha bg-painel p-1 shadow-flutuante">
                      <button type="button" className="block w-full px-2 py-1 text-left text-[11px] hover:bg-acento-suave" onClick={() => { onOrdenar?.(c.nome, "asc"); setMenuCol(null); }}>
                        Ordenar A→Z
                      </button>
                      <button type="button" className="block w-full px-2 py-1 text-left text-[11px] hover:bg-acento-suave" onClick={() => { onOrdenar?.(c.nome, "desc"); setMenuCol(null); }}>
                        Ordenar Z→A
                      </button>
                      {onOcultarColuna && (
                        <button type="button" className="block w-full px-2 py-1 text-left text-[11px] hover:bg-acento-suave" onClick={() => { onOcultarColuna(c.nome); setMenuCol(null); }}>
                          Ocultar coluna
                        </button>
                      )}
                      {onFiltrar && (
                        <div className="mt-1 border-t border-linha pt-1">
                          <input
                            aria-label={`filtro de ${c.rotulo}`}
                            className="mb-1 w-full border border-linha bg-painel px-1 text-[11px]"
                            placeholder="Filtrar valores…"
                            value={filtroCol?.coluna === c.nome ? filtroCol.busca : ""}
                            onChange={(e) => setFiltroCol({ coluna: c.nome, busca: e.target.value })}
                          />
                          {[...new Set(linhas.map((l) => valorCelula(c, l)))]
                            .filter((v) => !filtroCol || filtroCol.coluna !== c.nome || v.toLowerCase().includes(filtroCol.busca.toLowerCase()))
                            .slice(0, 12)
                            .map((v) => (
                              <button
                                key={v}
                                type="button"
                                className="block w-full truncate px-2 py-0.5 text-left text-[11px] hover:bg-acento-suave"
                                onClick={() => { onFiltrar(c.nome, [v]); setMenuCol(null); }}
                              >
                                {v}
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
        </table>
      </div>

      {/* corpo — rolagem própria standalone; espelhada pelo Cronograma via data-craft-rolagem */}
      <div ref={corpo} data-craft-rolagem="grade" className="flex-1 overflow-auto" onScroll={rolar}>
        <table className="border-collapse" style={{ width: larguraTotal }} role="grid">
          <tbody>
            {visiveis.map((l) => {
              const selecionada = selecao.has(l.id);
              return (
                <tr
                  key={l.id}
                  role="row"
                  aria-selected={selecionada}
                  className={`${selecionada ? "bg-acento-suave" : "hover:bg-painel-2"} border-b border-linha`}
                  style={{ height: alturaLinha }}
                  onClick={(e) => clicarLinha(l, e)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setMenuCtx({ id: l.id, coluna: colunasVisiveis[0]?.nome ?? "", x: e.clientX, y: e.clientY });
                  }}
                >
                  {/* TB-06: ID estável — recolher/agrupar NÃO renumera */}
                  <td className="sticky left-0 z-[5] w-11 border-r border-linha bg-painel px-1 text-right font-mono text-[10px] text-texto-3">
                    {l.resumo ? (
                      <button
                        type="button"
                        aria-label={recolhidos.has(l.id) ? "expandir" : "recolher"}
                        aria-expanded={!recolhidos.has(l.id)}
                        className="w-full text-left text-acento"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRecolhidos((r) => {
                            const n = new Set(r);
                            if (n.has(l.id)) n.delete(l.id);
                            else n.add(l.id);
                            return n;
                          });
                        }}
                      >
                        {recolhidos.has(l.id) ? "▶" : "▾"} {l.id}
                      </button>
                    ) : (
                      l.id
                    )}
                  </td>
                  {colunasVisiveis.map((c) => {
                    const editavel = c.tipo !== "somenteLeitura" && onEditar;
                    const aberto = editando?.id === l.id && editando.coluna === c.nome;
                    const recuo = (l.nivel ?? 0) * 14;
                    return (
                      <td
                        key={c.nome}
                        role="gridcell"
                        tabIndex={0}
                        className={`border-r border-linha px-1 ${c.align === "right" ? "text-right" : "text-left"} ${l.resumo ? "font-semibold" : ""}`}
                        style={{ width: c.largura, paddingLeft: c.nome === colunasVisiveis[0]?.nome ? recuo + 4 : undefined }}
                        onFocus={() => (ancoraCedula.current = { id: l.id, coluna: c.nome })}
                        onDoubleClick={() => {
                          if (editavel) setEditando({ id: l.id, coluna: c.nome });
                        }}
                      >
                        {aberto ? (
                          c.tipo === "enum" ? (
                            <select
                              autoFocus
                              className="w-full border border-acento-borda bg-painel px-0.5 text-[12px]"
                              defaultValue={c.valorEditor?.(l) ?? valorCelula(c, l)}
                              onChange={(e) => {
                                onEditar!(l.id, c.nome, e.target.value);
                                setEditando(null);
                              }}
                              onBlur={() => setEditando(null)}
                            >
                              {(c.opcoes ?? []).map((o) => (
                                <option key={o.valor} value={o.valor}>{o.rotulo}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              autoFocus
                              type={c.tipo === "numero" ? "number" : c.tipo === "data" ? "date" : "text"}
                              className="w-full border border-acento-borda bg-painel px-0.5 text-[12px]"
                              defaultValue={c.valorEditor?.(l) ?? valorCelula(c, l)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  onEditar!(l.id, c.nome, (e.target as HTMLInputElement).value);
                                  setEditando(null);
                                } else if (e.key === "Escape") setEditando(null);
                              }}
                              onBlur={() => setEditando(null)}
                            />
                          )
                        ) : (
                          valorCelula(c, l)
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* menu de contexto da célula — itens só com o callback presente */}
      {menuCtx && (
        <div
          className="fixed z-50 min-w-[170px] border border-linha bg-painel p-1 shadow-flutuante"
          style={{ left: menuCtx.x, top: menuCtx.y }}
          onMouseLeave={() => setMenuCtx(null)}
        >
          {onInserir && (
            <>
              <button type="button" className="block w-full px-2 py-1 text-left text-[11px] hover:bg-acento-suave" onClick={() => { onInserir(menuCtx.id, "antes"); setMenuCtx(null); }}>
                Inserir tarefa acima
              </button>
              <button type="button" className="block w-full px-2 py-1 text-left text-[11px] hover:bg-acento-suave" onClick={() => { onInserir(menuCtx.id, "depois"); setMenuCtx(null); }}>
                Inserir tarefa abaixo
              </button>
            </>
          )}
          {onRecuar && (
            <button type="button" className="block w-full px-2 py-1 text-left text-[11px] hover:bg-acento-suave" onClick={() => { onRecuar(menuCtx.id); setMenuCtx(null); }}>
              Recuar tarefa
            </button>
          )}
          {onAvancar && (
            <button type="button" className="block w-full px-2 py-1 text-left text-[11px] hover:bg-acento-suave" onClick={() => { onAvancar(menuCtx.id); setMenuCtx(null); }}>
              Avançar tarefa
            </button>
          )}
          {onExcluir && (
            <button type="button" className="block w-full px-2 py-1 text-left text-[11px] text-erro hover:bg-erro-suave" onClick={() => { onExcluir([menuCtx.id]); setMenuCtx(null); }}>
              Excluir tarefa
            </button>
          )}
        </div>
      )}
    </div>
  );
}


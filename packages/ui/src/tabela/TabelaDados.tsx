/**
 * Tabela de dados — base para resultados, quantitativos, FlexTables,
 * planilha do Gantt, trechos de rede. Regras:
 *  - cabeçalho fixo e 1ª coluna fixa ao rolar;
 *  - números em mono, alinhados à direita, com unidade NO CABEÇALHO (não em cada célula);
 *  - ordenar clicando no cabeçalho; filtro por texto;
 *  - edição na célula com InputEngenharia (Enter desce, Tab anda, Esc cancela)
 *    ou edição tipada por coluna (`edicao`: texto/numero/data/enum — Esc cancela,
 *    Enter/blur grava, data ISO valida e recusa com mensagem inline);
 *  - agrupamento por coluna (`agruparPor`) com cabeçalho de grupo (valor + contagem)
 *    colapsável no clique e ordem estável dentro do grupo;
 *  - seleção por linha inteira (`aoSelecionar`) além da seleção por id histórica;
 *  - linha destacada (crítica/erro) por regra, não por cor solta;
 *  - total opcional no rodapé;
 *  - acima de 500 linhas renderiza por janela com altura fixa (`alturaLinha`),
 *    virtualização própria via scrollTop/índices, sem dependência externa;
 *  - exportação CSV (`aoExportarCSV`) monta o CSV com a MESMA formatação/unidade
 *    exibida na tela (unidade no cabeçalho, `formatar`/`fmt` da célula) — a tela
 *    é a fonte da verdade, o CSV nunca inventa unidade própria.
 */
import { useMemo, useRef, useState, type ReactNode } from "react";
import { formatarEngenharia } from "../base/parseEngenharia";
import { InputEngenharia } from "../base/InputEngenharia";
import { Icone } from "../base/icones";

/** Edição tipada na célula — além do `editavel` numérico histórico. */
export interface EdicaoColuna<T> {
  tipo: "texto" | "numero" | "data" | "enum";
  /** Opções do seletor quando `tipo: "enum"`. */
  opcoes?: { valor: string; rotulo: string }[];
  /** Gravação dedicada da coluna; sem ela usa `aoEditarLinha` da tabela. */
  aoGravar?: (linha: T, valor: string) => void;
}

export interface ColunaTabela<T> {
  id: keyof T & string;
  titulo: string;
  unidade?: string;
  tipo?: "numero" | "texto";
  casas?: number;
  largura?: number;
  /** Edição numérica histórica (InputEngenharia). */
  editavel?: boolean;
  /** Edição tipada (texto/numero/data/enum). Tem precedência sobre `editavel`. */
  edicao?: EdicaoColuna<T>;
  /** Texto da célula (exibição e CSV) — sobrepõe a formatação padrão `fmt`. */
  formatar?: (linha: T) => string;
  /** Soma no rodapé. */
  total?: boolean;
  render?: (linha: T) => ReactNode;
}

/** Item da lista plana renderizada: linha de dados ou cabeçalho de grupo. */
type ItemLista<T> = { tipo: "grupo"; chave: string; linhas: T[] } | { tipo: "linha"; linha: T; indice: number };

/** Data ISO yyyy-mm-dd com calendário real — "2025-02-30" é recusada. */
function dataISOValida(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = s.split("-").map(Number);
  const data = new Date(Date.UTC(a, m - 1, d));
  return data.getUTCFullYear() === a && data.getUTCMonth() === m - 1 && data.getUTCDate() === d;
}

/** Escapa campo de CSV (aspas, separador ";" e quebras de linha). */
function escaparCSV(campo: string): string {
  return /[";\r\n]/.test(campo) ? `"${campo.replace(/"/g, '""')}"` : campo;
}

/**
 * Editor inline da edição tipada: Enter/blur grava (via onGravar), Esc cancela.
 * Data inválida mantém o editor aberto com mensagem inline (role="alert");
 * blur com erro descarta a edição.
 */
function EditorCelula({
  tipo,
  opcoes,
  valorInicial,
  alinharDireita,
  onGravar,
  onCancelar,
}: {
  tipo: "texto" | "numero" | "data" | "enum";
  opcoes?: { valor: string; rotulo: string }[];
  valorInicial: string;
  alinharDireita?: boolean;
  onGravar: (valor: string) => void;
  onCancelar: () => void;
}) {
  const [texto, setTexto] = useState(valorInicial);
  const [erro, setErro] = useState<string | null>(null);

  function cometer(): boolean {
    const valor = texto.trim();
    if (tipo === "data" && !dataISOValida(valor)) {
      setErro("Data inválida — use o formato aaaa-mm-dd (ex.: 2025-03-15).");
      return false;
    }
    onGravar(valor);
    return true;
  }

  if (tipo === "enum") {
    return (
      <select
        autoFocus
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          onGravar(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onCancelar();
          }
        }}
        onBlur={onCancelar}
        className="h-6 w-full border border-linha-forte bg-painel px-1 text-[12px] text-texto outline-none focus:border-acento"
      >
        {(opcoes ?? []).map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    );
  }

  return (
    <span className="block">
      <input
        autoFocus
        value={texto}
        placeholder={tipo === "data" ? "aaaa-mm-dd" : undefined}
        inputMode={tipo === "numero" ? "decimal" : undefined}
        onChange={(e) => {
          setTexto(e.target.value);
          setErro(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            cometer();
          } else if (e.key === "Escape") {
            e.preventDefault();
            onCancelar();
          }
        }}
        onBlur={() => {
          if (!cometer()) onCancelar();
        }}
        className={`h-6 w-full border px-1.5 font-mono text-[12px] text-texto outline-none ${alinharDireita ? "text-right" : ""} ${
          erro ? "border-erro bg-erro-suave" : "border-linha-forte bg-painel focus:border-acento"
        }`}
      />
      {erro && (
        <span role="alert" className="block whitespace-nowrap text-[11px] leading-tight text-erro">
          {erro}
        </span>
      )}
    </span>
  );
}

export function TabelaDados<T extends { id: string | number }>({
  colunas,
  linhas,
  onEditar,
  destaque,
  selecionada,
  onSelecionar,
  altura = 320,
  agruparPor,
  aoSelecionar,
  aoEditarLinha,
  aoExportarCSV,
  alturaLinha = 32,
  reordenavel = false,
  onReordenarColunas,
  "data-testid": dataTestId,
}: {
  colunas: ColunaTabela<T>[];
  linhas: T[];
  onEditar?: (id: T["id"], coluna: keyof T & string, valor: number) => void;
  /** Retorna "erro" | "alerta" | "critico" para destacar a linha. */
  destaque?: (l: T) => "erro" | "alerta" | "critico" | null;
  selecionada?: T["id"] | null;
  onSelecionar?: (id: T["id"]) => void;
  altura?: number;
  /** Coluna para agrupar: id, título ou índice numérico (como string). */
  agruparPor?: string;
  /** Clique simples na linha seleciona (classe visual) e entrega a linha inteira. */
  aoSelecionar?: (linha: T) => void;
  /** Gravação da edição tipada quando a coluna não tem `edicao.aoGravar`. */
  aoEditarLinha?: (linha: T, coluna: keyof T & string, valor: string) => void;
  /** Recebe o CSV montado com a formatação/unidade exibidas na tela. */
  aoExportarCSV?: (csv: string) => void;
  /** Altura fixa da linha para a janela de renderização (acima de 500 linhas). */
  alturaLinha?: number;
  /** Habilita drag-and-drop para reordenar colunas pelo cabeçalho. */
  reordenavel?: boolean;
  /** Notifica nova ordem de IDs de colunas após drag-and-drop. */
  onReordenarColunas?: (ids: string[]) => void;
  "data-testid"?: string;
}) {
  const [ordem, setOrdem] = useState<{ col: string; asc: boolean } | null>(null);
  const [colArrastando, setColArrastando] = useState<string | null>(null);
  const [colSobre, setColSobre] = useState<string | null>(null);
  const [ordemColunas, setOrdemColunas] = useState<string[] | null>(null);
  const colunasVisiveis = useMemo(() => {
    if (!ordemColunas || !reordenavel) return colunas;
    const mapa = new Map<string, ColunaTabela<T>>(colunas.map((c) => [String(c.id), c]));
    const ordenadas = ordemColunas.map((id) => mapa.get(id)).filter((c): c is ColunaTabela<T> => Boolean(c));
    for (const c of colunas) {
      if (!ordemColunas.includes(String(c.id))) ordenadas.push(c);
    }
    return ordenadas;
  }, [colunas, ordemColunas, reordenavel]);
  const [filtro, setFiltro] = useState("");
  const [editando, setEditando] = useState<{ l: number; c: number } | null>(null);
  const [edicaoAtiva, setEdicaoAtiva] = useState<{ linha: T["id"]; coluna: string } | null>(null);
  const [colapsados, setColapsados] = useState<ReadonlySet<string>>(() => new Set());
  const [selecaoInterna, setSelecaoInterna] = useState<T["id"] | null>(null);
  const [rolagemTopo, setRolagemTopo] = useState(0);
  const corpo = useRef<HTMLTableSectionElement>(null);

  const dados = useMemo(() => {
    let d = linhas;
    if (filtro) {
      const f = filtro.toLowerCase();
      d = d.filter((l) => colunas.some((c) => String(l[c.id] ?? "").toLowerCase().includes(f)));
    }
    if (ordem) {
      d = [...d].sort((a, b) => {
        const x = a[ordem.col as keyof T] as unknown;
        const y = b[ordem.col as keyof T] as unknown;
        const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "pt-BR", { numeric: true });
        return ordem.asc ? r : -r;
      });
    }
    return d;
  }, [linhas, filtro, ordem, colunas]);

  const colAgrupar = useMemo(() => {
    if (!agruparPor) return null;
    return (
      colunas.find((c) => c.id === agruparPor) ??
      colunas.find((c) => c.titulo === agruparPor) ??
      (/^\d+$/.test(agruparPor) ? colunas[Number(agruparPor)] : undefined) ??
      null
    );
  }, [agruparPor, colunas]);

  // Lista plana de renderização: cabeçalhos de grupo intercalados com as linhas
  // (grupos colapsados ficam só com o cabeçalho). A ordem dos grupos segue a 1ª
  // aparição nos dados já filtrados/ordenados — estável dentro do grupo.
  const itens = useMemo<ItemLista<T>[]>(() => {
    if (!colAgrupar) return dados.map((linha, indice) => ({ tipo: "linha", linha, indice }));
    const porGrupo = new Map<string, { linha: T; indice: number }[]>();
    dados.forEach((linha, indice) => {
      const chave = String(linha[colAgrupar.id] ?? "");
      const g = porGrupo.get(chave);
      if (g) g.push({ linha, indice });
      else porGrupo.set(chave, [{ linha, indice }]);
    });
    const lista: ItemLista<T>[] = [];
    for (const [chave, doGrupo] of porGrupo) {
      lista.push({ tipo: "grupo", chave, linhas: doGrupo.map((x) => x.linha) });
      if (!colapsados.has(chave)) for (const { linha, indice } of doGrupo) lista.push({ tipo: "linha", linha, indice });
    }
    return lista;
  }, [dados, colAgrupar, colapsados]);

  // Virtualização própria: acima de 500 linhas renderiza só a janela visível
  // (índices via scrollTop, overscan 8). Bordas de 1px da border-collapse causam
  // deriva mínima por linha — absorvida pelo overscan.
  const virtualizar = linhas.length > 500;
  const OVERSCAN = 8;
  const inicioJanela = virtualizar ? Math.max(0, Math.floor(rolagemTopo / alturaLinha) - OVERSCAN) : 0;
  const fimJanela = virtualizar ? Math.min(itens.length, inicioJanela + Math.ceil(altura / alturaLinha) + 2 * OVERSCAN) : itens.length;
  const itensVisiveis = virtualizar ? itens.slice(inicioJanela, fimJanela) : itens;

  const fmt = (c: ColunaTabela<T>, v: unknown) =>
    typeof v === "number" ? (c.casas !== undefined ? v.toLocaleString("pt-BR", { minimumFractionDigits: c.casas, maximumFractionDigits: c.casas }) : formatarEngenharia(v)) : String(v ?? "");

  // CSV espelha a tela: unidade no cabeçalho "[unidade]", célula com a mesma
  // formatação exibida (`formatar` da coluna ou `fmt` padrão) — nunca inventa
  // unidade/formato próprio.
  function montarCSV(): string {
    const cabecalho = colunas.map((c) => escaparCSV(c.unidade ? `${c.titulo} [${c.unidade}]` : c.titulo));
    const corpos = dados.map((l) => colunas.map((c) => escaparCSV(c.formatar ? c.formatar(l) : fmt(c, l[c.id]))).join(";"));
    return [cabecalho.join(";"), ...corpos].join("\r\n");
  }

  const cores = { erro: "bg-erro-suave text-erro", alerta: "bg-[color-mix(in_srgb,var(--cr-alerta)_12%,transparent)]", critico: "shadow-[inset_3px_0_0_var(--cr-erro)] bg-erro-suave" };
  const temTotal = colunas.some((c) => c.total);
  const temEdicaoTipada = colunas.some((c) => c.edicao);
  // Seleção visual: prop controlada `selecionada` vence; sem ela, o clique com
  // `aoSelecionar` mantém a seleção interna.
  const selecaoEfetiva = selecionada !== undefined ? selecionada : selecaoInterna;

  function navegar(l: number, c: number, dir: "baixo" | "direita" | "esquerda") {
    const editaveis = colunas.map((x, i) => (x.editavel ? i : -1)).filter((i) => i >= 0);
    if (dir === "baixo") setEditando(l + 1 < dados.length ? { l: l + 1, c } : null);
    else {
      const k = editaveis.indexOf(c) + (dir === "direita" ? 1 : -1);
      setEditando(k >= 0 && k < editaveis.length ? { l, c: editaveis[k] } : null);
    }
  }

  function alternarGrupo(chave: string) {
    setColapsados((atual) => {
      const novo = new Set(atual);
      if (novo.has(chave)) novo.delete(chave);
      else novo.add(chave);
      return novo;
    });
  }

  return (
    <div data-testid={dataTestId} className="flex flex-col border border-linha bg-painel">
      <div className="flex items-center gap-2 border-b border-linha px-2 py-1">
        <Icone nome="buscar" tamanho={14} className="text-texto-3" />
        <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Filtrar linhas…" className="h-6 flex-1 bg-transparent text-[12px] outline-none" />
        <span className="font-mono text-[11px] text-texto-3">
          {dados.length}/{linhas.length}
        </span>
        {aoExportarCSV && (
          <button
            type="button"
            title="Exportar CSV"
            aria-label="Exportar CSV"
            onClick={() => aoExportarCSV(montarCSV())}
            className="flex h-6 w-6 items-center justify-center text-texto-3 hover:text-texto"
          >
            <Icone nome="exportar" tamanho={14} />
          </button>
        )}
      </div>
      <div
        className="overflow-auto"
        style={{ maxHeight: altura }}
        onScroll={virtualizar ? (e) => setRolagemTopo(e.currentTarget.scrollTop) : undefined}
      >
        <table role="grid" className="w-full border-collapse text-[12px]">
          <thead className="sticky top-0 z-10 bg-painel-2">
            <tr>
              {colunasVisiveis.map((c, ci) => (
                <th
                  key={c.id}
                  style={{ width: c.largura }}
                  draggable={reordenavel}
                  onDragStart={reordenavel ? (e) => {
                    e.dataTransfer?.setData("text/plain", c.id);
                    setColArrastando(c.id);
                  } : undefined}
                  onDragOver={reordenavel ? (e) => {
                    if (!colArrastando || colArrastando === c.id) return;
                    e.preventDefault();
                    setColSobre(c.id);
                  } : undefined}
                  onDrop={reordenavel ? (e) => {
                    e.preventDefault();
                    const origem = colArrastando || e.dataTransfer?.getData("text/plain") || "";
                    setColArrastando(null);
                    setColSobre(null);
                    if (!origem || origem === c.id) return;
                    const base = colunasVisiveis.map((x) => x.id);
                    const sem = base.filter((id) => id !== origem);
                    const idx = sem.indexOf(c.id);
                    if (idx < 0) return;
                    const prox = [...sem.slice(0, idx), origem, ...sem.slice(idx)];
                    setOrdemColunas(prox);
                    onReordenarColunas?.(prox);
                  } : undefined}
                  onDragEnd={reordenavel ? () => { setColArrastando(null); setColSobre(null); } : undefined}
                  aria-sort={ordem?.col === c.id ? (ordem.asc ? "ascending" : "descending") : undefined}
                  className={`cursor-pointer select-none border-b border-r border-linha px-2 py-1 font-semibold text-texto-2 hover:text-texto ${c.tipo === "numero" ? "text-right" : "text-left"} ${ci === 0 ? "sticky left-0 z-20 bg-painel-2" : ""} ${colSobre === c.id ? "ring-2 ring-inset ring-acento" : ""}`}
                  onClick={() => setOrdem((o) => (o?.col === c.id ? (o.asc ? { col: c.id, asc: false } : null) : { col: c.id, asc: true }))}
                >
                  {c.titulo}
                  {c.unidade && <span className="ml-1 font-mono text-[10px] font-normal text-texto-3">[{c.unidade}]</span>}
                  {ordem?.col === c.id && <span className="ml-1 text-acento">{ordem.asc ? "▲" : "▼"}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={corpo}>
            {virtualizar && inicioJanela > 0 && (
              <tr aria-hidden="true" style={{ height: inicioJanela * alturaLinha }}>
                <td colSpan={colunas.length} style={{ padding: 0, border: 0 }} />
              </tr>
            )}
            {itensVisiveis.map((item) =>
              item.tipo === "grupo" ? (
                <tr
                  key={`grupo-${item.chave}`}
                  className="cursor-pointer select-none border-b border-linha bg-painel-2 font-semibold text-texto-2 hover:text-texto"
                  style={virtualizar ? { height: alturaLinha } : undefined}
                  aria-expanded={!colapsados.has(item.chave)}
                  onClick={() => alternarGrupo(item.chave)}
                >
                  <td colSpan={colunas.length} className="border-b border-r border-linha px-2 py-1">
                    <span className="mr-1 text-acento">{colapsados.has(item.chave) ? "▶" : "▼"}</span>
                    {item.chave} ({item.linhas.length})
                  </td>
                </tr>
              ) : (
                <tr
                  key={item.linha.id}
                  tabIndex={temEdicaoTipada ? 0 : undefined}
                  style={virtualizar ? { height: alturaLinha } : undefined}
                  onClick={() => {
                    onSelecionar?.(item.linha.id);
                    if (aoSelecionar) {
                      setSelecaoInterna(item.linha.id);
                      aoSelecionar(item.linha);
                    }
                  }}
                  onKeyDown={
                    temEdicaoTipada
                      ? (e) => {
                          // Enter com a linha ativa abre a edição da 1ª coluna tipada.
                          if (e.key !== "Enter") return;
                          const alvo = colunas.find((c) => c.edicao);
                          if (alvo) {
                            e.preventDefault();
                            setEdicaoAtiva({ linha: item.linha.id, coluna: alvo.id });
                          }
                        }
                      : undefined
                  }
                  className={`${destaque?.(item.linha) ? cores[destaque!(item.linha)!] : ""} ${selecaoEfetiva === item.linha.id ? "!bg-acento-suave" : "hover:bg-painel-2"}`}
                >
                  {colunasVisiveis.map((c, ci) => {
                    const l = item.linha;
                    const v = l[c.id];
                    const ed = editando?.l === item.indice && editando.c === ci;
                    const edTipada = edicaoAtiva && edicaoAtiva.linha === l.id && edicaoAtiva.coluna === c.id ? c.edicao : null;
                    return (
                      <td
                        key={c.id}
                        onDoubleClick={() => {
                          if (c.edicao) setEdicaoAtiva({ linha: l.id, coluna: c.id });
                          else if (c.editavel) setEditando({ l: item.indice, c: ci });
                        }}
                        className={`h-6 border-b border-r border-linha px-2 ${c.tipo === "numero" ? "text-right font-mono" : ""} ${ci === 0 ? "sticky left-0 bg-inherit" : ""} ${
                          c.editavel || c.edicao ? "cursor-text" : ""
                        } ${ed || edTipada ? "p-0" : ""}`}
                      >
                        {edTipada ? (
                          <EditorCelula
                            tipo={edTipada.tipo}
                            opcoes={edTipada.opcoes}
                            valorInicial={String(v ?? "")}
                            alinharDireita={c.tipo === "numero"}
                            onGravar={(valor) => {
                              if (edTipada.aoGravar) edTipada.aoGravar(l, valor);
                              else aoEditarLinha?.(l, c.id, valor);
                              setEdicaoAtiva(null);
                            }}
                            onCancelar={() => setEdicaoAtiva(null)}
                          />
                        ) : ed ? (
                          <InputEngenharia
                            compacto
                            autoFocus
                            valor={v as number}
                            onChange={(_, r) => onEditar?.(l.id, c.id, r.valor)}
                            onCancelar={() => setEditando(null)}
                            onNavegar={(dir) => navegar(item.indice, ci, dir)}
                          />
                        ) : c.render ? (
                          c.render(l)
                        ) : c.formatar ? (
                          c.formatar(l)
                        ) : (
                          fmt(c, v)
                        )}
                      </td>
                    );
                  })}
                </tr>
              )
            )}
            {virtualizar && fimJanela < itens.length && (
              <tr aria-hidden="true" style={{ height: (itens.length - fimJanela) * alturaLinha }}>
                <td colSpan={colunas.length} style={{ padding: 0, border: 0 }} />
              </tr>
            )}
          </tbody>
          {temTotal && (
            <tfoot className="sticky bottom-0 bg-painel-2 font-semibold">
              <tr>
                {colunas.map((c, ci) => (
                  <td key={c.id} className={`border-t border-r border-linha-forte px-2 py-1 ${c.tipo === "numero" ? "text-right font-mono" : ""}`}>
                    {ci === 0 ? "Total" : c.total ? fmt(c, dados.reduce((s, l) => s + (Number(l[c.id]) || 0), 0)) : ""}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <div className="border-t border-linha px-2 py-0.5 text-[10px] text-texto-3">Duplo clique numa célula editável · Enter desce · Tab anda · Esc cancela</div>
    </div>
  );
}

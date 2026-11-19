/**
 * Grade de propriedades nome/valor (lacuna L10) — painel lateral denso no
 * estilo CAD: rótulo à esquerda, valor editável à direita, uma linha por
 * campo, sem cards. Edição inline: Enter grava, Esc cancela, blur grava se
 * mudou. Erros vêm de fora (`erros`, nomeados por campo) ou da validação
 * local (ponto/numero) e aparecem SÓ no campo com problema (role="alert").
 * Diferente da grade de `docks/Arvore` (que recebe os valores prontos), aqui
 * o dono do estado é quem usa: `valores` + `onGravar`.
 */
import { useEffect, useId, useRef, useState } from "react";
import { parseEngenharia } from "./parseEngenharia";

export interface CampoProp {
  /** Nome único — chave em `valores`/`erros` e 1º argumento de `onGravar`. */
  nome: string;
  rotulo: string;
  tipo: "texto" | "numero" | "ponto" | "enum";
  /** Opções do tipo "enum". */
  opcoes?: { valor: string; rotulo: string }[];
  /** Sufixo exibido dentro do campo (ex.: "kN", "m"). */
  unidade?: string;
}

export const ERRO_PONTO = "Ponto inválido — use x;y (ex.: 12,5;0)";

/** "12,5;0" | "-1;2.75" → "12.5;0" | "-1;2.75" (ponto decimal); inválido → null. */
export function normalizarPonto(texto: string): string | null {
  const partes = texto.trim().split(";");
  if (partes.length !== 2) return null;
  const limpas = partes.map((p) => p.trim().replace(",", "."));
  if (!limpas.every((p) => /^[+-]?\d+(\.\d+)?$/.test(p))) return null;
  return limpas.join(";");
}

export function GradePropriedades({
  campos,
  valores,
  onGravar,
  erros,
  editavel = true,
}: {
  campos: CampoProp[];
  valores: Record<string, string>;
  onGravar: (campo: string, valor: string) => void;
  /** Erro por nome de campo (ex.: validação de quem grava). */
  erros?: Record<string, string>;
  editavel?: boolean;
}) {
  if (!campos.length) return null;
  return (
    <div className="text-[12px]">
      {campos.map((c) => (
        <div key={c.nome} className="grid grid-cols-[45%_55%] items-center border-b border-linha">
          <span className="truncate px-2 py-1 text-texto-2" title={c.rotulo}>
            {c.rotulo}
          </span>
          <Celula campo={c} valor={valores[c.nome] ?? ""} erro={erros?.[c.nome]} editavel={editavel} onGravar={onGravar} />
        </div>
      ))}
    </div>
  );
}

function Celula({
  campo,
  valor,
  erro,
  editavel,
  onGravar,
}: {
  campo: CampoProp;
  valor: string;
  erro?: string;
  editavel: boolean;
  onGravar: (campo: string, valor: string) => void;
}) {
  const idErro = useId();
  const [rascunho, setRascunho] = useState(valor);
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const focado = useRef(false);

  // Valor externo mudou (gravou, trocou a seleção) → sincroniza, exceto em
  // plena digitação (mesma regra do InputEngenharia).
  useEffect(() => {
    if (!focado.current) {
      setRascunho(valor);
      setErroLocal(null);
    }
  }, [valor]);

  function commitar(): boolean {
    const bruto = rascunho.trim();
    if (bruto === valor && !erroLocal) return true; // nada mudou, não gravou à toa
    if (campo.tipo === "ponto") {
      const n = normalizarPonto(bruto);
      if (n === null) {
        setErroLocal(ERRO_PONTO);
        return false; // inválido: mantém o texto e o foco para corrigir
      }
      setErroLocal(null);
      setRascunho(n);
      onGravar(campo.nome, n);
      return true;
    }
    if (campo.tipo === "numero") {
      const r = parseEngenharia(bruto);
      if (!r.ok) {
        setErroLocal(r.erro ?? "Valor inválido.");
        return false;
      }
      setErroLocal(null);
      onGravar(campo.nome, bruto);
      return true;
    }
    setErroLocal(null);
    onGravar(campo.nome, bruto);
    return true;
  }

  function teclas(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commitar();
    } else if (e.key === "Escape") {
      // Esc cancela a edição da célula (não fecha o diálogo em volta).
      e.preventDefault();
      e.stopPropagation();
      setRascunho(valor);
      setErroLocal(null);
    }
  }

  if (!editavel) {
    return (
      <span className="flex h-7 items-center gap-1 truncate px-2 font-mono text-texto" title={valor}>
        {campo.tipo === "enum" ? (campo.opcoes?.find((o) => o.valor === valor)?.rotulo ?? valor) : valor}
        {campo.unidade && <span className="font-sans text-[10px] text-texto-3">{campo.unidade}</span>}
      </span>
    );
  }

  const msgErro = erro ?? erroLocal;
  const alerta = msgErro ? (
    <p id={idErro} role="alert" className="px-1 pb-1 pt-0.5 text-[11px] leading-tight text-erro">
      {msgErro}
    </p>
  ) : null;

  if (campo.tipo === "enum") {
    const opcoes = campo.opcoes ?? [];
    const selecionado = opcoes.some((o) => o.valor === valor) ? valor : (opcoes[0]?.valor ?? "");
    return (
      <span className="block px-0.5 py-0.5">
        <select
          aria-label={campo.rotulo}
          value={selecionado}
          onChange={(e) => onGravar(campo.nome, e.target.value)}
          aria-invalid={msgErro ? true : undefined}
          aria-describedby={msgErro ? idErro : undefined}
          className={`h-6 w-full border px-1 text-[12px] outline-none ${msgErro ? "border-erro bg-erro-suave" : "border-linha-forte bg-painel hover:border-texto-3 focus:border-acento"}`}
        >
          {opcoes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </select>
        {alerta}
      </span>
    );
  }

  return (
    <span className="block px-0.5 py-0.5">
      <span className={`flex items-stretch border ${msgErro ? "border-erro bg-erro-suave" : "border-linha-forte bg-painel hover:border-texto-3 focus-within:border-acento"}`}>
        <input
          aria-label={campo.rotulo}
          type="text"
          spellCheck={false}
          autoComplete="off"
          inputMode={campo.tipo === "numero" ? "decimal" : undefined}
          placeholder={campo.tipo === "ponto" ? "x;y" : undefined}
          value={rascunho}
          aria-invalid={msgErro ? true : undefined}
          aria-describedby={msgErro ? idErro : undefined}
          onFocus={(e) => {
            focado.current = true;
            e.currentTarget.select();
          }}
          onChange={(e) => {
            setRascunho(e.target.value);
            setErroLocal(null);
          }}
          onKeyDown={teclas}
          onBlur={() => {
            focado.current = false;
            if (rascunho.trim() !== valor) commitar();
          }}
          className="h-6 min-w-0 flex-1 bg-transparent px-1.5 font-mono text-[12px] text-texto outline-none"
        />
        {campo.unidade && (
          <span className="flex select-none items-center border-l border-linha bg-painel-2 px-1.5 font-mono text-[11px] text-texto-2">{campo.unidade}</span>
        )}
      </span>
      {alerta}
    </span>
  );
}

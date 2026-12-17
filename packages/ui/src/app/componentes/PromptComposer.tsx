"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Icone } from "../../base/icones";

export interface ModoPrompt {
  valor: string;
  rotulo: string;
}

export interface PromptComposerProps {
  valor?: string;
  valorInicial?: string;
  onChange?: (valor: string) => void;
  onEnviar: (valor: string, modo?: string) => void;
  carregando?: boolean;
  onParar?: () => void;
  modos?: ModoPrompt[];
  modo?: string;
  modoInicial?: string;
  onModoChange?: (modo: string) => void;
  placeholder?: string;
  teclaEnvio?: "enter" | "ctrlEnter";
  acoes?: ReactNode;
  rotulo?: string;
  className?: string;
  "data-testid"?: string;
}

export function PromptComposer({
  valor,
  valorInicial = "",
  onChange,
  onEnviar,
  carregando = false,
  onParar,
  modos,
  modo,
  modoInicial,
  onModoChange,
  placeholder = "Escreva uma mensagem…",
  teclaEnvio = "enter",
  acoes,
  rotulo = "Mensagem",
  className = "",
  "data-testid": dataTestId,
}: PromptComposerProps) {
  const [textoInterno, setTextoInterno] = useState(valorInicial);
  const [modoInterno, setModoInterno] = useState(modoInicial ?? modos?.[0]?.valor ?? "");
  const texto = valor ?? textoInterno;
  const modoAtual = modo ?? modoInterno;

  function definirTexto(novo: string) {
    if (valor === undefined) setTextoInterno(novo);
    onChange?.(novo);
  }

  function definirModo(novo: string) {
    if (modo === undefined) setModoInterno(novo);
    onModoChange?.(novo);
  }

  function enviar() {
    if (carregando) return;
    const conteudo = texto.trim();
    if (!conteudo) return;
    if (modos && modos.length > 0) onEnviar(conteudo, modoAtual);
    else onEnviar(conteudo);
    definirTexto("");
  }
  function teclas(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter") return;
    if (e.nativeEvent.isComposing) return;
    const comCtrl = e.ctrlKey || e.metaKey;
    const deveEnviar = teclaEnvio === "ctrlEnter" ? comCtrl : comCtrl || !e.shiftKey;
    if (!deveEnviar) return;
    e.preventDefault();
    enviar();
  }

  return (
    <div
      data-testid={dataTestId}
      className={`rounded-xl border border-linha-forte bg-painel p-2 text-texto transition-colors duration-[var(--cr-dur-base)] motion-reduce:transition-none focus-within:border-acento ${className}`}
    >
      <textarea
        value={texto}
        rows={1}
        placeholder={placeholder}
        aria-label={rotulo}
        onChange={(e) => definirTexto(e.target.value)}
        onKeyDown={teclas}
        className="cr-campo-adaptativo w-full resize-none bg-transparent px-1 py-1 text-[13px] leading-relaxed text-texto outline-none placeholder:text-texto-3"
      />
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {acoes && <div className="flex items-center gap-1">{acoes}</div>}
        {modos && modos.length > 0 && (
          <select
            aria-label="Modo"
            value={modoAtual}
            onChange={(e) => definirModo(e.target.value)}
            className="h-7 rounded-md border border-linha-forte bg-painel px-2 text-[11px] text-texto-2 outline-none focus:border-acento"
          >
            {modos.map((opcao) => (
              <option key={opcao.valor} value={opcao.valor}>
                {opcao.rotulo}
              </option>
            ))}
          </select>
        )}        <span className="ml-auto flex items-center gap-1.5">
          {carregando ? (
            <button
              type="button"
              onClick={onParar}
              disabled={!onParar}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-erro/50 bg-erro-suave px-2.5 text-[12px] text-erro transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:border-erro disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Icone nome="fechar" tamanho={13} />
              Parar
            </button>
          ) : (
            <button
              type="button"
              onClick={enviar}
              disabled={!texto.trim()}
              aria-label="Enviar"
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-acento px-2.5 text-[12px] font-medium text-acento-texto transition-[filter] duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Icone nome="enviar" tamanho={14} />
              Enviar
            </button>
          )}
        </span>
      </div>
    </div>
  );
}
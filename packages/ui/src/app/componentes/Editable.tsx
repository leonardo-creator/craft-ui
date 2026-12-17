"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export interface EditableProps {
  valor: string;
  onConfirmar: (valor: string) => void;
  validar?: (valor: string) => string | null;
  rotulo?: string;
  placeholder?: string;
  editavel?: boolean;
  className?: string;
  "data-testid"?: string;
}

export function Editable({
  valor,
  onConfirmar,
  validar,
  rotulo = "Editar",
  placeholder = "Digite um valor",
  editavel = true,
  className = "",
  "data-testid": dataTestId,
}: EditableProps) {
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(valor);
  const [erro, setErro] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const idErro = useId();

  useEffect(() => {
    if (!editando) setRascunho(valor);
  }, [valor, editando]);

  useEffect(() => {
    if (!editando) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editando]);
  function iniciar() {
    if (!editavel) return;
    setRascunho(valor);
    setErro(null);
    setEditando(true);
  }

  function cancelar() {
    setRascunho(valor);
    setErro(null);
    setEditando(false);
  }

  function confirmar() {
    const mensagem = validar ? validar(rascunho) : null;
    if (mensagem) {
      setErro(mensagem);
      return;
    }
    onConfirmar(rascunho);
    setErro(null);
    setEditando(false);
  }

  function teclasInput(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      confirmar();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancelar();
    }
  }

  function teclasBotao(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Enter" || e.key === "F2") {
      e.preventDefault();
      iniciar();
    }
  }

  if (editando) {
    return (
      <span className={`inline-flex flex-col ${className}`} data-testid={dataTestId}>
        <input
          ref={inputRef}
          value={rascunho}
          placeholder={placeholder}
          aria-label={rotulo}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? idErro : undefined}
          onChange={(e) => {
            setRascunho(e.target.value);
            if (erro) setErro(null);
          }}
          onKeyDown={teclasInput}
          className={`w-full min-w-32 rounded border bg-painel px-2 py-1 text-[13px] text-texto outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none ${
            erro ? "border-erro bg-erro-suave" : "border-acento"
          }`}
        />
        {erro && (
          <p id={idErro} role="alert" className="mt-1 text-[11px] text-erro">
            {erro}
          </p>
        )}
      </span>
    );
  }
  return (
    <button
      type="button"
      disabled={!editavel}
      onClick={iniciar}
      onKeyDown={teclasBotao}
      data-testid={dataTestId}
      className={`inline-flex min-w-0 items-center gap-1 rounded px-1 text-left text-[13px] text-texto transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:bg-acento-suave disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <span className="truncate">{valor || <span className="text-texto-3">{placeholder}</span>}</span>
    </button>
  );
}
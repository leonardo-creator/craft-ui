"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

function tamanhoInicial(valor: unknown): number {
  if (typeof valor === "string") return valor.length;
  if (typeof valor === "number") return String(valor).length;
  return 0;
}

export interface CampoTextoProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  rotulo?: ReactNode;
  ajuda?: ReactNode;
  erro?: string | boolean;
  adaptativo?: boolean;
  contador?: boolean;
  className?: string;
  classNameCampo?: string;
  "data-testid"?: string;
}

export interface AreaTextoProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> {
  rotulo?: ReactNode;
  ajuda?: ReactNode;
  erro?: string | boolean;
  adaptativo?: boolean;
  minLinhas?: number;
  maxAltura?: number | string;
  contador?: boolean;
  className?: string;
  classNameCampo?: string;
  "data-testid"?: string;
}
export function CampoTexto({
  rotulo,
  ajuda,
  erro,
  adaptativo = false,
  contador = false,
  className = "",
  classNameCampo = "",
  id,
  value,
  defaultValue,
  onChange,
  maxLength,
  "data-testid": dataTestId,
  ...resto
}: CampoTextoProps) {
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const [contagem, setContagem] = useState(() => tamanhoInicial(value ?? defaultValue));
  const temErro = Boolean(erro);
  const textoErro = typeof erro === "string" ? erro : null;
  const idAjuda = ajuda ? `${idCampo}-ajuda` : undefined;
  const idErro = temErro ? `${idCampo}-erro` : undefined;
  const describedBy = [idAjuda, idErro].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {rotulo && (
        <label htmlFor={idCampo} className="text-[12px] text-texto-2">
          {rotulo}
        </label>
      )}
      <input
        {...resto}
        id={idCampo}
        data-testid={dataTestId}
        value={value}
        defaultValue={defaultValue}
        maxLength={maxLength}
        onChange={(e) => {
          setContagem(e.target.value.length);
          onChange?.(e);
        }}
        aria-invalid={temErro ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-md border bg-painel px-2.5 py-1.5 text-[12px] text-texto outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none placeholder:text-texto-3 focus:border-acento disabled:cursor-not-allowed disabled:opacity-50 ${
          temErro ? "border-erro bg-erro-suave" : "border-linha-forte hover:border-texto-3"
        } ${adaptativo ? "cr-campo-adaptativo" : ""} ${classNameCampo}`}
      />
      {(textoErro || ajuda || contador) && (
        <div className="flex items-start gap-2">
          <div className="flex-1">
            {textoErro ? (
              <p id={idErro} role="alert" className="text-[11px] text-erro">
                {textoErro}
              </p>
            ) : null}
            {ajuda && (
              <p id={idAjuda} className="text-[11px] text-texto-3">
                {ajuda}
              </p>
            )}
          </div>
          {contador && (
            <span className="ml-auto shrink-0 text-[11px] text-texto-3">
              {maxLength ? `${contagem}/${maxLength}` : contagem}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
export function AreaTexto({
  rotulo,
  ajuda,
  erro,
  adaptativo = false,
  minLinhas,
  maxAltura,
  contador = false,
  className = "",
  classNameCampo = "",
  id,
  rows,
  value,
  defaultValue,
  onChange,
  style,
  "data-testid": dataTestId,
  ...resto
}: AreaTextoProps) {
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const [contagem, setContagem] = useState(() => tamanhoInicial(value ?? defaultValue));
  const temErro = Boolean(erro);
  const textoErro = typeof erro === "string" ? erro : null;
  const idAjuda = ajuda ? `${idCampo}-ajuda` : undefined;
  const idErro = temErro ? `${idCampo}-erro` : undefined;
  const describedBy = [idAjuda, idErro].filter(Boolean).join(" ") || undefined;
  const alturaMaxima =
    maxAltura !== undefined ? (typeof maxAltura === "number" ? `${maxAltura}px` : maxAltura) : style?.maxHeight;
  const estilo = alturaMaxima !== undefined ? { ...style, maxHeight: alturaMaxima } : style;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {rotulo && (
        <label htmlFor={idCampo} className="text-[12px] text-texto-2">
          {rotulo}
        </label>
      )}
      <textarea
        {...resto}
        id={idCampo}
        data-testid={dataTestId}
        rows={rows ?? minLinhas ?? 3}
        value={value}
        defaultValue={defaultValue}
        onChange={(e) => {
          setContagem(e.target.value.length);
          onChange?.(e);
        }}
        style={estilo}
        aria-invalid={temErro ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full resize-y rounded-md border bg-painel px-2.5 py-1.5 text-[12px] text-texto outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none placeholder:text-texto-3 focus:border-acento disabled:cursor-not-allowed disabled:opacity-50 ${
          temErro ? "border-erro bg-erro-suave" : "border-linha-forte hover:border-texto-3"
        } ${adaptativo ? "cr-campo-adaptativo" : ""} ${classNameCampo}`}
      />
      {(textoErro || ajuda || contador) && (
        <div className="flex items-start gap-2">
          <div className="flex-1">
            {textoErro ? (
              <p id={idErro} role="alert" className="text-[11px] text-erro">
                {textoErro}
              </p>
            ) : null}
            {ajuda && (
              <p id={idAjuda} className="text-[11px] text-texto-3">
                {ajuda}
              </p>
            )}
          </div>
          {contador && <span className="ml-auto shrink-0 text-[11px] text-texto-3">{contagem}</span>}
        </div>
      )}
    </div>
  );
}
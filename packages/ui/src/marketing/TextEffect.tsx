"use client";

import { useEffect, useState, type CSSProperties, type ElementType } from "react";
import { useMovimentoReduzido } from "../motion/CraftMotionProvider";

export type EfeitoText = "blur" | "slide-up" | "fade";
export type ModoText = "palavra" | "caractere";

export interface TextEffectProps {
  texto: string;
  efeito?: EfeitoText;
  modo?: ModoText;
  atraso?: number;
  intervalo?: number;
  duracao?: number;
  as?: ElementType;
  className?: string;
  "data-testid"?: string;
}

function estiloInicial(efeito: EfeitoText): CSSProperties {
  if (efeito === "blur") return { opacity: 0, filter: "blur(8px)" };
  if (efeito === "slide-up") return { opacity: 0, transform: "translateY(0.45em)" };
  return { opacity: 0 };
}

function estiloAtivo(efeito: EfeitoText): CSSProperties {
  if (efeito === "blur") return { opacity: 1, filter: "blur(0px)" };
  if (efeito === "slide-up") return { opacity: 1, transform: "translateY(0)" };
  return { opacity: 1 };
}

export function TextEffect({
  texto,
  efeito = "slide-up",
  modo = "palavra",
  atraso = 0,
  intervalo = 45,
  duracao = 360,
  as,
  className = "",
  "data-testid": dataTestId,
}: TextEffectProps) {
  const reduzido = useMovimentoReduzido();
  const [ativo, setAtivo] = useState(reduzido);
  const Tag = (as ?? "span") as ElementType;

  useEffect(() => {
    if (reduzido) {
      setAtivo(true);
      return;
    }
    setAtivo(false);
    let cancelado = false;
    let id: number;
    const ativar = () => {
      if (!cancelado) setAtivo(true);
    };
    if (typeof requestAnimationFrame === "function") {
      id = requestAnimationFrame(() => {
        if (typeof requestAnimationFrame === "function") {
          id = requestAnimationFrame(ativar);
        } else {
          ativar();
        }
      });
    } else {
      id = setTimeout(ativar, 0) as unknown as number;
    }
    return () => {
      cancelado = true;
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(id);
      else clearTimeout(id);
    };
  }, [reduzido, texto, efeito]);
  if (reduzido) {
    return (
      <Tag
        className={`inline-block ${className}`}
        data-testid={dataTestId}
        data-motion="reduzido"
        data-text-effect="estatico"
      >
        {texto}
      </Tag>
    );
  }

  const partes = modo === "caractere" ? Array.from(texto) : texto.split(/\s+/).filter(Boolean);

  return (
    <Tag
      className={`inline-block whitespace-pre-wrap ${className}`}
      data-testid={dataTestId}
      data-text-effect={efeito}
      data-text-modo={modo}
      data-estado={ativo ? "ativo" : "inicial"}
    >
      {partes.map((parte, indice) => {
        const base = ativo ? estiloAtivo(efeito) : estiloInicial(efeito);
        const estilo: CSSProperties = {
          display: "inline-block",
          whiteSpace: "pre",
          transitionProperty: "opacity, transform, filter",
          transitionDuration: `${duracao}ms`,
          transitionTimingFunction: "var(--cr-ease-out)",
          transitionDelay: `${atraso + indice * intervalo}ms`,
          ...base,
        };
        if (modo === "palavra" && indice < partes.length - 1) {
          return (
            <span key={`${parte}-${indice}`}>
              <span style={estilo}>{parte}</span>{" "}
            </span>
          );
        }
        return (
          <span key={`${parte}-${indice}`} style={estilo}>
            {parte}
          </span>
        );
      })}
    </Tag>
  );
}
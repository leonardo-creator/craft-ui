/**
 * Retorno em linha: Etiqueta (status), Destaque (aviso fixo na página),
 * EstadoVazio (convite para agir) e Esqueleto (enquanto carrega).
 * Vistos em: conformidade, projectobra, intelectus, flashcard, gestaooficina,
 * relatório de pendências, rdo-online, enem (badge/alert/empty-state/skeleton).
 */
import type { ReactNode } from "react";
import { Icone, type NomeIcone } from "../base/icones";

export type Tom = "neutro" | "info" | "sucesso" | "alerta" | "erro";

const TOM_TEXTO: Record<Tom, string> = {
  neutro: "text-texto-2 border-linha-forte bg-painel-2",
  info: "text-acento border-acento-borda bg-acento-suave",
  sucesso: "text-sucesso border-sucesso/40 bg-sucesso/10",
  alerta: "text-alerta border-alerta/40 bg-alerta/10",
  erro: "text-erro border-erro/40 bg-erro-suave",
};
const TOM_COR: Record<Tom, string> = { neutro: "bg-texto-3", info: "bg-acento", sucesso: "bg-sucesso", alerta: "bg-alerta", erro: "bg-erro" };

/** Status curto ("Aberta", "Em análise", "Pago"). A cor nunca é a única pista: o texto diz o estado. */
export function Etiqueta({ tom = "neutro", children, ponto = true }: { tom?: Tom; children: ReactNode; ponto?: boolean }) {
  return (
    <span className={`inline-flex h-5 items-center gap-1.5 border px-1.5 text-[11px] font-medium whitespace-nowrap ${TOM_TEXTO[tom]}`}>
      {ponto && <span className={`h-1.5 w-1.5 rounded-full ${TOM_COR[tom]}`} aria-hidden="true" />}
      {children}
    </span>
  );
}

const ICONE_TOM: Record<Exclude<Tom, "neutro">, NomeIcone> = { info: "info", sucesso: "ok", alerta: "alerta", erro: "alerta" };

/** Aviso que fica na página (rascunho pendente, prazo vencendo, dica de uso). Para retorno passageiro, use `avisar`. */
export function Destaque({
  tipo = "info",
  titulo,
  children,
  acao,
  onFechar,
}: {
  tipo?: Exclude<Tom, "neutro">;
  titulo?: ReactNode;
  children?: ReactNode;
  acao?: { rotulo: string; executar: () => void };
  onFechar?: () => void;
}) {
  return (
    <div role={tipo === "erro" ? "alert" : "status"} className={`flex items-start gap-2.5 border px-3 py-2.5 text-[12px] ${TOM_TEXTO[tipo]}`}>
      <Icone nome={ICONE_TOM[tipo]} tamanho={16} className="mt-px shrink-0" />
      <div className="min-w-0 flex-1 text-texto">
        {titulo && <div className="font-semibold">{titulo}</div>}
        {children && <div className={titulo ? "mt-0.5 text-texto-2" : "text-texto-2"}>{children}</div>}
      </div>
      {acao && (
        <button type="button" onClick={acao.executar} className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline">
          {acao.rotulo}
        </button>
      )}
      {onFechar && (
        <button type="button" onClick={onFechar} aria-label="Fechar aviso" className="shrink-0 text-texto-3 hover:text-texto">
          <Icone nome="fechar" tamanho={14} />
        </button>
      )}
    </div>
  );
}

/** Tela sem dados: diz o que é este lugar e oferece a primeira ação. */
export function EstadoVazio({ icone = "novo", titulo, children, acao }: { icone?: NomeIcone; titulo: ReactNode; children?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center border border-linha-forte bg-painel-2 text-texto-2">
        <Icone nome={icone} tamanho={22} />
      </span>
      <div className="mt-3 text-[14px] font-semibold text-texto">{titulo}</div>
      {children && <p className="mt-1 max-w-sm text-[12px] text-texto-2">{children}</p>}
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  );
}

/** Bloco cinza pulsante no formato do conteúdo que vai chegar (respeita movimento reduzido). */
export function Esqueleto({ largura = "100%", altura = 12, className = "" }: { largura?: number | string; altura?: number | string; className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse bg-linha motion-reduce:animate-none ${className}`} style={{ width: largura, height: altura }} />;
}

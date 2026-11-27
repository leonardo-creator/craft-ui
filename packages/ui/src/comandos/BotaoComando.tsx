import type { ReactNode } from "react";
import { Icone } from "../base/icones";
import { useComandos } from "./registro";
import { resolverTestid } from "./compat";

export type Densidade = "rotulo" | "icone";

/** Botão que só conhece o id do comando — rótulo, ícone, atalho e estado vêm do registro. */
export function BotaoComando({
  id,
  densidade = "rotulo",
  grande,
  compacto,
  colorido,
  contextual,
  extra,
  draggable,
  onDragStart,
  prefixoTestid,
}: {
  id: string;
  densidade?: Densidade;
  /** Botão alto (ribbon). */
  grande?: boolean;
  /** Linha baixa de 22 px (coluna de botões pequenos do ribbon). */
  compacto?: boolean;
  /** Ícone na cor da família (COR_ICONE). */
  colorido?: boolean;
  contextual?: boolean;
  extra?: ReactNode;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  /** Prefixo legado de testid (L02): "rb" emite data-testid="rb-<id>"; default = comando.testid ?? id. */
  prefixoTestid?: string;
}) {
  const { comandos, executar } = useComandos();
  const c = comandos.get(id);
  if (!c) return null;
  const testid = prefixoTestid !== undefined ? resolverTestid(prefixoTestid, c.testid ?? id) : c.testid ?? id;
  const titulo = `${c.rotulo}${c.atalho ? `  (${c.atalho})` : ""}${c.descricao ? `\n${c.descricao}` : ""}`;
  const cor = c.ativo
    ? "bg-acento-suave border-acento-borda text-acento"
    : contextual
      ? "text-contexto border-transparent hover:bg-contexto-suave"
      : "text-texto border-transparent hover:bg-acento-suave hover:border-acento-borda";
  const forma =
    densidade === "icone"
      ? "h-8 w-8 justify-center"
      : grande
        ? "min-w-[54px] max-w-[84px] flex-col justify-center gap-0.5 px-1.5 py-1"
        : compacto
          ? "h-[22px] gap-1 px-1"
          : "h-8 gap-1.5 px-2";
  return (
    <button
      type="button"
      data-comando={id}
      data-testid={testid}
      title={titulo}
      aria-label={c.rotulo}
      aria-pressed={c.ativo ?? undefined}
      disabled={c.habilitado === false}
      draggable={draggable}
      onDragStart={onDragStart}
      onClick={() => executar(id)}
      className={`relative inline-flex shrink-0 items-center border text-[11px] disabled:cursor-not-allowed disabled:opacity-40 ${forma} ${cor}`}
    >
      {c.icone && (
        <Icone nome={c.icone} colorido={colorido} tamanho={grande && densidade !== "icone" ? 26 : compacto ? 15 : 17} />
      )}
      {densidade !== "icone" && (
        <span className={grande ? "line-clamp-2 text-center leading-tight" : "whitespace-nowrap leading-tight"}>{c.rotulo}</span>
      )}
      {extra}
    </button>
  );
}

/**
 * Indicador de cálculo — o feedback do motor de análise que faltava na barra
 * de status. Quatro estados, um componente:
 *  - "parado": não renderiza nada (estado limpo é ausência, não um ícone);
 *  - "calculando": barra de progresso (determinada com `progresso` 0..1,
 *    indeterminada sem ele) + Cancelar opcional;
 *  - "desatualizado": badge âmbar — o resultado na tela é de um modelo que
 *    já mudou; NÃO é erro, não usa role="alert";
 *  - "erro": faixa vermelha com role="alert" e mensagem nomeada.
 * Acessível: role="status"/aria-live="polite" enquanto calcula; assertivo
 * apenas no erro.
 */
import { Botao } from "./Campos";
import { Icone } from "./icones";

export type EstadoCalculo = "parado" | "calculando" | "desatualizado" | "erro";

export function IndicadorCalculo({
  estado,
  progresso,
  onCancelar,
  mensagemErro,
  titulo,
}: {
  estado: EstadoCalculo;
  /** 0..1; sem valor = indeterminado. Valores fora da faixa são limitados. */
  progresso?: number;
  onCancelar?: () => void;
  /** Padrão: "Falha no cálculo." */
  mensagemErro?: string;
  /** Nome do cálculo (ex.: "Desmembramento"). */
  titulo?: string;
}) {
  if (estado === "parado") return null;

  if (estado === "erro") {
    return (
      <div role="alert" className="flex items-center gap-2 border border-erro/40 bg-erro-suave px-2 py-1 text-[11px] text-erro">
        <Icone nome="alerta" tamanho={14} className="shrink-0" />
        {titulo && <strong className="shrink-0 font-semibold">{titulo}</strong>}
        <span className="min-w-0 flex-1">{mensagemErro ?? "Falha no cálculo."}</span>
      </div>
    );
  }

  if (estado === "desatualizado") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-1.5 border border-alerta/40 bg-[color-mix(in_srgb,var(--cr-alerta)_10%,transparent)] px-2 py-1 text-[11px] text-alerta"
      >
        <Icone nome="alerta" tamanho={14} className="shrink-0" />
        Resultado desatualizado — edite para atualizar
      </div>
    );
  }

  const p = progresso === undefined ? undefined : Math.max(0, Math.min(1, progresso));
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-2 px-1 py-1 text-[11px] text-texto-2">
      <span className="whitespace-nowrap">{titulo ?? "Calculando…"}</span>
      <div
        role="progressbar"
        aria-label={titulo ?? "Progresso do cálculo"}
        aria-valuenow={p === undefined ? undefined : Math.round(p * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-40 overflow-hidden border border-linha-forte bg-painel-2"
      >
        {p === undefined ? (
          <div className="h-full w-full animate-pulse bg-acento" />
        ) : (
          <div className="h-full bg-acento" style={{ width: `${p * 100}%` }} />
        )}
      </div>
      {onCancelar && (
        <Botao variante="fantasma" onClick={onCancelar}>
          Cancelar
        </Botao>
      )}
      {p !== undefined && <span className="w-9 text-right font-mono tabular-nums">{Math.round(p * 100)}%</span>}
    </div>
  );
}

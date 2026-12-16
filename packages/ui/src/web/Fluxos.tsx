/**
 * Fluxos guiados: Assistente (passos), Acordeao (perguntas/seções recolhíveis),
 * LinhaDoTempo (histórico de um registro).
 * Vistos em: geraddor-kml ("3 passos"), controle-pessoal (FluxoContratacao),
 * conformidade (auditoria-timeline), gestaooficina (budget-logs), rdo/saneacontrol
 * (Faq), 6 apps com accordion do shadcn.
 */
import { useId, useState, type ReactNode } from "react";
import { Botao } from "../base/Campos";
import { Icone } from "../base/icones";
import { agruparPorDia } from "./logica";
import type { Tom } from "./Retorno";

export interface Passo {
  id: string;
  titulo: string;
  descricao?: string;
  conteudo: ReactNode;
  /** Devolve a mensagem que impede avançar (dizendo o que fazer), ou null. */
  validar?: () => string | null;
}

/** Assistente em passos (nome do PLANO-GALERIA §4). Voltar nunca perde o que foi digitado: o estado é do app. */
export function Assistente({ passos, onConcluir, rotuloConcluir = "Concluir" }: { passos: Passo[]; onConcluir: () => void; rotuloConcluir?: string }) {
  const [i, setI] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [feitos, setFeitos] = useState<Set<string>>(new Set());
  const p = passos[i];
  const ultimo = i === passos.length - 1;
  function avancar() {
    const e = p.validar?.() ?? null;
    setErro(e);
    if (e) return;
    setFeitos((s) => new Set(s).add(p.id));
    if (ultimo) onConcluir();
    else setI(i + 1);
  }
  return (
    <div className="border border-linha bg-painel">
      <ol className="flex border-b border-linha">
        {passos.map((q, n) => {
          const estado = n === i ? "atual" : feitos.has(q.id) ? "feito" : "pendente";
          return (
            <li key={q.id} className={`flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 ${n === i ? "bg-acento-suave" : ""}`} aria-current={n === i ? "step" : undefined}>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] ${
                  estado === "atual" ? "border-acento bg-acento text-white" : estado === "feito" ? "border-sucesso bg-sucesso text-white" : "border-linha-forte text-texto-3"
                }`}
              >
                {estado === "feito" ? <Icone nome="ok" tamanho={13} /> : n + 1}
              </span>
              <span className="min-w-0">
                <span className={`block truncate text-[12px] ${n === i ? "font-semibold text-texto" : "text-texto-2"}`}>{q.titulo}</span>
                {q.descricao && <span className="hidden truncate text-[11px] text-texto-3 sm:block">{q.descricao}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="p-4">{p.conteudo}</div>
      {erro && (
        <div role="alert" className="mx-4 mb-3 flex items-center gap-2 border border-erro/40 bg-erro-suave px-2.5 py-1.5 text-[12px] text-erro">
          <Icone nome="alerta" tamanho={14} /> {erro}
        </div>
      )}
      <div className="flex items-center justify-between border-t border-linha bg-painel-2 px-4 py-2.5">
        <span className="text-[11.5px] text-texto-3">
          Passo {i + 1} de {passos.length}
        </span>
        <div className="flex gap-2">
          <Botao icone="voltar" disabled={i === 0} onClick={() => (setErro(null), setI(i - 1))}>
            Voltar
          </Botao>
          <Botao variante="primario" onClick={avancar}>
            {ultimo ? rotuloConcluir : "Avançar"}
          </Botao>
        </div>
      </div>
    </div>
  );
}

export function Acordeao({ itens, multiplo = false, abertosIniciais = [] }: { itens: { id: string; titulo: ReactNode; conteudo: ReactNode }[]; multiplo?: boolean; abertosIniciais?: string[] }) {
  const [abertos, setAbertos] = useState<Set<string>>(new Set(abertosIniciais));
  const base = useId();
  const alternar = (id: string) =>
    setAbertos((s) => {
      const n = new Set(multiplo ? s : []);
      if (s.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <div className="divide-y divide-linha border border-linha bg-painel">
      {itens.map((it) => {
        const aberto = abertos.has(it.id);
        return (
          <div key={it.id}>
            <h3>
              <button
                type="button"
                id={`${base}-${it.id}`}
                aria-expanded={aberto}
                aria-controls={`${base}-${it.id}-p`}
                onClick={() => alternar(it.id)}
                className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-[13px] font-medium text-texto hover:bg-painel-2"
              >
                {it.titulo}
                <Icone nome="setaBaixo" tamanho={15} className={`shrink-0 text-texto-3 transition-transform motion-reduce:transition-none ${aberto ? "rotate-180" : ""}`} />
              </button>
            </h3>
            <div id={`${base}-${it.id}-p`} role="region" aria-labelledby={`${base}-${it.id}`} hidden={!aberto} className="px-3 pb-3 text-[12.5px] leading-relaxed text-texto-2">
              {it.conteudo}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface EventoHistorico {
  id: string;
  /** ISO ou Date. */
  quando: string | Date;
  titulo: ReactNode;
  autor?: string;
  detalhe?: ReactNode;
  tom?: Tom;
}

const COR_TOM: Record<Tom, string> = { neutro: "bg-texto-3", info: "bg-acento", sucesso: "bg-sucesso", alerta: "bg-alerta", erro: "bg-erro" };

/** Histórico de um registro (auditoria, comentários, mudanças de status), agrupado por dia. */
export function LinhaDoTempo({ eventos, hoje }: { eventos: EventoHistorico[]; hoje?: Date }) {
  const grupos = agruparPorDia(eventos, hoje);
  if (!grupos.length) return <p className="text-[12px] text-texto-3">Nenhum registro ainda.</p>;
  return (
    <div className="space-y-4">
      {grupos.map((g) => (
        <section key={g.dia}>
          <h4 className="mb-2 text-[11.5px] font-semibold text-texto-2">{g.dia}</h4>
          <ol className="relative ml-1.5 border-l border-linha">
            {g.itens.map((e) => (
              <li key={e.id} className="relative pb-3 pl-4 last:pb-0">
                <span className={`absolute top-1 -left-[5px] h-2.5 w-2.5 rounded-full ring-2 ring-painel ${COR_TOM[e.tom ?? "neutro"]}`} aria-hidden="true" />
                <div className="flex flex-wrap items-baseline gap-x-2 text-[12.5px]">
                  <span className="text-texto">{e.titulo}</span>
                  <time dateTime={new Date(e.quando).toISOString()} className="font-mono text-[11px] text-texto-3">
                    {new Date(e.quando).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </time>
                </div>
                {e.autor && <div className="text-[11.5px] text-texto-3">{e.autor}</div>}
                {e.detalhe && <div className="mt-1 text-[12px] text-texto-2">{e.detalhe}</div>}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

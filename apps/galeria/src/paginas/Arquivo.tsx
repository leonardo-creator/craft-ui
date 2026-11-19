import { useState } from "react";
import { useGuardaAlteracoes } from "@craft/ui";
import { backendNavegador, useArquivoProjeto } from "@craft/ui";
import { IndicadorCalculo } from "@craft/ui";
import { AbasDocumento } from "@craft/ui";
import { Pagina } from "../Pagina";

/** L03 + L09 + L11 — arquivo de projeto, guarda de alterações, abas centrais e indicador de cálculo. */
export function ArquivoPag() {
  const guarda = useGuardaAlteracoes({ tituloBase: "Galeria craft-ui" });
  const arquivo = useArquivoProjeto(backendNavegador);
  const [abas, setAbas] = useState([
    { id: "a", titulo: "Planta 01", sujo: false },
    { id: "b", titulo: "Detalhe viga", sujo: true },
  ]);
  const [ativa, setAtiva] = useState("a");
  const [estadoCalc, setEstadoCalc] = useState<"parado" | "calculando" | "desatualizado" | "erro">("parado");

  return (
    <Pagina
      titulo="Arquivo, abas e cálculo"
      resumo="O ciclo de arquivo que faltava: estado 'não salvo' visível, confirmação antes de perder trabalho (foco em Cancelar), salvar/abrir/recentes com backend trocável (Tauri no app, download/upload na galeria), abas centrais e indicador de cálculo com 'resultado desatualizado' — nunca silêncio."
      componentes={["GuardaAlteracoes", "ArquivoProjeto", "AbasDocumento", "IndicadorCalculo"]}
      criterios={["U17", "U14", "U13"]}
      uso={`const guarda = useGuardaAlteracoes({ tituloBase: "App" });
<ArquivoProjeto backend={backendTauri} guarda={guarda} />`}
    >
      <div className="grid gap-4">
        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Guarda de alterações (L03)</h3>
          <p className="text-xs text-texto-2">Edite algo, veja o título ganhar •, e tente Novo sem salvar.</p>
          <div className="flex flex-wrap gap-2">
            <button className="rounded border border-linha px-3 py-1 text-xs" onClick={() => guarda.marcarSujo()}>Marcar sujo</button>
            <button className="rounded border border-linha px-3 py-1 text-xs" onClick={() => guarda.marcarSalvo()}>Marcar salvo</button>
            <button className="rounded border border-linha px-3 py-1 text-xs" onClick={() => guarda.confirmarPerda().then((r) => alert(r))}>Novo (confirma perda)</button>
          </div>
        </section>

        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Arquivo do projeto (L03)</h3>
          <p className="text-xs text-texto-2">Estado: {arquivo.estado} · caminho: {arquivo.caminho ?? "—"}</p>
          <div className="flex flex-wrap gap-2">
            <button className="rounded border border-linha px-3 py-1 text-xs" onClick={() => arquivo.novo()}>Novo</button>
            <button className="rounded border border-linha px-3 py-1 text-xs" onClick={() => arquivo.abrir()}>Abrir</button>
            <button className="rounded border border-linha px-3 py-1 text-xs" onClick={() => arquivo.salvar("{}")}>Salvar</button>
            <button className="rounded border border-linha px-3 py-1 text-xs" onClick={() => arquivo.salvarComo("{}")}>Salvar como…</button>
          </div>
          {arquivo.recentes.length > 0 && (
            <p className="text-xs text-texto-2">Recentes: {arquivo.recentes.join(" · ")}</p>
          )}
        </section>

        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Abas do documento (L09)</h3>
          <AbasDocumento
            abas={abas}
            ativa={ativa}
            onAtivar={setAtiva}
            onFechar={(id) => setAbas((a) => a.filter((x) => x.id !== id))}
            onNovo={() => setAbas((a) => [...a, { id: String(Date.now()), titulo: `Doc ${a.length + 1}`, sujo: false }])}
          />
          <p className="text-xs text-texto-2">Ctrl+PageDown/PageUp alterna · • marca aba suja (a "Detalhe viga" está suja).</p>
        </section>

        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Indicador de cálculo (L11)</h3>
          <div className="flex flex-wrap items-center gap-2">
            {(["parado", "calculando", "desatualizado", "erro"] as const).map((e) => (
              <button key={e} className="rounded border border-linha px-3 py-1 text-xs" onClick={() => setEstadoCalc(e)}>{e}</button>
            ))}
          </div>
          <IndicadorCalculo
            estado={estadoCalc}
            progresso={estadoCalc === "calculando" ? 0.6 : undefined}
            onCancelar={() => setEstadoCalc("parado")}
            mensagemErro={estadoCalc === "erro" ? "Falha ao montar a matriz de rigidez" : undefined}
          />
        </section>
      </div>
    </Pagina>
  );
}

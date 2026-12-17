import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CraftMotionProvider,
  IndicadorAbaDeslizante,
  NumeroAnimado,
  useMovimentoReduzido,
} from "@craft/ui/motion";
import {
  InputEngenharia,
  PaletaComandos,
  ProvedorComandos,
  useComandos,
  type Comando,
} from "@craft/ui/engineering";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

function DemoNumeroAnimado() {
  const [valor, setValor] = useState(1284);
  const [ativo, setAtivo] = useState(true);
  useEffect(() => {
    if (!ativo) return;
    const id = window.setInterval(() => setValor((v) => v + 7), 1200);
    return () => window.clearInterval(id);
  }, [ativo]);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <NumeroAnimado
        valor={valor}
        sufixo=" kN"
        casasDecimais={0}
        className="font-mono text-[28px] leading-none font-semibold text-texto"
        data-testid="numero-animado-demo"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setValor((v) => v + 100)}
          className="inline-flex h-7 items-center rounded-md border border-linha-forte bg-painel px-2.5 text-[12px] text-texto hover:border-acento-borda hover:bg-acento-suave"
        >
          +100 kN
        </button>
        <button
          type="button"
          onClick={() => setAtivo((a) => !a)}
          className="inline-flex h-7 items-center rounded-md border border-linha-forte bg-painel px-2.5 text-[12px] text-texto hover:border-acento-borda hover:bg-acento-suave"
        >
          {ativo ? "Pausar" : "Retomar"}
        </button>
        <button
          type="button"
          onClick={() => setValor(1284)}
          className="inline-flex h-7 items-center rounded-md border border-linha-forte bg-painel px-2.5 text-[12px] text-texto hover:border-acento-borda hover:bg-acento-suave"
        >
          Reiniciar
        </button>
      </div>
    </div>
  );
}

function DemoIndicadorAbas() {
  const abas = ["Geometria", "Armadura", "Cargas", "Notas"];
  const [indice, setIndice] = useState(0);
  return (
    <div className="w-full max-w-[460px] min-w-0">
      <div className="relative flex border-b border-linha">
        {abas.map((aba, i) => (
          <button
            key={aba}
            type="button"
            aria-pressed={i === indice}
            onClick={() => setIndice(i)}
            className={`h-8 min-w-0 flex-1 truncate px-2 text-[12px] transition-colors ${
              i === indice ? "font-semibold text-acento" : "text-texto-2 hover:text-texto"
            }`}
          >
            {aba}
          </button>
        ))}
        <IndicadorAbaDeslizante indice={indice} total={abas.length} />
      </div>
      <p className="mt-3 text-[12px] text-texto-2">Aba ativa: {abas[indice]} (índice {indice})</p>
    </div>
  );
}

function DemoScrub() {
  const [vao, setVao] = useState(5.5);
  const [carga, setCarga] = useState(12.5);
  const [ultimo, setUltimo] = useState("—");
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
      <div className="grid max-w-[420px] gap-3">
        <label className="flex flex-col gap-1 text-[12px] text-texto-2">
          Vão (arraste a alça ⇔ ou o sufixo)
          <InputEngenharia
            valor={vao}
            unidadeCampo="m"
            min={0.5}
            max={30}
            passo={0.05}
            arrastavel
            rotuloScrub="vão"
            onChange={(texto, r) => {
              setVao(r.valor);
              setUltimo(`"${texto}" → ${r.valor.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} m`);
            }}
          />
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-texto-2">
          Carga (arraste o sufixo)
          <InputEngenharia
            valor={carga}
            sufixo="kN/m"
            passo={0.5}
            arrastavel
            rotuloScrub="carga"
            onChange={(texto, r) => {
              setCarga(r.valor);
              setUltimo(`"${texto}" → ${r.valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kN/m`);
            }}
          />
        </label>
      </div>
      <div className="min-w-0 rounded-md border border-linha bg-painel p-3 font-mono text-[11.5px]">
        <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Último commit</div>
        <div className="mt-1 break-all text-acento">{ultimo}</div>
        <p className="mt-3 border-t border-linha pt-2 font-sans text-[11px] leading-relaxed text-texto-3">
          Shift = ajuste fino (0,1×) · Alt = ajuste grosso (10×). Soltar confirma o valor.
        </p>
      </div>
    </div>
  );
}

function ConteudoPaleta({ log }: { log: string[] }) {
  const { abrirPaleta } = useComandos();
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => abrirPaleta(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-linha-forte bg-painel px-2.5 text-[12px] text-texto hover:border-acento-borda hover:bg-acento-suave"
        >
          Abrir paleta (Ctrl+K)
        </button>
        <span className="text-[12px] text-texto-3">
          Digite “pilar”, Enter entra no CommandStack; Backspace com busca vazia volta.
        </span>
      </div>
      <ul className="min-h-10 divide-y divide-linha rounded-md border border-linha bg-painel font-mono text-[11px] text-texto-2">
        {log.length === 0 ? (
          <li className="px-3 py-2 text-texto-3">Nenhum comando executado ainda.</li>
        ) : (
          log.map((linha, i) => (
            <li key={i} className="break-words px-3 py-1.5">
              {linha}
            </li>
          ))
        )}
      </ul>
      <PaletaComandos />
    </div>
  );
}

function DemoPaleta() {
  const [log, setLog] = useState<string[]>([]);
  const registrar = useCallback((texto: string) => {
    setLog((xs) => [`${new Date().toLocaleTimeString("pt-BR")}  ${texto}`, ...xs].slice(0, 6));
  }, []);
  const comandos = useMemo<Comando[]>(
    () => [
      {
        id: "pilar",
        rotulo: "Pilar",
        categoria: "Desenhar",
        atalho: "P",
        executar: () => registrar("Pilar"),
        subcomandos: [
          { id: "pilar-ret", rotulo: "Pilar retangular", executar: () => registrar("Pilar retangular") },
          { id: "pilar-circ", rotulo: "Pilar circular", executar: () => registrar("Pilar circular") },
        ],
      },
      { id: "viga", rotulo: "Viga", categoria: "Desenhar", atalho: "V", executar: () => registrar("Viga") },
      { id: "calcular", rotulo: "Calcular", categoria: "Análise", atalho: "F5", executar: () => registrar("Calcular") },
    ],
    [registrar],
  );
  return (
    <ProvedorComandos comandos={comandos}>
      <ConteudoPaleta log={log} />
    </ProvedorComandos>
  );
}

function DemoToggleMotion() {
  const reduzido = useMovimentoReduzido();
  const [forcado, setForcado] = useState(false);
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (forcado) document.documentElement.dataset.motion = "reduzido";
    return () => {
      if (document.documentElement.dataset.motion === "reduzido") delete document.documentElement.dataset.motion;
    };
  }, [forcado]);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        aria-pressed={forcado}
        onClick={() => setForcado((v) => !v)}
        className={`inline-flex h-8 items-center rounded-md border px-3 text-[12px] transition-colors ${
          forcado
            ? "border-acento bg-acento-suave font-semibold text-acento"
            : "border-linha-forte bg-painel text-texto hover:border-acento-borda"
        }`}
      >
        {forcado ? "Movimento reduzido: ligado" : "Movimento reduzido: desligado"}
      </button>
      <NumeroAnimado valor={forcado ? 420 : 1284} sufixo=" ms" className="font-mono text-[16px] text-texto" />
      <span className="font-mono text-[11px] text-texto-3">
        data-motion={reduzido ? "reduzido" : "normal"}
      </span>
    </div>
  );
}

const CODIGO_NUMERO = `<CraftMotionProvider>
  <NumeroAnimado valor={valor} sufixo=" kN" casasDecimais={0} />
</CraftMotionProvider>`;

const CODIGO_INDICADOR = `<div className="relative flex border-b border-linha">
  {abas.map((aba, i) => (
    <button key={aba} onClick={() => setIndice(i)} className="flex-1">{aba}</button>
  ))}
  <IndicadorAbaDeslizante indice={indice} total={abas.length} />
</div>`;

const CODIGO_SCRUB = `<InputEngenharia
  valor={vao}
  unidadeCampo="m"
  passo={0.05}
  arrastavel
  rotuloScrub="vão"
  onChange={(texto, r) => setVao(r.valor)}
/>
// Arraste a alça ⇔ ou o sufixo; Shift = 0,1× e Alt = 10×`;

const CODIGO_PALETA = `<ProvedorComandos comandos={comandos}>
  <button onClick={() => abrirPaleta(true)}>Abrir paleta (Ctrl+K)</button>
  <PaletaComandos />
</ProvedorComandos>

// Comando com subcomandos empilha breadcrumb (CommandStack):
{ id: "pilar", rotulo: "Pilar", subcomandos: [
  { id: "pilar-ret", rotulo: "Pilar retangular", executar: aplicarPilar },
] }`;

const CODIGO_MOTION = `// data-motion="reduzido" no <html> desliga animações em todo o app
document.documentElement.dataset.motion = reduzido ? "reduzido" : undefined;

<CraftMotionProvider>
  <App />
</CraftMotionProvider>`;

export function MotionInteracoes() {
  return (
    <CraftMotionProvider>
      <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
        <CabecalhoPagina
          sobretitulo="Core · Motion & Micro-interações"
          titulo="Movimento funcional, nunca decorativo"
          resumo="CraftMotionProvider respeita prefers-reduced-motion e o atributo data-motion, NumeroAnimado anima valores ao vivo, abas ganham indicador deslizante, InputEngenharia aceita scrubbing numérico e a PaletaComandos empilha subcomandos com CommandStack."
        />
        <div className="mt-8 space-y-8">
          <BlocoDemo
            titulo="NumeroAnimado"
            descricao="Contador animado com NumberFlow quando disponível e fallback estático tabular-nums em movimento reduzido. O incremento ao vivo soma 7 kN a cada 1,2 s."
            codigo={CODIGO_NUMERO}
          >
            <DemoNumeroAnimado />
          </BlocoDemo>
          <BlocoDemo
            titulo="IndicadorAbaDeslizante"
            descricao="Indicador de aba que desliza com a curva spring-snappy e se adapta à quantidade total de abas."
            codigo={CODIGO_INDICADOR}
          >
            <DemoIndicadorAbas />
          </BlocoDemo>
          <BlocoDemo
            titulo="InputEngenharia com scrubbing"
            descricao="Arraste horizontalmente a alça ou o sufixo para alterar o valor; Shift dá ajuste fino e Alt dá ajuste grosso."
            codigo={CODIGO_SCRUB}
          >
            <DemoScrub />
          </BlocoDemo>
          <BlocoDemo
            titulo="PaletaComandos com CommandStack"
            descricao="Ctrl+K abre a paleta global. Comandos com subcomandos empilham um nível com breadcrumb; Backspace vazio volta um nível e o subcomando folha executa."
            codigo={CODIGO_PALETA}
          >
            <DemoPaleta />
          </BlocoDemo>
          <BlocoDemo
            titulo="Movimento reduzido ao vivo"
            descricao="O toggle grava data-motion=&quot;reduzido&quot; no elemento raiz e o CraftMotionProvider reage na hora, sem recarregar a página."
            codigo={CODIGO_MOTION}
          >
            <DemoToggleMotion />
          </BlocoDemo>
        </div>
      </article>
    </CraftMotionProvider>
  );
}

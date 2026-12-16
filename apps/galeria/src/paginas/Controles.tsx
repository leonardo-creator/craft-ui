import { useState } from "react";
import {
  Alternar,
  Botao,
  Campo,
  Dialogo,
  GrupoCampos,
  InputEngenharia,
  Segmentado,
  Selecao,
  avisar,
} from "@craft/ui";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

const fmt = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 4 });

const CODIGO_INPUT = `<Campo rotulo="Vão" ajuda="Aceita 5 · 5,5 · 550cm · 10/2">
  <InputEngenharia
    valor={vao}
    unidadeCampo="m"
    min={0.5}
    max={30}
    passo={0.05}
    onChange={(texto, resultado) => setVao(resultado.valor)}
  />
</Campo>

// Enter/Tab/blur confirmam; Esc restaura; "abc" mostra erro em linha.`;

const CODIGO_CAMPO = `<Campo rotulo="Seção" norma="NBR 6118 §14.2" ajuda="Dimensões em centímetros (b × h).">
  <Selecao opcoes={["20×50", "30×60"].map((v) => ({ valor: v, rotulo: v + " cm" }))} />
</Campo>`;

const CODIGO_BOTAO = `<Botao variante="primario" icone="calcular" onClick={calcular}>Calcular</Botao>
<Botao icone="salvar">Salvar</Botao>
<Botao variante="fantasma" icone="config">Opções</Botao>
<Botao variante="perigo" icone="apagar">Apagar</Botao>
<Botao disabled>Desabilitado</Botao>`;

const CODIGO_SELECAO = `<Campo rotulo="Classe de agressividade" norma="NBR 6118 Tab. 6.1">
  <Selecao
    value={caa}
    onChange={(e) => setCaa(e.target.value)}
    opcoes={["I", "II", "III", "IV"].map((v) => ({ valor: v, rotulo: "CAA " + v }))}
  />
</Campo>`;

const CODIGO_ALTERNAR = `<Alternar marcado={segundaOrdem} onChange={setSegundaOrdem} rotulo="Considerar 2ª ordem" />
<Alternar marcado={guias} onChange={setGuias} rotulo="Exibir guias" />`;

const CODIGO_SEGMENTADO = `<Segmentado rotulo="Estado-limite" valor={elu} onChange={setElu}
  opcoes={[{ valor: "elu", rotulo: "ELU" }, { valor: "els", rotulo: "ELS" }]} />
// ←/→ alternam a opção, como num radiogroup nativo`;

const CODIGO_DIALOGO = `<Dialogo
  aberto={aberto != null}
  modal={aberto === "modal"}
  id={aberto === "flutuante" ? "vento" : undefined}
  titulo="Definir ▸ Vento"
  subtitulo="NBR 6123:2023 — carga lateral automática"
  erro={erro}
  onFechar={fechar}
  onConfirmar={aplicar}
  rotuloConfirmar="Aplicar"
>
  <Campo rotulo="V0 — velocidade básica" norma="§5.1">
    <InputEngenharia valor={v0} sufixo="m/s" onChange={(_, r) => setV0(r.valor)} />
  </Campo>
</Dialogo>`;

const CODIGO_AVISOS = `// uma vez na raiz do app
<Avisos />

// em qualquer lugar
avisar("Alterações salvas.", { tipo: "sucesso" });
avisar("Não foi possível salvar (500).", { tipo: "erro" });
avisar("Elemento removido.", { acao: { rotulo: "Desfazer", executar: desfazer } });`;

function DemoInputEngenharia() {
  const [vao, setVao] = useState(5);
  const [cob, setCob] = useState(0.025);
  const [carga, setCarga] = useState(12.5);
  const [ultimo, setUltimo] = useState("—");

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
      <div>
        <GrupoCampos titulo="Geometria">
          <Campo rotulo="Vão" ajuda="Aceita 5 · 5,5 · 550cm · 10/2 · abc mostra erro · Esc restaura">
            <InputEngenharia
              valor={vao}
              unidadeCampo="m"
              min={0.5}
              max={30}
              passo={0.05}
              onChange={(texto, resultado) => {
                setVao(resultado.valor);
                setUltimo(`"${texto}" → ${fmt(resultado.valor)} m`);
              }}
            />
          </Campo>
          <Campo rotulo="Cobrimento" norma="NBR 6118 Tab. 7.2">
            <InputEngenharia
              valor={cob}
              unidadeCampo="m"
              min={0.015}
              passo={0.005}
              onChange={(texto, resultado) => {
                setCob(resultado.valor);
                setUltimo(`"${texto}" → ${fmt(resultado.valor)} m`);
              }}
            />
          </Campo>
        </GrupoCampos>
        <div className="mt-2">
          <GrupoCampos titulo="Ações">
            <Campo rotulo="Carga distribuída" ajuda="Sufixo de unidade e ↑/↓ pelo passo (Shift = ×10).">
              <InputEngenharia
                valor={carga}
                sufixo="kN/m"
                passo={0.5}
                onChange={(texto, resultado) => {
                  setCarga(resultado.valor);
                  setUltimo(`"${texto}" → ${fmt(resultado.valor)} kN/m`);
                }}
              />
            </Campo>
          </GrupoCampos>
        </div>
      </div>
      <div className="min-w-0 rounded-md border border-linha bg-painel p-3 font-mono text-[11.5px]">
        <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Último commit</div>
        <div className="mt-1 break-all text-acento">{ultimo}</div>
        <div className="mt-3 space-y-1 border-t border-linha pt-2 text-texto-2">
          <div>vão {fmt(vao)} m</div>
          <div>cobrimento {fmt(cob)} m</div>
          <div>carga {fmt(carga)} kN/m</div>
        </div>
        <p className="mt-3 border-t border-linha pt-2 font-sans text-[11px] leading-relaxed text-texto-3">
          Digite <code className="font-mono text-texto-2">550cm</code> e pressione Enter: converte para 5,5 m. Digite{" "}
          <code className="font-mono text-texto-2">abc</code>: erro inline e texto preservado. Esc restaura o valor original.
        </p>
      </div>
    </div>
  );
}

function DemoCampo() {
  const [secao, setSecao] = useState("20×50");
  return (
    <div className="grid max-w-[620px] gap-4">
      <GrupoCampos titulo="Elemento estrutural">
        <Campo rotulo="Identificador" ajuda="Nome exibido na árvore e nas tabelas.">
          <input
            defaultValue="V1 — Viga do 1º pavimento"
            className="h-7 w-full border border-linha-forte bg-painel px-1.5 text-[12px] text-texto outline-none hover:border-texto-3 focus:border-acento"
          />
        </Campo>
        <Campo rotulo="Seção" norma="NBR 6118 §14.2" ajuda="Dimensões em centímetros (b × h).">
          <Selecao
            value={secao}
            onChange={(e) => setSecao(e.target.value)}
            opcoes={["20×40", "20×50", "30×60", "25×70"].map((v) => ({ valor: v, rotulo: `${v} cm` }))}
          />
        </Campo>
        <Campo rotulo="Material" norma="NBR 8953">
          <Selecao opcoes={["C25", "C30", "C35", "C40"].map((v) => ({ valor: v, rotulo: v }))} defaultValue="C30" />
        </Campo>
      </GrupoCampos>
      <p className="font-mono text-[11px] text-texto-3">Seção selecionada: {secao} cm</p>
    </div>
  );
}

function DemoBotao() {
  const [ultimo, setUltimo] = useState("—");
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Botao variante="primario" icone="calcular" onClick={() => setUltimo("Calcular")}>
          Calcular
        </Botao>
        <Botao icone="salvar" onClick={() => setUltimo("Salvar")}>
          Salvar
        </Botao>
        <Botao variante="fantasma" icone="config" onClick={() => setUltimo("Opções")}>
          Opções
        </Botao>
        <Botao variante="perigo" icone="apagar" onClick={() => setUltimo("Apagar")}>
          Apagar
        </Botao>
        <Botao disabled>Desabilitado</Botao>
      </div>
      <p className="font-mono text-[11px] text-texto-3">Último clique: {ultimo}</p>
    </div>
  );
}

function DemoSelecao() {
  const [caa, setCaa] = useState("II");
  return (
    <div className="grid max-w-[420px] gap-3">
      <Campo rotulo="Classe de agressividade" norma="NBR 6118 Tab. 6.1" ajuda="Define cobrimento nominal e relação a/c.">
        <Selecao
          value={caa}
          onChange={(e) => setCaa(e.target.value)}
          opcoes={["I", "II", "III", "IV"].map((v) => ({ valor: v, rotulo: `CAA ${v}` }))}
        />
      </Campo>
      <p className="font-mono text-[11px] text-texto-3">selecionado: CAA {caa}</p>
    </div>
  );
}

function DemoAlternar() {
  const [segundaOrdem, setSegundaOrdem] = useState(true);
  const [guias, setGuias] = useState(true);
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <Alternar marcado={segundaOrdem} onChange={setSegundaOrdem} rotulo="Considerar 2ª ordem" />
      <Alternar marcado={guias} onChange={setGuias} rotulo="Exibir guias" />
      <span className="font-mono text-[11px] text-texto-3">
        2ª ordem: {segundaOrdem ? "sim" : "não"} · guias: {guias ? "sim" : "não"}
      </span>
    </div>
  );
}

function DemoSegmentado() {
  const [elu, setElu] = useState<"elu" | "els">("elu");
  const [direcao, setDirecao] = useState<"x" | "y" | "ambas">("x");
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <div className="flex items-center gap-2">
        <span className="text-[12px] text-texto-2">Estado-limite</span>
        <Segmentado<"elu" | "els">
          rotulo="Estado-limite"
          valor={elu}
          onChange={setElu}
          opcoes={[
            { valor: "elu", rotulo: "ELU" },
            { valor: "els", rotulo: "ELS" },
          ]}
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[12px] text-texto-2">Direção do vento</span>
        <Segmentado<"x" | "y" | "ambas">
          rotulo="Direção do vento"
          valor={direcao}
          onChange={setDirecao}
          opcoes={[
            { valor: "x", rotulo: "+X" },
            { valor: "y", rotulo: "+Y" },
            { valor: "ambas", rotulo: "Ambas" },
          ]}
        />
      </div>
      <span className="font-mono text-[11px] text-texto-3">
        atual: {elu} · {direcao}
      </span>
    </div>
  );
}

function DemoDialogo() {
  const [aberto, setAberto] = useState<"modal" | "flutuante" | null>(null);
  const [v0, setV0] = useState(45);
  const [s2, setS2] = useState(0.86);
  const [direcao, setDirecao] = useState<"x" | "y" | "ambas">("x");
  const [erro, setErro] = useState<string | null>(null);

  function fechar() {
    setAberto(null);
    setErro(null);
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Botao variante="primario" icone="abrir" onClick={() => setAberto("modal")}>
          Abrir modal (Vento)
        </Botao>
        <Botao icone="config" onClick={() => setAberto("flutuante")}>
          Abrir não-modal (flutuante)
        </Botao>
        <span className="text-[12px] text-texto-3">
          Teste: Enter confirma · Esc fecha · Tab circula · arraste pelo título. V0 = 0 mostra erro.
        </span>
      </div>

      <Dialogo
        aberto={aberto != null}
        id={aberto === "flutuante" ? "vitrine-dialogo-vento" : undefined}
        modal={aberto === "modal"}
        titulo="Definir ▸ Vento"
        subtitulo="NBR 6123:2023 — carga lateral automática"
        erro={erro}
        onFechar={fechar}
        onConfirmar={() => {
          if (v0 <= 0) {
            setErro("V0 deve ser maior que zero (isopleta da região).");
            return;
          }
          setErro(null);
          setAberto(null);
        }}
        rotuloConfirmar="Aplicar"
        rodapeEsquerda={<Botao variante="fantasma">Padrões</Botao>}
      >
        <GrupoCampos titulo="Velocidade">
          <Campo rotulo="V0 — velocidade básica" norma="§5.1">
            <InputEngenharia valor={v0} sufixo="m/s" onChange={(_, r) => setV0(r.valor)} />
          </Campo>
          <Campo rotulo="S1 — topográfico">
            <Selecao
              opcoes={[
                { valor: "1", rotulo: "Terreno plano (1,0)" },
                { valor: "2", rotulo: "Vales protegidos (0,9)" },
              ]}
              defaultValue="1"
            />
          </Campo>
          <Campo rotulo="S2 — rugosidade" ajuda="Tabela 3 — categoria e classe">
            <InputEngenharia valor={s2} onChange={(_, r) => setS2(r.valor)} />
          </Campo>
        </GrupoCampos>
        <GrupoCampos titulo="Aplicação">
          <Campo rotulo="Direção">
            <Segmentado<"x" | "y" | "ambas">
              rotulo="Direção do vento"
              valor={direcao}
              onChange={setDirecao}
              opcoes={[
                { valor: "x", rotulo: "+X" },
                { valor: "y", rotulo: "+Y" },
                { valor: "ambas", rotulo: "Ambas" },
              ]}
            />
          </Campo>
        </GrupoCampos>
      </Dialogo>
    </>
  );
}

function DemoAvisos() {
  const [itens, setItens] = useState(["Fundação", "Pilares", "Laje"]);
  const remover = (nome: string) => {
    setItens((lista) => lista.filter((x) => x !== nome));
    avisar(`"${nome}" removido.`, { acao: { rotulo: "Desfazer", executar: () => setItens((lista) => [...lista, nome]) } });
  };
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Botao icone="info" onClick={() => avisar("Rascunho sincronizado.", { tipo: "info" })}>
          Aviso info
        </Botao>
        <Botao icone="ok" onClick={() => avisar("Alterações salvas.", { tipo: "sucesso" })}>
          Aviso sucesso
        </Botao>
        <Botao variante="perigo" icone="alerta" onClick={() => avisar("Não foi possível salvar (500). Recarregando do servidor.", { tipo: "erro" })}>
          Aviso de erro
        </Botao>
        <span className="text-[12px] text-texto-3">Mesma mensagem clicada 2× não empilha.</span>
      </div>
      <ul className="divide-y divide-linha overflow-hidden rounded-md border border-linha bg-painel">
        {itens.map((n) => (
          <li key={n} className="flex items-center justify-between gap-2 px-3 py-1.5 text-[12px] text-texto">
            {n}
            <Botao variante="fantasma" icone="apagar" onClick={() => remover(n)}>
              Remover
            </Botao>
          </li>
        ))}
        {!itens.length && (
          <li className="px-3 py-2 text-[12px] text-texto-3">Lista vazia — use “Desfazer” no aviso para restaurar.</li>
        )}
      </ul>
    </div>
  );
}

export function Controles() {
  return (
    <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Base · Controles & Formulários"
        titulo="Controles e formulários de engenharia"
        resumo="Cada bloco é interativo e traz o código pronto para copiar. O InputEngenharia aceita vírgula, fração e unidade; o diálogo único garante Enter/Esc/foco; os avisos não interrompem o trabalho."
      />

      <div className="mt-8 space-y-8">
        <BlocoDemo
          titulo="InputEngenharia"
          descricao="Número de engenharia com sufixo de unidade, limites, erro em linha, ↑/↓ pelo passo e Esc que restaura o valor original."
          codigo={CODIGO_INPUT}
        >
          <DemoInputEngenharia />
        </BlocoDemo>

        <BlocoDemo
          titulo="Campo"
          descricao="Rótulo em coluna fixa, valor à direita, ajuda abaixo e referência normativa em mono — o mesmo grid em todos os formulários."
          codigo={CODIGO_CAMPO}
        >
          <DemoCampo />
        </BlocoDemo>

        <BlocoDemo
          titulo="Botao"
          descricao="Quatro variantes e estado desabilitado, sempre com altura e tipografia consistentes."
          codigo={CODIGO_BOTAO}
        >
          <DemoBotao />
        </BlocoDemo>

        <BlocoDemo
          titulo="Selecao"
          descricao="Select nativo compacto com foco no acento e opções tipadas."
          codigo={CODIGO_SELECAO}
        >
          <DemoSelecao />
        </BlocoDemo>

        <BlocoDemo
          titulo="Alternar"
          descricao="Switch acessível com role=switch e aria-checked."
          codigo={CODIGO_ALTERNAR}
        >
          <DemoAlternar />
        </BlocoDemo>

        <BlocoDemo
          titulo="Segmentado"
          descricao="Radiogroup com setas ←/→ e estado selecionado pelo acento da disciplina."
          codigo={CODIGO_SEGMENTADO}
        >
          <DemoSegmentado />
        </BlocoDemo>

        <BlocoDemo
          titulo="Dialogo"
          descricao="Modal e não-modal no mesmo componente: Enter confirma, Esc fecha, foco preso no modal, foco devolvido ao fechar, erro fixo acima dos botões e arraste pelo título."
          codigo={CODIGO_DIALOGO}
        >
          <DemoDialogo />
        </BlocoDemo>

        <BlocoDemo
          titulo="Avisos"
          descricao="Store de módulo sem Provider: qualquer função chama avisar() e o <Avisos /> da raiz renderiza. Erro fica 7 s; ação reversível oferece Desfazer."
          codigo={CODIGO_AVISOS}
        >
          <DemoAvisos />
        </BlocoDemo>
      </div>
    </article>
  );
}

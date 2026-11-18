import { useMemo, useState } from "react";
import {
  Abas,
  Acordeao,
  Assistente,
  Botao,
  Campo,
  CampoSenha,
  CartaoQuestao,
  Destaque,
  EnvioArquivo,
  Esqueleto,
  EstadoVazio,
  Etiqueta,
  FormularioAcesso,
  Indicador,
  InputEngenharia,
  LinhaDoTempo,
  Paginacao,
  BarraFiltros,
  Segmentado,
  Selecao,
  TabelaDados,
  avisar,
  type ArquivoEnviado,
  type ColunaTabela,
  type Tom,
} from "@craft/ui";
import { Demo, Pagina } from "../Pagina";

/* ── Acesso ───────────────────────────────────────────── */

export function AcessoPag() {
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [nova, setNova] = useState("");
  return (
    <Pagina
      titulo="Acesso"
      resumo="Tela de entrada e campo de senha. Presente em 9 dos 15 apps, cada um com o seu: aqui o erro aparece no topo e diz o que fazer, Enter envia, a senha pode ser exibida, Caps Lock avisa e a força da senha nova explica o que falta."
      componentes={["FormularioAcesso", "CampoSenha"]}
      criterios={["U11", "U14", "U17"]}
      uso={`<FormularioAcesso
  subtitulo="Acesso restrito"
  marca={<Logo />}
  onEntrar={async (email, senha) => {
    const r = await signIn("credentials", { email, senha, redirect: false });
    if (r?.error) setErro("E-mail ou senha não conferem. Confira e tente de novo.");
  }}
  erro={erro}
  carregando={carregando}
  esqueci={<a href="/recuperar">Esqueci minha senha</a>}
/>

<CampoSenha value={nova} onChange={(e) => setNova(e.target.value)} mostrarForca />`}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex justify-center">
          <FormularioAcesso
            subtitulo="Use qualquer e-mail; a senha certa nesta demonstração é obra2026."
            marca={<span className="titulo-galeria text-[17px] font-bold text-acento">SaneaControl</span>}
            carregando={carregando}
            erro={erro}
            nivelTitulo={2}
            focarAoAbrir={false}
            esqueci={<a href="#/acesso" className="text-acento underline underline-offset-2">Esqueci minha senha</a>}
            rodape={
              <>
                Não tem conta? <a href="#/acesso" className="font-semibold text-acento">Criar conta</a>
              </>
            }
            onEntrar={(_, senha) => {
              setErro(null);
              setCarregando(true);
              setTimeout(() => {
                setCarregando(false);
                if (senha === "obra2026") avisar("Entrada liberada.", { tipo: "sucesso" });
                else setErro("E-mail ou senha não conferem. Confira e tente de novo.");
              }, 900);
            }}
          />
        </div>
        <Demo className="p-4">
          <div className="text-[13px] font-semibold">Trocar senha</div>
          <p className="mt-0.5 text-[12px] text-texto-2">Digite para ver a força e a dica do que falta.</p>
          <label className="mt-3 block text-[12px] text-texto-2" htmlFor="nova-senha">
            Nova senha
          </label>
          <CampoSenha id="nova-senha" value={nova} onChange={(e) => setNova(e.target.value)} mostrarForca autoComplete="new-password" className="mt-1" />
        </Demo>
      </div>
    </Pagina>
  );
}

/* ── Indicadores ──────────────────────────────────────── */

export function IndicadoresPag() {
  return (
    <Pagina
      titulo="Indicadores"
      resumo="O cartão de número que todo painel tem (oficina, RNC, obra, estudo). A seta mostra o sentido e a cor mostra se é bom: atraso caindo fica verde. O leitor de tela ouve “melhorou” ou “piorou”, e o cartão pode abrir a lista filtrada."
      componentes={["Indicador", "Etiqueta", "Sparkline"]}
      criterios={["U14", "U16", "U17"]}
      uso={`<Indicador rotulo="Dias médios de atraso" valor={3.2} casas={1} unidade="d"
  anterior={4.1} melhorQuando="menor" serie={[5, 4.6, 4.1, 3.8, 3.2]}
  onClick={() => abrir("/atrasos")} />

<Etiqueta tom="alerta">Em análise</Etiqueta>`}
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador rotulo="RNCs abertas" valor={47} anterior={52} melhorQuando="menor" serie={[61, 58, 55, 52, 47]} onClick={() => avisar("Abriria a lista de RNCs abertas.")} />
        <Indicador rotulo="Faturamento do mês" valor={45200} unidade="R$" anterior={41800} serie={[33, 38, 40, 41.8, 45.2]} />
        <Indicador rotulo="Dias médios de atraso" valor={3.2} casas={1} unidade="d" anterior={2.6} melhorQuando="menor" serie={[2.1, 2.4, 2.6, 2.9, 3.2]} />
        <Indicador rotulo="Questões resolvidas" valor={1284} ajuda="desde o início" />
      </div>
      <Demo className="mt-4 flex flex-wrap items-center gap-2 p-4">
        <span className="mr-1 text-[12px] text-texto-2">Etiquetas de status:</span>
        <Etiqueta>Rascunho</Etiqueta>
        <Etiqueta tom="info">Em análise</Etiqueta>
        <Etiqueta tom="alerta">Aguardando peça</Etiqueta>
        <Etiqueta tom="sucesso">Concluída</Etiqueta>
        <Etiqueta tom="erro">Vencida</Etiqueta>
      </Demo>
    </Pagina>
  );
}

/* ── Busca, filtros e abas ────────────────────────────── */

interface OS {
  id: string;
  cliente: string;
  veiculo: string;
  status: "aberta" | "aguardando" | "pronta" | "entregue";
  valor: number;
}
const STATUS: Record<OS["status"], [string, Tom]> = { aberta: ["Aberta", "info"], aguardando: ["Aguardando peça", "alerta"], pronta: ["Pronta", "sucesso"], entregue: ["Entregue", "neutro"] };
const CLIENTES = ["Ana Souza", "Bruno Lima", "Carla Dias", "Diego Alves", "Elisa Rocha", "Fábio Nunes", "Gabi Melo", "Hugo Reis"];
const VEICULOS = ["Gol 1.6", "Onix 1.0", "HB20", "Strada", "Corolla", "Hilux", "Kwid", "Civic"];
const ORDENS: OS[] = Array.from({ length: 57 }, (_, i) => ({
  id: `OS-${String(1040 + i)}`,
  cliente: CLIENTES[(i * 5) % 8],
  veiculo: VEICULOS[(i * 3) % 8],
  status: (["aberta", "aguardando", "pronta", "entregue"] as const)[(i * 7) % 4],
  valor: 180 + ((i * 137) % 2400),
}));

export function ListasPag() {
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<string>("todos");
  const [aba, setAba] = useState("todas");
  const [pagina, setPagina] = useState(1);
  const porPagina = 8;
  const filtradas = useMemo(
    () =>
      ORDENS.filter(
        (o) =>
          (aba === "todas" || (aba === "abertas" ? o.status !== "entregue" : o.status === "entregue")) &&
          (status === "todos" || o.status === status) &&
          (!busca || `${o.id} ${o.cliente} ${o.veiculo}`.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"))),
      ),
    [busca, status, aba],
  );
  const pg = Math.min(pagina, Math.max(1, Math.ceil(filtradas.length / porPagina)));
  const visiveis = filtradas.slice((pg - 1) * porPagina, pg * porPagina);
  const colunas: ColunaTabela<OS>[] = [
    { id: "id", titulo: "OS", largura: 90 },
    { id: "cliente", titulo: "Cliente" },
    { id: "veiculo", titulo: "Veículo" },
    { id: "status", titulo: "Status", render: (l) => <Etiqueta tom={STATUS[l.status][1]}>{STATUS[l.status][0]}</Etiqueta> },
    { id: "valor", titulo: "Valor", unidade: "R$", tipo: "numero", casas: 2 },
  ];
  const filtros = [...(status !== "todos" ? [{ id: "status", rotulo: `Status: ${STATUS[status as OS["status"]][0]}` }] : []), ...(busca ? [{ id: "busca", rotulo: `“${busca}”` }] : [])];
  const reset = () => setPagina(1);
  return (
    <Pagina
      titulo="Busca, filtros e abas"
      resumo="O topo de toda lista: abas com contagem, busca que Esc limpa, filtros ativos visíveis como chips removíveis, total de resultados sempre à vista e paginação que mostra o intervalo. Exemplo com as ordens de serviço de uma oficina."
      componentes={["Abas", "BarraFiltros", "Paginacao", "Etiqueta", "TabelaDados"]}
      criterios={["U11", "U12", "U13", "U17"]}
      uso={`<Abas valor={aba} onChange={setAba} abas={[{ id: "todas", rotulo: "Todas", contagem: 57 }, …]} />
<BarraFiltros busca={busca} onBusca={setBusca} total={filtradas.length}
  filtros={[{ id: "status", rotulo: "Status: Aberta" }]} onRemover={remover} onLimpar={limpar}>
  <Selecao opcoes={…} value={status} onChange={…} />
</BarraFiltros>
<Paginacao pagina={pagina} porPagina={20} total={filtradas.length} onChange={setPagina} />`}
    >
      <Demo className="p-4">
        <Abas
          rotulo="Ordens de serviço"
          valor={aba}
          onChange={(v) => (setAba(v), reset())}
          abas={[
            { id: "todas", rotulo: "Todas", contagem: ORDENS.length },
            { id: "abertas", rotulo: "Em andamento", contagem: ORDENS.filter((o) => o.status !== "entregue").length },
            { id: "entregues", rotulo: "Entregues", contagem: ORDENS.filter((o) => o.status === "entregue").length },
          ]}
        >
          <BarraFiltros
            busca={busca}
            onBusca={(v) => (setBusca(v), reset())}
            placeholder="Buscar por OS, cliente ou veículo"
            total={filtradas.length}
            filtros={filtros}
            onRemover={(id) => (id === "status" ? setStatus("todos") : setBusca(""), reset())}
            onLimpar={() => (setStatus("todos"), setBusca(""), reset())}
          >
            <div className="w-44">
              <Selecao
                aria-label="Status"
                value={status}
                onChange={(e) => (setStatus(e.target.value), reset())}
                opcoes={[{ valor: "todos", rotulo: "Todos os status" }, ...Object.entries(STATUS).map(([v, [r]]) => ({ valor: v, rotulo: r }))]}
              />
            </div>
          </BarraFiltros>
          <div className="mt-3">
            {visiveis.length ? (
              <TabelaDados colunas={colunas} linhas={visiveis} />
            ) : (
              <EstadoVazio icone="buscar" titulo="Nenhuma OS com esses filtros" acao={<Botao onClick={() => (setStatus("todos"), setBusca(""))}>Limpar filtros</Botao>}>
                Tente outro termo ou remova o filtro de status.
              </EstadoVazio>
            )}
          </div>
          <div className="mt-3">
            <Paginacao pagina={pg} porPagina={porPagina} total={filtradas.length} onChange={setPagina} />
          </div>
        </Abas>
      </Demo>
    </Pagina>
  );
}

/* ── Envio de arquivo ─────────────────────────────────── */

export function ArquivosPag() {
  const [planilha, setPlanilha] = useState<ArquivoEnviado[]>([]);
  const [fotos, setFotos] = useState<ArquivoEnviado[]>([]);
  const validas = fotos.filter((f) => !f.erro).length;
  return (
    <Pagina
      titulo="Envio de arquivo"
      resumo="Planilha de pontos, fotos da obra, importação de clientes: 7 apps pedem arquivo, e cada um avisava do erro de um jeito, às vezes só depois do envio. Aqui o formato e o tamanho são conferidos na hora, cada arquivo mostra o próprio erro e pode ser removido."
      componentes={["EnvioArquivo"]}
      criterios={["U11", "U17"]}
      uso={`<EnvioArquivo aceitar={[".xlsx", ".csv"]} maxBytes={5 * 1024 * 1024}
  ajuda="Colunas: nome, latitude, longitude"
  arquivos={arquivos} onChange={setArquivos} />

// só envia os válidos
arquivos.filter((a) => !a.erro).map((a) => a.arquivo)`}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Demo className="p-4">
          <div className="mb-2 text-[13px] font-semibold">Planilha de pontos (um arquivo)</div>
          <EnvioArquivo aceitar={[".xlsx", ".csv"]} maxBytes={5 * 1024 * 1024} ajuda="Colunas: nome, latitude, longitude" arquivos={planilha} onChange={setPlanilha} />
        </Demo>
        <Demo className="p-4">
          <div className="mb-2 text-[13px] font-semibold">Fotos do dia (vários)</div>
          <EnvioArquivo multiplo aceitar={["image/*"]} maxBytes={8 * 1024 * 1024} instrucao="Arraste as fotos para cá" arquivos={fotos} onChange={setFotos} />
          <div className="mt-3 flex justify-end">
            <Botao variante="primario" icone="enviar" disabled={!validas} onClick={() => avisar(`${validas} foto(s) enviada(s).`, { tipo: "sucesso" })}>
              Enviar {validas || ""} {validas === 1 ? "foto" : "fotos"}
            </Botao>
          </div>
        </Demo>
      </div>
    </Pagina>
  );
}

/* ── Avisos na página ─────────────────────────────────── */

export function RetornoPag() {
  const [rascunho, setRascunho] = useState(true);
  const [carregando, setCarregando] = useState(true);
  return (
    <Pagina
      titulo="Avisos na página"
      resumo="O que fica na tela até ser resolvido: rascunho pendente, prazo vencendo, dica de uso. Também o estado vazio, que convida para a primeira ação, e o esqueleto que segura o lugar enquanto os dados chegam. Para retorno passageiro de ação, use Avisos (toast)."
      componentes={["Destaque", "EstadoVazio", "Esqueleto"]}
      criterios={["U14", "U17"]}
      uso={`<Destaque tipo="alerta" titulo="Há 2 rascunhos não enviados"
  acao={{ rotulo: "Revisar", executar: abrirRascunhos }} onFechar={…} />

<EstadoVazio icone="novo" titulo="Nenhum relatório diário ainda"
  acao={<Botao variante="primario">Criar o primeiro RDO</Botao>}>
  O RDO de hoje leva uns 3 minutos.
</EstadoVazio>

{carregando ? <Esqueleto altura={14} largura="60%" /> : …}`}
    >
      <div className="space-y-2">
        {rascunho && (
          <Destaque tipo="alerta" titulo="Há 2 rascunhos de RNC não enviados" acao={{ rotulo: "Revisar", executar: () => avisar("Abriria os rascunhos.") }} onFechar={() => setRascunho(false)}>
            Eles ficam só neste aparelho até você enviar.
          </Destaque>
        )}
        <Destaque tipo="info" titulo="Fotos com GPS">
          Ative a localização da câmera antes de fotografar; foto recebida pelo WhatsApp perde as coordenadas.
        </Destaque>
        <Destaque tipo="erro" titulo="Medição 07 vencida há 3 dias" acao={{ rotulo: "Abrir medição", executar: () => avisar("Abriria a medição 07.") }} />
        <Destaque tipo="sucesso">Cadastro conferido: 128 trechos e 131 PVs sem pendência.</Destaque>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Demo>
          <EstadoVazio icone="novo" titulo="Nenhum relatório diário ainda" acao={<Botao variante="primario" icone="novo">Criar o primeiro RDO</Botao>}>
            O RDO de hoje leva uns 3 minutos: clima, equipe, atividades e fotos.
          </EstadoVazio>
        </Demo>
        <Demo className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-semibold">Carregando lista</span>
            <Botao variante="fantasma" onClick={() => setCarregando((c) => !c)}>
              {carregando ? "Mostrar dados" : "Simular carregamento"}
            </Botao>
          </div>
          <ul className="space-y-3" aria-busy={carregando}>
            {[0, 1, 2].map((i) =>
              carregando ? (
                <li key={i} className="flex items-center gap-3">
                  <Esqueleto largura={36} altura={36} />
                  <span className="flex-1 space-y-1.5">
                    <Esqueleto largura="55%" />
                    <Esqueleto largura="80%" altura={10} />
                  </span>
                </li>
              ) : (
                <li key={i} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center bg-acento-suave font-mono text-[12px] text-acento">P{i + 1}</span>
                  <span className="flex-1">
                    <span className="block text-[12.5px] font-semibold">Trecho PV-0{i + 1} → PV-0{i + 2}</span>
                    <span className="block text-[11.5px] text-texto-2">DN 150 · 42,{i}0 m · i = 0,8%</span>
                  </span>
                </li>
              ),
            )}
          </ul>
        </Demo>
      </div>
    </Pagina>
  );
}

/* ── Assistente e acordeão ────────────────────────────── */

export function PassosPag() {
  const [metodo, setMetodo] = useState<"excel" | "manual">("excel");
  const [arq, setArq] = useState<ArquivoEnviado[]>([]);
  const [raio, setRaio] = useState(25);
  return (
    <Pagina
      titulo="Assistente e acordeão"
      resumo="Para tarefa com ordem (gerar KML, cadastrar obra, contratar), o assistente mostra onde você está, impede avançar com o passo incompleto e diz o motivo, e Voltar não apaga nada. O acordeão guarda guia e perguntas frequentes sem empurrar o conteúdo principal para baixo."
      componentes={["Assistente", "Acordeao"]}
      criterios={["U10", "U11", "U17"]}
      uso={`<Assistente onConcluir={gerar} rotuloConcluir="Gerar KML" passos={[
  { id: "metodo", titulo: "Método", conteudo: <Segmentado … /> },
  { id: "dados", titulo: "Dados", conteudo: <EnvioArquivo … />,
    validar: () => arquivos.some((a) => !a.erro) ? null : "Envie a planilha para continuar." },
  { id: "estilo", titulo: "Estilo", conteudo: … },
]} />

<Acordeao itens={[{ id: "colunas", titulo: "Quais colunas a planilha precisa?", conteudo: … }]} />`}
    >
      <Assistente
        rotuloConcluir="Gerar KML"
        onConcluir={() => avisar("KML gerado: pontos.kml", { tipo: "sucesso" })}
        passos={[
          {
            id: "metodo",
            titulo: "Método",
            descricao: "Planilha ou digitação",
            conteudo: (
              <Campo rotulo="Como vai informar os pontos?">
                <Segmentado
                  rotulo="Método"
                  valor={metodo}
                  onChange={setMetodo}
                  opcoes={[
                    { valor: "excel", rotulo: "Planilha Excel" },
                    { valor: "manual", rotulo: "Digitar" },
                  ]}
                />
              </Campo>
            ),
          },
          {
            id: "dados",
            titulo: "Dados",
            descricao: "Pontos com coordenadas",
            validar: () => (metodo === "manual" || arq.some((a) => !a.erro) ? null : "Envie a planilha com os pontos para continuar."),
            conteudo:
              metodo === "excel" ? (
                <EnvioArquivo aceitar={[".xlsx"]} maxBytes={5 * 1024 * 1024} ajuda="Colunas obrigatórias: nome, latitude, longitude" arquivos={arq} onChange={setArq} />
              ) : (
                <p className="text-[12.5px] text-texto-2">Na versão real, aqui entraria a tabela editável de pontos.</p>
              ),
          },
          {
            id: "estilo",
            titulo: "Estilo",
            descricao: "Como aparece no mapa",
            conteudo: (
              <Campo rotulo="Raio do marcador">
                <InputEngenharia valor={raio} sufixo="m" min={1} max={500} passo={5} onChange={(_, r) => setRaio(r.valor)} />
              </Campo>
            ),
          },
        ]}
      />
      <div className="mt-6">
        <Acordeao
          abertosIniciais={["colunas"]}
          itens={[
            { id: "colunas", titulo: "Quais colunas a planilha precisa?", conteudo: "nome, latitude e longitude são obrigatórias. status, descrição e data entram como dados do ponto." },
            { id: "coord", titulo: "Em que formato vão as coordenadas?", conteudo: "Graus decimais com vírgula ou ponto (-10,1834 ou -10.1834). Graus, minutos e segundos ainda não são lidos." },
            { id: "limite", titulo: "Tem limite de pontos?", conteudo: "Até 5 MB de planilha, o que dá cerca de 50 mil linhas." },
          ]}
        />
      </div>
    </Pagina>
  );
}

/* ── Linha do tempo ───────────────────────────────────── */

export function HistoricoPag() {
  const agora = new Date();
  const h = (dias: number, hora: number, min = 0) => {
    const d = new Date(agora);
    d.setDate(d.getDate() - dias);
    d.setHours(hora, min, 0, 0);
    return d.toISOString();
  };
  return (
    <Pagina
      titulo="Linha do tempo"
      resumo="Histórico de um registro (RNC, orçamento, RDO): quem fez o quê e quando, agrupado por dia com “Hoje” e “Ontem”. A cor do marcador acompanha o tipo do evento, e o texto diz o mesmo para quem não vê cor."
      componentes={["LinhaDoTempo"]}
      criterios={["U14", "U17"]}
      uso={`<LinhaDoTempo eventos={[
  { id: "1", quando: "2026-11-18T09:12:00", titulo: "RNC aprovada", autor: "Marina (fiscal)", tom: "sucesso" },
  …
]} />`}
    >
      <Demo className="max-w-xl p-4">
        <LinhaDoTempo
          eventos={[
            { id: "1", quando: h(0, 9, 12), titulo: "RNC aprovada pela fiscalização", autor: "Marina Costa (fiscal)", tom: "sucesso" },
            { id: "2", quando: h(0, 8, 40), titulo: "Evidência anexada", autor: "Leonardo J.", detalhe: "3 fotos do reaterro compactado no trecho PV-12 → PV-13.", tom: "info" },
            { id: "3", quando: h(1, 16, 5), titulo: "Status: Em correção", autor: "Construtora Alfa", tom: "alerta" },
            { id: "4", quando: h(1, 10, 30), titulo: "RNC aberta: reaterro sem ensaio de compactação", autor: "Marina Costa (fiscal)", tom: "erro" },
            { id: "5", quando: h(6, 14, 0), titulo: "Trecho cadastrado", autor: "Sistema" },
          ]}
        />
      </Demo>
    </Pagina>
  );
}

/* ── Cartão de questão ────────────────────────────────── */

export function QuestaoPag() {
  const [placar, setPlacar] = useState<{ certas: number; total: number }>({ certas: 0, total: 0 });
  const [chave, setChave] = useState(0);
  return (
    <Pagina
      titulo="Cartão de questão"
      resumo="A peça central dos 3 apps de estudo (ENEM, concurso e flashcards). Marca pelo teclado (A–E ou 1–5), confirma com Enter, e a correção diz em texto qual era a certa, não só em verde e vermelho."
      componentes={["CartaoQuestao"]}
      criterios={["U11", "U14", "U17"]}
      uso={`<CartaoQuestao cabecalho="ENEM 2024 · Matemática · Questão 152"
  enunciado={<Markdown>{q.enunciado}</Markdown>}
  alternativas={q.alternativas} correta={q.gabarito}
  explicacao={q.comentario}
  onResponder={(letra, acertou) => registrar(q.id, letra, acertou)} />`}
    >
      <div className="max-w-2xl">
        <CartaoQuestao
          key={chave}
          cabecalho="Exemplo · Hidráulica · Questão 1"
          enunciado="Uma rede de esgoto com DN 150 opera com lâmina y/D = 0,75. Pela NBR 9649, qual é a lâmina máxima admitida para a vazão final de projeto?"
          alternativas={[
            { letra: "A", texto: "0,50" },
            { letra: "B", texto: "0,60" },
            { letra: "C", texto: "0,75" },
            { letra: "D", texto: "0,85" },
            { letra: "E", texto: "1,00 (seção plena)" },
          ]}
          correta="C"
          explicacao="A NBR 9649 limita y/D a 0,75 para a vazão final, garantindo ventilação do coletor."
          onResponder={(_, ok) => setPlacar((p) => ({ certas: p.certas + (ok ? 1 : 0), total: p.total + 1 }))}
        />
        <div className="mt-3 flex items-center justify-between text-[12px] text-texto-2">
          <span>
            Placar: {placar.certas} de {placar.total}
          </span>
          <Botao onClick={() => setChave((k) => k + 1)}>Responder de novo</Botao>
        </div>
      </div>
    </Pagina>
  );
}

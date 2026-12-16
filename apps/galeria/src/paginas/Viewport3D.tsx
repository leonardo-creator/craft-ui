import { useRef, useState } from "react";
import { Icone, type Eixo, type ModeloBarras, type NomeIcone, type Vec3 } from "@craft/ui";
import {
  Viewport3D,
  posicaoEntidade3D,
  type Entidade3DHidraulica,
  type GizmoTipo,
} from "@craft/ui/viewport";
import { type PropsPagina } from "../rotas";
import { BlocoDemo, CabecalhoPagina } from "../vitrine";

const v3 = (x: number, y: number, z: number): Vec3 => [x, y, z];

const MODELO_VAZIO: ModeloBarras = { nos: [], barras: [] };

const CENA_INICIAL: Entidade3DHidraulica[] = [
  { id: "r01", tipo: "reservatorio", nome: "R-01", posicao: v3(-5, 0, 0), raio: 1.2, altura: 2.8, nivelAgua: 0.76 },
  { id: "b01", tipo: "bomba", nome: "B-01", posicao: v3(-1.6, 0, 0), escala: 1 },
  { id: "v01", tipo: "valvula", nome: "V-01", posicao: v3(2.2, 0, 0.7), escala: 1 },
  { id: "n01", tipo: "no", nome: "J-01", posicao: v3(5.2, 0, 0.7), raio: 0.2 },
  { id: "n02", tipo: "no", nome: "J-02", posicao: v3(5.2, 3.2, 0.7), raio: 0.18 },
  { id: "n03", tipo: "no", nome: "J-03", posicao: v3(5.2, -3.2, 0.7), raio: 0.18 },
  { id: "t01", tipo: "tanque", nome: "T-01", posicao: v3(8.6, 3.2, 0), forma: "cilindrico", raio: 1, altura: 2.4, nivelAgua: 0.55 },
  { id: "p01", tipo: "tubulacao", nome: "R-01 → B-01", de: v3(-3.8, 0, 0.85), para: v3(-2.45, 0, 0.85), diametro: 0.32, cor: "#94a3b8" },
  { id: "p02", tipo: "tubulacao", nome: "B-01 → V-01", de: v3(-0.75, 0, 0.85), para: v3(1.92, 0, 0.7), diametro: 0.28, cor: "#60a5fa" },
  { id: "p03", tipo: "tubulacao", nome: "V-01 → J-01", de: v3(2.48, 0, 0.7), para: v3(5.2, 0, 0.7), diametro: 0.24, cor: "#38bdf8" },
  { id: "p04", tipo: "tubulacao", nome: "J-01 → J-02", de: v3(5.2, 0, 0.7), para: v3(5.2, 3.2, 0.7), diametro: 0.2, cor: "#38bdf8" },
  { id: "p05", tipo: "tubulacao", nome: "J-01 → J-03", de: v3(5.2, 0, 0.7), para: v3(5.2, -3.2, 0.7), diametro: 0.2, cor: "#38bdf8" },
  { id: "p06", tipo: "tubulacao", nome: "J-02 → T-01", de: v3(5.2, 3.2, 0.7), para: v3(7.6, 3.2, 0.7), diametro: 0.18, cor: "#60a5fa" },
];

const NOME_TIPO: Record<Entidade3DHidraulica["tipo"], string> = {
  reservatorio: "Reservatório",
  bomba: "Bomba",
  valvula: "Válvula",
  no: "Nó",
  tanque: "Tanque",
  tubulacao: "Tubulação",
};

const ICONE_TIPO: Record<Entidade3DHidraulica["tipo"], NomeIcone> = {
  reservatorio: "agua",
  bomba: "girar",
  valvula: "dividir",
  no: "no",
  tanque: "agua",
  tubulacao: "tubo",
};

function moverEntidade3D(entidade: Entidade3DHidraulica, ponto: Vec3, gizmo: GizmoTipo): Entidade3DHidraulica {
  if (gizmo === "rotacionar") {
    if (entidade.tipo === "bomba" || entidade.tipo === "valvula") {
      const angulo = Math.atan2(ponto[1] - entidade.posicao[1], ponto[0] - entidade.posicao[0]);
      const rotacao = entidade.rotacao ?? v3(0, 0, 0);
      const nova: Vec3 = [rotacao[0], rotacao[1], angulo];
      return { ...entidade, rotacao: nova };
    }
    return entidade;
  }
  if (entidade.tipo === "tubulacao") {
    const meio = posicaoEntidade3D(entidade);
    const dx = ponto[0] - meio[0];
    const dy = ponto[1] - meio[1];
    const dz = ponto[2] - meio[2];
    const de: Vec3 = [entidade.de[0] + dx, entidade.de[1] + dy, entidade.de[2] + dz];
    const para: Vec3 = [entidade.para[0] + dx, entidade.para[1] + dy, entidade.para[2] + dz];
    return { ...entidade, de, para };
  }
  return { ...entidade, posicao: ponto };
}

const fmt = (v: number) => v.toFixed(2).replace(".", ",");

const CODIGO_VIEWPORT = `import { Viewport3D, CenaHidraulica3D } from "@craft/ui/viewport";

<Viewport3D
  modelo={{ nos: [], barras: [] }}
  cenaHidraulica={cena}
  selecionadoId={selecionadoId}
  onSelecionarEntidade={setSelecionadoId}
  onMove3D={({ id, ponto, gizmo }) => moverNoGizmo(id, ponto, gizmo)}
  onPlace3D={(ponto) => inserirNo(ponto)}
  onConnect3D={({ origem, destino }) => ligar(origem, destino)}
  tema={tema}
  ferramenta="selecionar"
  trava={trava}
  onTrava={setTrava}
/>
// barra embutida: Visualizar ↔ Editar 3D · XY/XZ/YZ · Transladar/Rotacionar
// iluminação PBR, sombras suaves, ViewCube e GradeAdaptativa inclusos`;

export function Viewport3DPag({ tema }: PropsPagina) {
  const [cena, setCena] = useState<Entidade3DHidraulica[]>(() => CENA_INICIAL);
  const [selecionadoId, setSelecionadoId] = useState<string | null>("b01");
  const [trava, setTrava] = useState<Eixo | null>(null);
  const [versao, setVersao] = useState(0);
  const seq = useRef(1);

  function aoMove3D({ id, ponto, gizmo }: { id: string | null; ponto: Vec3; gizmo: GizmoTipo }) {
    if (!id) return;
    setCena((atual) => atual.map((entidade) => (entidade.id === id ? moverEntidade3D(entidade, ponto, gizmo) : entidade)));
  }

  function aoPlace3D(ponto: Vec3) {
    const n = seq.current++;
    const id = `c-${n}`;
    const novo: Entidade3DHidraulica = { id, tipo: "no", nome: `J-${100 + n}`, posicao: ponto, raio: 0.18 };
    setCena((atual) => [...atual, novo]);
    setSelecionadoId(id);
  }

  function aoConnect3D({ origem, destino }: { origem: Vec3; destino: Vec3 }) {
    const n = seq.current++;
    const id = `p-${n}`;
    const tubo: Entidade3DHidraulica = {
      id,
      tipo: "tubulacao",
      nome: `Ligação ${100 + n}`,
      de: origem,
      para: destino,
      diametro: 0.16,
      cor: "#38bdf8",
    };
    setCena((atual) => [...atual, tubo]);
    setSelecionadoId(id);
  }

  function reiniciar() {
    seq.current = 1;
    setCena(CENA_INICIAL);
    setSelecionadoId("b01");
    setTrava(null);
    setVersao((v) => v + 1);
  }

  const selecionado = cena.find((e) => e.id === selecionadoId) ?? null;
  const posicao = selecionado ? posicaoEntidade3D(selecionado) : null;

  return (
    <article className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
      <CabecalhoPagina
        sobretitulo="Engenharia · Viewport 3D"
        titulo="Cena hidráulica 3D com edição"
        resumo="Playground vivo com Viewport3D + CenaHidraulica3D: iluminação PBR, sombras suaves, ViewCube, grade adaptativa e barra embutida para alternar Visualizar ↔ Editar 3D em um clique, trocar o plano de trabalho XY/XZ/YZ e usar os gizmos de translação e rotação."
      />

      <div className="mt-8">
        <BlocoDemo
          titulo="Playground 3D"
          descricao="Selecione uma peça pela cena ou pela lista. No modo Editar 3D, clique no plano para adicionar um nó, Shift+clique cria uma conexão a partir da peça selecionada, arraste as setas/arcos do gizmo e use X/Y/Z para travar um eixo."
          codigo={CODIGO_VIEWPORT}
          previewClassName=""
        >
          <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_268px]">
            <div className="palco-3d relative min-w-0">
              <div className="h-[440px] w-full overflow-hidden sm:h-[540px]">
                <Viewport3D
                  key={versao}
                  modelo={MODELO_VAZIO}
                  cenaHidraulica={cena}
                  selecionadoId={selecionadoId}
                  onSelecionarEntidade={setSelecionadoId}
                  onMove3D={aoMove3D}
                  onPlace3D={aoPlace3D}
                  onConnect3D={aoConnect3D}
                  tema={tema}
                  ferramenta="selecionar"
                  trava={trava}
                  onTrava={setTrava}
                />
              </div>
            </div>

            <aside className="flex min-w-0 flex-col border-t border-linha bg-painel lg:border-l lg:border-t-0">
              <div className="flex items-center justify-between gap-2 border-b border-linha px-3 py-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">
                  Cena hidráulica · {cena.length}
                </span>
                <button
                  type="button"
                  onClick={reiniciar}
                  className="h-6 border border-linha-forte bg-painel px-2 text-[11px] text-texto-2 hover:border-acento hover:text-acento"
                >
                  Reiniciar
                </button>
              </div>

              <ul className="max-h-[230px] overflow-auto py-1 lg:max-h-none lg:min-h-0 lg:flex-1">
                {cena.map((e) => {
                  const ativo = e.id === selecionadoId;
                  return (
                    <li key={e.id}>
                      <button
                        type="button"
                        onClick={() => setSelecionadoId(e.id)}
                        className={`flex w-full items-center gap-2 border-l-2 px-3 py-1.5 text-left text-[11.5px] ${
                          ativo
                            ? "border-acento bg-acento-suave font-semibold text-acento"
                            : "border-transparent text-texto-2 hover:bg-painel-2"
                        }`}
                      >
                        <Icone nome={ICONE_TIPO[e.tipo]} tamanho={14} className={ativo ? "" : "text-texto-3"} />
                        <span className="min-w-0 flex-1 truncate">{e.nome ?? e.id}</span>
                        <span className="font-mono text-[10px] text-texto-3">{e.id}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="border-t border-linha p-3 text-[11.5px]">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-texto-3">Selecionado</div>
                {selecionado ? (
                  <>
                    <div className="mt-1 font-semibold text-texto">{selecionado.nome ?? selecionado.id}</div>
                    <div className="font-mono text-[10.5px] text-texto-3">
                      {NOME_TIPO[selecionado.tipo]} · {selecionado.id}
                    </div>
                    {posicao && (
                      <div className="mt-2 font-mono text-[10.5px] text-texto-2">
                        x {fmt(posicao[0])} · y {fmt(posicao[1])} · z {fmt(posicao[2])}
                      </div>
                    )}
                    {selecionado.tipo === "tubulacao" && (
                      <div className="mt-1 font-mono text-[10px] text-texto-3">
                        DN {Math.round((selecionado.diametro ?? 0.18) * 1000)}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-1 text-texto-3">Clique numa peça na cena ou na lista.</p>
                )}
              </div>

              <p className="border-t border-linha bg-painel-2 px-3 py-2 text-[11px] leading-relaxed text-texto-2">
                Barra no canto superior esquerdo: <strong>Visualizar ↔ Editar 3D</strong>, plano <strong>XY/XZ/YZ</strong> e gizmo{" "}
                <strong>Transladar/Rotacionar</strong>. X/Y/Z travam eixo; Esc cancela.
              </p>
            </aside>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-linha bg-painel px-3 py-1.5 font-mono text-[11px] text-texto-2">
            <span>cena: {cena.length} peças</span>
            <span>seleção: {selecionadoId ?? "—"}</span>
            <span>trava: {trava == null ? "—" : "XYZ"[trava]}</span>
            <span className="ml-auto hidden md:inline">PBR · sombras suaves · ViewCube · GradeAdaptativa</span>
          </div>
        </BlocoDemo>
      </div>
    </article>
  );
}

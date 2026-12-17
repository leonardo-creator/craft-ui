import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BotaoComando } from "../comandos/BotaoComando";
import { ProvedorComandos, type Comando } from "../comandos/registro";
import { Dialogo, podeFecharDialogoComEsc } from "../dialogo/Dialogo";
import { TabelaDados } from "../tabela/TabelaDados";
import { Alternar, Botao, Segmentado, Selecao } from "./Campos";
import { tratarEscEdicao } from "./InputEngenharia";
import { aplicarTema, DENSIDADES, DISCIPLINAS, METADADOS_DISCIPLINAS, PRODUTOS, type AlvoTema, type ModoTema } from "./temas";

const fs = (await import("node:" + "fs")) as { readFileSync: (arquivo: URL, codificacao: string) => string };
const styles = fs.readFileSync(new URL("../styles.css", import.meta.url), "utf8");

function criarAlvo(): AlvoTema {
  return { dataset: {} };
}

function criarEventoEsc() {
  return { preventDefault: vi.fn(), stopPropagation: vi.fn() };
}

function blocoDoSeletor(seletor: string): string {
  const pos = styles.indexOf(seletor);
  if (pos < 0) return "";
  const abre = styles.indexOf("{", pos);
  const fecha = styles.indexOf("}", abre);
  if (abre < 0 || fecha < 0) return "";
  return styles.slice(abre + 1, fecha);
}

describe("aplicarTema", () => {
  const modos: ModoTema[] = ["claro", "escuro"];

  it("aplica modo e disciplina no alvo informado", () => {
    const alvo = criarAlvo();
    aplicarTema({ modo: "claro", disciplina: "krono", alvo });
    expect(alvo.dataset).toEqual({ tema: "claro", disciplina: "krono" });
  });

  it("aplica tema escuro mantendo o dataset no alvo", () => {
    const alvo = criarAlvo();
    aplicarTema({ modo: "escuro", disciplina: "ares", alvo });
    expect(alvo.dataset.tema).toBe("escuro");
    expect(alvo.dataset.disciplina).toBe("ares");
  });

  for (const modo of modos) {
    for (const disciplina of DISCIPLINAS) {
      it(`aplica ${modo} + ${disciplina}`, () => {
        const alvo = criarAlvo();
        aplicarTema({ modo, disciplina, alvo });
        expect(alvo.dataset).toEqual({ tema: modo, disciplina });
      });
    }
  }

  it("remove a disciplina quando undefined", () => {
    const alvo: AlvoTema = { dataset: { tema: "claro", disciplina: "krono" } };
    aplicarTema({ modo: "escuro", disciplina: undefined, alvo });
    expect(alvo.dataset.tema).toBe("escuro");
    expect(alvo.dataset.disciplina).toBeUndefined();
    expect("disciplina" in alvo.dataset).toBe(false);
  });

  it("é seguro quando não há document nem alvo", () => {
    expect(() => aplicarTema({ modo: "claro", disciplina: "krono" })).not.toThrow();
  });

  it("usa document.documentElement quando nenhum alvo é passado", () => {
    const raiz = criarAlvo();
    vi.stubGlobal("document", { documentElement: raiz });
    try {
      aplicarTema({ modo: "escuro", disciplina: "metis" });
    } finally {
      vi.unstubAllGlobals();
    }
    expect(raiz.dataset).toEqual({ tema: "escuro", disciplina: "metis" });
  });

  it("expõe metadados para todas as disciplinas", () => {
    for (const disciplina of DISCIPLINAS) {
      const meta = METADADOS_DISCIPLINAS[disciplina];
      expect(meta.nome.length).toBeGreaterThan(0);
      expect(meta.rotuloCurto.length).toBeGreaterThan(0);
      expect(meta.corClaro).toMatch(/^#[0-9a-f]{6}$/i);
      expect(meta.corEscuro).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe("styles.css v2", () => {
  const tokensPreservados = [
    "fundo",
    "painel",
    "painel-2",
    "area",
    "linha",
    "linha-forte",
    "texto",
    "texto-2",
    "texto-3",
    "acento",
    "acento-suave",
    "acento-borda",
    "sucesso",
    "alerta",
    "erro",
    "erro-suave",
    "contexto",
    "contexto-suave",
    "eixo-x",
    "eixo-y",
    "eixo-z",
    "sombra",
    "grade-fina",
    "grade-forte",
  ];

  it("mantém @source e o seletor de tema escuro", () => {
    expect(styles).toContain('@source "./";');
    expect(styles).toContain(':root[data-tema="escuro"]');
  });

  it("preserva todos os tokens --cr-* existentes", () => {
    for (const token of tokensPreservados) {
      expect(styles).toContain(`--cr-${token}:`);
    }
  });

  it("usa tabular-nums para números", () => {
    expect(styles).toContain("font-variant-numeric: tabular-nums");
  });

  it("define presets claros e escuros para as 7 disciplinas", () => {
    for (const disciplina of DISCIPLINAS) {
      expect(styles).toContain(`:root[data-disciplina="${disciplina}"]`);
      expect(styles).toContain(`:root[data-tema="escuro"][data-disciplina="${disciplina}"]`);

      const claro = blocoDoSeletor(`:root[data-disciplina="${disciplina}"]`);
      expect(claro).toContain("--cr-acento:");
      expect(claro).toContain("--cr-acento-suave:");
      expect(claro).toContain("--cr-acento-borda:");
      expect(claro).toContain("--cr-ribbon:");

      const escuro = blocoDoSeletor(`:root[data-tema="escuro"][data-disciplina="${disciplina}"]`);
      expect(escuro).toContain("--cr-acento:");
      expect(escuro).toContain("--cr-acento-suave:");
      expect(escuro).toContain("--cr-acento-borda:");
      expect(escuro).toContain("--cr-ribbon:");
    }
  });
});

describe("Comando.testid e BotaoComando", () => {
  it("tipa testid como opcional em Comando", () => {
    const comTestid = { id: "salvar", rotulo: "Salvar", executar: () => {}, testid: "ribbon-salvar" } satisfies Comando;
    const semTestid: Comando = { id: "fechar", rotulo: "Fechar", executar: () => {} };
    expect(comTestid.testid).toBe("ribbon-salvar");
    expect(semTestid.testid).toBeUndefined();
  });

  it("repassa data-testid no BotaoComando", () => {
    const comando: Comando = { id: "salvar", rotulo: "Salvar", testid: "ribbon-salvar", executar: () => {} };
    const html = renderToStaticMarkup(
      createElement(ProvedorComandos, {
        comandos: [comando],
        children: createElement(BotaoComando, { id: "salvar" }),
      }),
    );
    expect(html).toContain('data-comando="salvar"');
    expect(html).toContain('data-testid="ribbon-salvar"');
  });

  it("usa o id do comando como fallback de data-testid quando não definido (contrato L02)", () => {
    const comando: Comando = { id: "abrir", rotulo: "Abrir", executar: () => {} };
    const html = renderToStaticMarkup(
      createElement(ProvedorComandos, {
        comandos: [comando],
        children: createElement(BotaoComando, { id: "abrir" }),
      }),
    );
    expect(html).toContain('data-testid="abrir"');
  });
});

describe("data-testid em Campos, Dialogo e TabelaDados", () => {
  it("repassa em Selecao, Alternar, Segmentado e Botao", () => {
    const selecao = renderToStaticMarkup(
      createElement(Selecao, { opcoes: [{ valor: "a", rotulo: "A" }], "data-testid": "sel-a" }),
    );
    expect(selecao).toContain('data-testid="sel-a"');

    const alternar = renderToStaticMarkup(
      createElement(Alternar, { marcado: true, onChange: () => {}, "data-testid": "alt-a" }),
    );
    expect(alternar).toContain('data-testid="alt-a"');

    const segmentado = renderToStaticMarkup(
      createElement(Segmentado, {
        valor: "x",
        opcoes: [{ valor: "x", rotulo: "X" }],
        onChange: () => {},
        "data-testid": "seg-a",
      }),
    );
    expect(segmentado).toContain('data-testid="seg-a"');

    const botao = renderToStaticMarkup(createElement(Botao, { "data-testid": "btn-a", children: "Ok" }));
    expect(botao).toContain('data-testid="btn-a"');
  });

  it("repassa em Dialogo", () => {
    const html = renderToStaticMarkup(
      createElement(Dialogo, {
        aberto: true,
        titulo: "Teste",
        onFechar: () => {},
        "data-testid": "dlg-a",
        children: "Conteúdo",
      }),
    );
    expect(html).toContain('data-testid="dlg-a"');
  });

  it("repassa em TabelaDados", () => {
    const html = renderToStaticMarkup(
      createElement(TabelaDados, {
        colunas: [{ id: "id", titulo: "ID" }],
        linhas: [{ id: 1 }],
        "data-testid": "tabela-a",
      }),
    );
    expect(html).toContain('data-testid="tabela-a"');
  });
});

describe("guarda de Esc em edição", () => {
  it("consome o Esc quando o texto está sujo", () => {
    const evento = criarEventoEsc();
    const editado = tratarEscEdicao(evento, { texto: "2,5", valorOriginal: "1", erro: null });
    expect(editado).toBe(true);
    expect(evento.preventDefault).toHaveBeenCalledTimes(1);
    expect(evento.stopPropagation).toHaveBeenCalledTimes(1);
  });

  it("consome o Esc quando há erro pendente", () => {
    const evento = criarEventoEsc();
    const editado = tratarEscEdicao(evento, { texto: "1", valorOriginal: "1", erro: "Inválido" });
    expect(editado).toBe(true);
    expect(evento.stopPropagation).toHaveBeenCalledTimes(1);
  });

  it("não consome Esc limpo, permitindo fechar o diálogo no segundo Esc", () => {
    const evento = criarEventoEsc();
    const editado = tratarEscEdicao(evento, { texto: "1", valorOriginal: "1", erro: null });
    expect(editado).toBe(false);
    expect(evento.preventDefault).not.toHaveBeenCalled();
    expect(evento.stopPropagation).not.toHaveBeenCalled();
  });

  it("o diálogo respeita Esc já consumido por um campo", () => {
    expect(podeFecharDialogoComEsc({ defaultPrevented: true })).toBe(false);
    expect(podeFecharDialogoComEsc({ defaultPrevented: false })).toBe(true);
  });
});

describe("aplicarTema — produto, densidade e motion", () => {
  for (const produto of PRODUTOS) {
    it(`aplica produto ${produto}`, () => {
      const alvo = criarAlvo();
      aplicarTema({ produto, alvo });
      expect(alvo.dataset.produto).toBe(produto);
    });
  }

  for (const densidade of DENSIDADES) {
    it(`aplica densidade ${densidade}`, () => {
      const alvo = criarAlvo();
      aplicarTema({ densidade, alvo });
      expect(alvo.dataset.densidade).toBe(densidade);
    });
  }

  it("aplica motion normal e reduzido", () => {
    const alvo = criarAlvo();
    aplicarTema({ motion: "normal", alvo });
    expect(alvo.dataset.motion).toBe("normal");
    aplicarTema({ motion: "reduzido", alvo });
    expect(alvo.dataset.motion).toBe("reduzido");
  });

  it("preserva produto, densidade e motion quando não são informados", () => {
    const alvo: AlvoTema = { dataset: { tema: "claro", produto: "indigo", densidade: "editorial", motion: "normal" } };
    aplicarTema({ modo: "escuro", alvo });
    expect(alvo.dataset).toEqual({ tema: "escuro", produto: "indigo", densidade: "editorial", motion: "normal" });
  });

  it("remove produto, densidade e motion quando null", () => {
    const alvo: AlvoTema = { dataset: { tema: "claro", produto: "ambar", densidade: "compacta", motion: "reduzido" } };
    aplicarTema({ produto: null, densidade: null, motion: null, alvo });
    expect(alvo.dataset).toEqual({ tema: "claro" });
    expect("produto" in alvo.dataset).toBe(false);
    expect("densidade" in alvo.dataset).toBe(false);
    expect("motion" in alvo.dataset).toBe(false);
  });
});
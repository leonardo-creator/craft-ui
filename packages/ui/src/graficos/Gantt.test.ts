// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import {
  criarEstadoInteracaoGantt,
  Gantt,
  reduzirInteracaoGantt,
  type AlvoConexaoGantt,
  type EstadoInteracaoGantt,
  type EventoInteracaoGantt,
  type LadoGantt,
  type MotivoCancelamentoGantt,
  type TarefaGantt,
  type TipoDependenciaGantt,
} from "./Gantt";

afterEach(cleanup);

function iniciarMover(inicio = 2, duracao = 4, x = 100, pxDia = 10): EventoInteracaoGantt {
  return { tipo: "iniciar", modo: "mover", id: "a", inicio, duracao, x, pxDia };
}

function iniciarRedimensionar(borda: LadoGantt, inicio = 2, duracao = 3, x = 100, pxDia = 10): EventoInteracaoGantt {
  return { tipo: "iniciar", modo: "redimensionar", id: "b", borda, inicio, duracao, x, pxDia };
}

function iniciarConexao(origemId: string, origemLado: LadoGantt): EventoInteracaoGantt {
  return { tipo: "iniciar", modo: "conectar", origemId, origemLado, x: 0, y: 0 };
}

describe("Gantt — máquina de estado de interação", () => {
  it("mover: só emite efeito 'alterar' no soltar e compara com a geometria original", () => {
    const iniciado = reduzirInteracaoGantt(criarEstadoInteracaoGantt(), iniciarMover());
    expect(iniciado.efeitos).toEqual([]);
    expect(iniciado.estado.modo).toBe("mover");

    const movido = reduzirInteracaoGantt(iniciado.estado, { tipo: "mover", x: 126 });
    expect(movido.efeitos).toEqual([]);
    expect(movido.estado.modo).toBe("mover");
    expect(movido.estado.inicio).toBe(5);
    expect(movido.estado.duracao).toBe(4);

    const voltou = reduzirInteracaoGantt(movido.estado, { tipo: "soltar", x: 101 });
    expect(voltou.estado).toEqual(criarEstadoInteracaoGantt());
    expect(voltou.efeitos).toEqual([]);

    const soltado = reduzirInteracaoGantt(movido.estado, { tipo: "soltar", x: 135 });
    expect(soltado.estado).toEqual(criarEstadoInteracaoGantt());
    expect(soltado.efeitos).toEqual([{ tipo: "alterar", id: "a", inicio: 6, duracao: 4 }]);
  });

  it("redimensionar: borda direita e esquerda respeitam a duração mínima de 1 dia", () => {
    const direita = reduzirInteracaoGantt(criarEstadoInteracaoGantt(), iniciarRedimensionar("T"));
    expect(direita.efeitos).toEqual([]);

    const encolheu = reduzirInteracaoGantt(direita.estado, { tipo: "mover", x: 20 });
    expect(encolheu.estado.inicio).toBe(2);
    expect(encolheu.estado.duracao).toBe(1);
    expect(encolheu.efeitos).toEqual([]);

    const soltouDireita = reduzirInteracaoGantt(encolheu.estado, { tipo: "soltar", x: 20 });
    expect(soltouDireita.estado).toEqual(criarEstadoInteracaoGantt());
    expect(soltouDireita.efeitos).toEqual([{ tipo: "alterar", id: "b", inicio: 2, duracao: 1 }]);

    const esquerda = reduzirInteracaoGantt(criarEstadoInteracaoGantt(), iniciarRedimensionar("I"));
    expect(esquerda.efeitos).toEqual([]);

    const avancou = reduzirInteracaoGantt(esquerda.estado, { tipo: "mover", x: 140 });
    expect(avancou.estado.inicio).toBe(4);
    expect(avancou.estado.duracao).toBe(1);
    expect(avancou.efeitos).toEqual([]);

    const esticou = reduzirInteracaoGantt(avancou.estado, { tipo: "mover", x: 70 });
    expect(esticou.estado.inicio).toBe(-1);
    expect(esticou.estado.duracao).toBe(6);
    expect(esticou.efeitos).toEqual([]);

    const soltouEsquerda = reduzirInteracaoGantt(esticou.estado, { tipo: "soltar", x: 70 });
    expect(soltouEsquerda.estado).toEqual(criarEstadoInteracaoGantt());
    expect(soltouEsquerda.efeitos).toEqual([{ tipo: "alterar", id: "b", inicio: -1, duracao: 6 }]);

    const semMudanca = reduzirInteracaoGantt(esquerda.estado, { tipo: "soltar", x: 104 });
    expect(semMudanca.estado).toEqual(criarEstadoInteracaoGantt());
    expect(semMudanca.efeitos).toEqual([]);
  });

  it("conectar: deduz TI/II/TT/IT pelas bordas e bloqueia auto-ligação", () => {
    const casos: [LadoGantt, LadoGantt, TipoDependenciaGantt][] = [
      ["T", "I", "TI"],
      ["I", "I", "II"],
      ["T", "T", "TT"],
      ["I", "T", "IT"],
    ];
    for (const [origemLado, destinoLado, esperado] of casos) {
      const inicio = reduzirInteracaoGantt(criarEstadoInteracaoGantt(), iniciarConexao("a", origemLado));
      expect(inicio.efeitos).toEqual([]);
      const alvo: AlvoConexaoGantt = { destinoId: "b", destinoLado };
      const movido = reduzirInteracaoGantt(inicio.estado, { tipo: "mover", x: 40, y: 20, alvo });
      expect(movido.efeitos).toEqual([]);
      expect(movido.estado.destinoId).toBe("b");
      expect(movido.estado.tipoDependencia).toBe(esperado);

      const soltado = reduzirInteracaoGantt(movido.estado, { tipo: "soltar", x: 40, y: 20, alvo });
      expect(soltado.estado).toEqual(criarEstadoInteracaoGantt());
      expect(soltado.efeitos).toEqual([{ tipo: "conectar", origemId: "a", destinoId: "b", tipoDependencia: esperado }]);
    }

    const inicioSelf = reduzirInteracaoGantt(criarEstadoInteracaoGantt(), iniciarConexao("a", "T"));
    const sobreSi = reduzirInteracaoGantt(inicioSelf.estado, {
      tipo: "mover",
      x: 10,
      y: 10,
      alvo: { destinoId: "a", destinoLado: "I" },
    });
    expect(sobreSi.estado.destinoId).toBeNull();
    expect(sobreSi.estado.tipoDependencia).toBeNull();
    expect(sobreSi.efeitos).toEqual([]);

    const soltarSi = reduzirInteracaoGantt(sobreSi.estado, {
      tipo: "soltar",
      x: 10,
      y: 10,
      alvo: { destinoId: "a", destinoLado: "I" },
    });
    expect(soltarSi.estado).toEqual(criarEstadoInteracaoGantt());
    expect(soltarSi.efeitos).toEqual([]);
  });

  it("cancelamento com esc/pointercancel/blur limpa o estado e não emite efeitos", () => {
    const cenarios: {
      nome: string;
      iniciar: EventoInteracaoGantt;
      mover: EventoInteracaoGantt;
      ativo: (estado: EstadoInteracaoGantt) => boolean;
    }[] = [
      {
        nome: "mover",
        iniciar: iniciarMover(),
        mover: { tipo: "mover", x: 150 },
        ativo: (estado) => estado.inicio !== estado.inicioOriginal,
      },
      {
        nome: "redimensionar",
        iniciar: iniciarRedimensionar("T"),
        mover: { tipo: "mover", x: 150 },
        ativo: (estado) => estado.duracao !== estado.duracaoOriginal,
      },
      {
        nome: "conectar",
        iniciar: iniciarConexao("a", "T"),
        mover: { tipo: "mover", x: 10, y: 20, alvo: { destinoId: "b", destinoLado: "I" } },
        ativo: (estado) => estado.destinoId === "b" && estado.tipoDependencia === "TI",
      },
    ];
    const motivos: MotivoCancelamentoGantt[] = ["esc", "pointercancel", "blur"];

    for (const cenario of cenarios) {
      for (const motivo of motivos) {
        const iniciado = reduzirInteracaoGantt(criarEstadoInteracaoGantt(), cenario.iniciar);
        const movido = reduzirInteracaoGantt(iniciado.estado, cenario.mover);
        expect(cenario.ativo(movido.estado)).toBe(true);

        const cancelado = reduzirInteracaoGantt(movido.estado, { tipo: "cancelar", motivo });
        expect(cancelado.estado).toEqual(criarEstadoInteracaoGantt());
        expect(cancelado.efeitos).toEqual([]);

        const depois = reduzirInteracaoGantt(cancelado.estado, { tipo: "soltar", x: 150, y: 20 });
        expect(depois.efeitos).toEqual([]);
      }
    }
  });
});

const TAREFAS: TarefaGantt[] = [
  { id: "a", nome: "A", inicio: 0, duracao: 3 },
  { id: "b", nome: "B", inicio: 5, duracao: 2 },
  { id: "c", nome: "C", inicio: 1, duracao: 4, predecessoras: ["a"] },
];

describe("Gantt — integração da interface", () => {
  it("mover a barra só chama onAlterar no pointerup", () => {
    const onAlterar = vi.fn();
    const { container } = render(createElement(Gantt, { inicio: "2026-01-05", tarefas: TAREFAS, onAlterar }));
    const barra = container.querySelector("[data-craft-gantt-barra='a']") as Element;
    expect(barra).toBeTruthy();

    fireEvent.pointerDown(barra, { clientX: 300, clientY: 55, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 300 + 14 * 2, clientY: 55, pointerId: 1 });
    expect(onAlterar).not.toHaveBeenCalled();

    fireEvent.pointerUp(window, { clientX: 300 + 14 * 2, clientY: 55, pointerId: 1 });
    expect(onAlterar).toHaveBeenCalledTimes(1);
    expect(onAlterar).toHaveBeenCalledWith("a", 2, 3);
  });

  it("redimensionar pelos handles direito e esquerdo limita a duração a 1 dia", () => {
    const onAlterar = vi.fn();
    const { container } = render(createElement(Gantt, { inicio: "2026-01-05", tarefas: TAREFAS, onAlterar }));
    const alca = container.querySelector("[data-craft-gantt-redimensionar='a:T']") as Element;
    expect(alca).toBeTruthy();

    fireEvent.pointerDown(alca, { clientX: 500, clientY: 55, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 100, clientY: 55, pointerId: 1 });
    expect(onAlterar).not.toHaveBeenCalled();

    fireEvent.pointerUp(window, { clientX: 100, clientY: 55, pointerId: 1 });
    expect(onAlterar).toHaveBeenCalledTimes(1);
    expect(onAlterar).toHaveBeenCalledWith("a", 0, 1);

    const alcaEsq = container.querySelector("[data-craft-gantt-redimensionar='a:I']") as Element;
    expect(alcaEsq).toBeTruthy();
    fireEvent.pointerDown(alcaEsq, { clientX: 200, clientY: 55, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 200 - 14 * 2, clientY: 55, pointerId: 1 });
    fireEvent.pointerUp(window, { clientX: 200 - 14 * 2, clientY: 55, pointerId: 1 });
    expect(onAlterar).toHaveBeenCalledTimes(2);
    expect(onAlterar).toHaveBeenLastCalledWith("a", -2, 5);
  });

  it("drag-to-link mostra preview tracejado, deduz o tipo ao soltar e bloqueia auto-ligação", () => {
    const onConectar = vi.fn();
    const { container } = render(createElement(Gantt, { inicio: "2026-01-05", tarefas: TAREFAS, onConectar }));
    expect(container.querySelectorAll("[data-craft-gantt-alca]").length).toBe(TAREFAS.length * 2);

    const alcaA = container.querySelector("[data-craft-gantt-alca='a:T']") as Element;
    expect(alcaA).toBeTruthy();
    fireEvent.pointerDown(alcaA, { clientX: 84, clientY: 55, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 112, clientY: 81, pointerId: 1 });

    const preview = container.querySelector("[data-craft-gantt-preview='conectar']");
    expect(preview).toBeTruthy();
    expect(preview?.querySelector("line")?.getAttribute("stroke-dasharray")).toBe("4 3");
    expect(onConectar).not.toHaveBeenCalled();

    fireEvent.pointerUp(window, { clientX: 112, clientY: 81, pointerId: 1 });
    expect(onConectar).toHaveBeenCalledTimes(1);
    expect(onConectar).toHaveBeenCalledWith("a", "b", "TI");
    expect(container.querySelector("[data-craft-gantt-preview='conectar']")).toBeNull();

    fireEvent.pointerDown(alcaA, { clientX: 84, clientY: 55, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 84, clientY: 55, pointerId: 1 });
    fireEvent.pointerUp(window, { clientX: 84, clientY: 55, pointerId: 1 });
    expect(onConectar).toHaveBeenCalledTimes(1);
  });

  it("Esc, pointercancel e blur cancelam arraste e ligação sem emitir callbacks", () => {
    const cancelamentos: { disparar: () => void }[] = [
      { disparar: () => fireEvent.keyDown(window, { key: "Escape" }) },
      { disparar: () => fireEvent.pointerCancel(window) },
      { disparar: () => fireEvent.blur(window) },
    ];

    for (const cancelamento of cancelamentos) {
      const onAlterar = vi.fn();
      const onConectar = vi.fn();
      const { container, unmount } = render(
        createElement(Gantt, { inicio: "2026-01-05", tarefas: TAREFAS, onAlterar, onConectar }),
      );

      const barra = container.querySelector("[data-craft-gantt-barra='a']") as Element;
      fireEvent.pointerDown(barra, { clientX: 300, clientY: 55, pointerId: 1 });
      fireEvent.pointerMove(window, { clientX: 328, clientY: 55, pointerId: 1 });
      cancelamento.disparar();
      fireEvent.pointerUp(window, { clientX: 328, clientY: 55, pointerId: 1 });
      expect(onAlterar).not.toHaveBeenCalled();

      const alca = container.querySelector("[data-craft-gantt-alca='a:T']") as Element;
      fireEvent.pointerDown(alca, { clientX: 84, clientY: 55, pointerId: 1 });
      fireEvent.pointerMove(window, { clientX: 112, clientY: 81, pointerId: 1 });
      expect(container.querySelector("[data-craft-gantt-preview='conectar']")).toBeTruthy();
      cancelamento.disparar();
      expect(container.querySelector("[data-craft-gantt-preview='conectar']")).toBeNull();
      fireEvent.pointerUp(window, { clientX: 112, clientY: 81, pointerId: 1 });
      expect(onConectar).not.toHaveBeenCalled();

      unmount();
    }
  });

  it("clicar na seta de dependência chama onDesconectar", () => {
    const onDesconectar = vi.fn();
    const { container } = render(createElement(Gantt, { inicio: "2026-01-05", tarefas: TAREFAS, onDesconectar }));
    const dependencia = container.querySelector("[data-craft-gantt-dependencia='a>c']") as Element;
    expect(dependencia).toBeTruthy();
    fireEvent.click(dependencia);
    expect(onDesconectar).toHaveBeenCalledWith("a", "c");
  });
});

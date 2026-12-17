// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ProvedorComandos, type Comando } from "./registro";
import { Ribbon, registrarFechamentoSubmenu, type GuiaRibbon } from "./Ribbon";

const cmd = (id: string, icone?: Comando["icone"]): Comando => ({ id, rotulo: id.toUpperCase(), icone, executar: vi.fn() });

const comandos = [
  cmd("sapata", "fundacao"),
  cmd("estaca", "estaca"),
  cmd("bloco", "bloco"),
  cmd("tubulao", "tubulao"),
  cmd("radier", "radier"),
  cmd("calce"),
  cmd("pilar", "pilarSolido"),
];

const guias: GuiaRibbon[] = [
  {
    id: "lancamento",
    rotulo: "LANÇAMENTO",
    grupos: [{ rotulo: "Fundações", comandos: ["sapata"], pequenos: ["estaca", "bloco", "tubulao", "radier", "calce"] }],
  },
  { id: "modelo", rotulo: "MODELO", grupos: [{ rotulo: "Pilares", comandos: ["pilar"] }] },
];

function montar(props: Partial<Parameters<typeof Ribbon>[0]> = {}) {
  localStorage.clear();
  return render(
    <ProvedorComandos comandos={comandos}>
      <Ribbon id="teste" guias={guias} prefixoTestid="rb" prefixoTestidGuia="guia" {...props} />
    </ProvedorComandos>,
  );
}

afterEach(cleanup);

describe("Ribbon com botões grandes e pequenos", () => {
  it("empilha os pequenos em colunas de 3 linhas depois dos grandes", () => {
    montar();
    const grupo = document.querySelector('[data-grupo-ribbon="Fundações"]')!;
    const linha = grupo.firstElementChild!;
    // 1 grande + 2 colunas (3 + 2)
    expect(linha.children.length).toBe(3);
    expect(linha.children[1].querySelectorAll("button[data-comando]").length).toBe(3);
    expect(linha.children[2].querySelectorAll("button[data-comando]").length).toBe(2);
    expect(screen.getByTestId("rb-calce")).toBeTruthy();
  });

  it("dá testid às guias e troca de guia avisando o app", () => {
    const aoTrocarGuia = vi.fn();
    montar({ aoTrocarGuia });
    expect(screen.getByTestId("guia-lancamento").getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByTestId("guia-modelo"));
    expect(aoTrocarGuia).toHaveBeenCalledWith("modelo");
    expect(screen.getByTestId("rb-pilar")).toBeTruthy();
  });

  it("segue a guia controlada pelo app", () => {
    montar({ guia: "modelo" });
    expect(screen.getByTestId("guia-modelo").getAttribute("aria-selected")).toBe("true");
  });

  it("pinta os ícones pela família e preenche as peças sólidas", () => {
    montar();
    const svg = screen.getByTestId("rb-sapata").querySelector('svg[data-icone="fundacao"]')!;
    expect(svg.getAttribute("stroke")).toBe("#b45309");
    expect(svg.querySelectorAll("path").length).toBe(2);
    const semCor = screen.getByTestId("rb-calce").querySelector("svg");
    expect(semCor).toBeNull();
  });

  it("sem cor quando colorido=false", () => {
    montar({ colorido: false });
    const svg = screen.getByTestId("rb-sapata").querySelector("svg")!;
    expect(svg.getAttribute("stroke")).toBe("currentColor");
  });
});

describe("Ribbon submenu (#153)", () => {
  const guiasComSubmenu: GuiaRibbon[] = [
    {
      id: "lancamento",
      rotulo: "LANÇAMENTO",
      grupos: [
        {
          rotulo: "Fundações",
          comandos: ["sapata"],
          submenu: {
            sapata: [
              { id: "sapata-banheiro", rotulo: "Banheiro", executar: vi.fn() },
              { id: "sapata-cozinha", rotulo: "Cozinha", executar: vi.fn() },
            ],
          },
        },
      ],
    },
  ];

  function montarSubmenu() {
    localStorage.clear();
    return render(
      <ProvedorComandos comandos={comandos}>
        <Ribbon id="teste" guias={guiasComSubmenu} prefixoTestid="rb" prefixoTestidGuia="guia" />
      </ProvedorComandos>,
    );
  }

  it("fecha o submenu com Escape e com clique fora", () => {
    montarSubmenu();
    fireEvent.click(screen.getByTestId("rb-sapata-mais"));
    expect(screen.getByTestId("rb-sapata-banheiro")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.queryByTestId("rb-sapata-banheiro")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("rb-sapata-banheiro")).toBeNull();

    fireEvent.click(screen.getByTestId("rb-sapata-mais"));
    expect(screen.getByTestId("rb-sapata-banheiro")).toBeTruthy();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId("rb-sapata-banheiro")).toBeNull();
  });

  it("registra e limpa os listeners de fechamento do submenu", () => {
    const listeners = new Map<string, Set<EventListener>>();
    const fakeWindow = {
      addEventListener(type: string, listener: EventListener) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(listener);
      },
      removeEventListener(type: string, listener: EventListener) {
        listeners.get(type)?.delete(listener);
      },
      dispatch(type: string, event: unknown) {
        for (const fn of [...(listeners.get(type) ?? [])]) {
          fn(event as Event);
        }
      },
    };

    let aberto = true;
    const limpar1 = registrarFechamentoSubmenu(
      fakeWindow as unknown as Window,
      () => false,
      () => {
        aberto = false;
      },
    );

    fakeWindow.dispatch("keydown", { key: "Enter" });
    expect(aberto).toBe(true);

    expect(() => fakeWindow.dispatch("keydown", { key: "Escape" })).not.toThrow();
    expect(aberto).toBe(false);
    limpar1();
    expect(listeners.get("keydown")?.size ?? 0).toBe(0);
    expect(listeners.get("mousedown")?.size ?? 0).toBe(0);

    aberto = true;
    const limpar2 = registrarFechamentoSubmenu(
      fakeWindow as unknown as Window,
      (target) => target === ("dentro" as unknown as EventTarget),
      () => {
        aberto = false;
      },
    );
    fakeWindow.dispatch("mousedown", { target: "dentro" });
    expect(aberto).toBe(true);

    fakeWindow.dispatch("keydown", { key: "Escape" });
    expect(aberto).toBe(false);
    limpar2();
    expect(listeners.get("keydown")?.size ?? 0).toBe(0);
  });
});

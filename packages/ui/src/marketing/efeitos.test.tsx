// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  AnimatedBeam,
  AuroraBackground,
  BorderBeam,
  DockMacOS,
  MagneticButton,
  MorphingDialog,
  OrbitingBadges,
  ShimmerButton,
  TiltCard,
} from "./index";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.motion;
});

function posicionar(elemento: Element, caixa: { left: number; top: number; width: number; height: number }) {
  vi.spyOn(elemento, "getBoundingClientRect").mockReturnValue({
    x: caixa.left,
    y: caixa.top,
    left: caixa.left,
    top: caixa.top,
    width: caixa.width,
    height: caixa.height,
    right: caixa.left + caixa.width,
    bottom: caixa.top + caixa.height,
    toJSON: () => ({}),
  } as DOMRect);
}

describe("BorderBeam", () => {
  it("anima o feixe na borda com duração, atraso e conic-gradient em tokens", () => {
    render(<BorderBeam duracao={6} atraso={1.5} espessura={2} data-testid="beam" />);
    const raiz = screen.getByTestId("beam");
    expect(raiz.getAttribute("data-border-beam")).toBe("animado");
    expect(raiz.style.getPropertyValue("--cr-border-beam-dur")).toBe("6s");
    expect(raiz.style.getPropertyValue("--cr-border-beam-atraso")).toBe("1.5s");
    const feixe = raiz.querySelector<HTMLElement>("[data-border-beam-feira]");
    expect(feixe).toBeTruthy();
    expect(feixe?.style.background).toContain("conic-gradient");
    expect(feixe?.style.background).toContain("var(--cr-acento)");
    expect(feixe?.style.background).toContain("var(--cr-contexto)");
  });

  it("usa borda estática em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(<BorderBeam data-testid="beam" />);
    const raiz = screen.getByTestId("beam");
    expect(raiz.getAttribute("data-border-beam")).toBe("estatico");
    expect(raiz.getAttribute("data-motion")).toBe("reduzido");
    expect(raiz.querySelector("[data-border-beam-feira]")).toBeNull();
  });
});

describe("AuroraBackground", () => {
  it("renderiza camadas de glow, grade radial e conteúdo", () => {
    render(
      <AuroraBackground intensidade="vibrante" data-testid="aurora">
        <p>Conteúdo editorial</p>
      </AuroraBackground>,
    );
    const raiz = screen.getByTestId("aurora");
    expect(raiz.getAttribute("data-aurora")).toBe("animado");
    expect(raiz.getAttribute("data-intensidade")).toBe("vibrante");
    expect(raiz.querySelectorAll("[data-aurora-camada]")).toHaveLength(3);
    expect(raiz.querySelector("[data-aurora-grade]")).toBeTruthy();
    expect(screen.getByText("Conteúdo editorial")).toBeTruthy();
  });

  it("aceita intensidade suave sem grade e não anima em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(<AuroraBackground intensidade="suave" grade={false} data-testid="aurora" />);
    const raiz = screen.getByTestId("aurora");
    expect(raiz.getAttribute("data-aurora")).toBe("estatico");
    expect(raiz.getAttribute("data-motion")).toBe("reduzido");
    expect(raiz.querySelector("[data-aurora-grade]")).toBeNull();
    expect(raiz.querySelectorAll(".cr-aurora-camada")).toHaveLength(0);
  });
});

describe("MagneticButton", () => {
  it("segue o ponteiro com deslocamento limitado, volta ao sair e dispara clique", () => {
    const onClick = vi.fn();
    render(
      <MagneticButton variante="vidro" intensidade={12} onClick={onClick} data-testid="magnet">
        Mover
      </MagneticButton>,
    );
    const botao = screen.getByTestId("magnet");
    expect(botao.getAttribute("data-variante")).toBe("vidro");
    expect(botao.getAttribute("data-magnetic-button")).toBe("ativo");
    posicionar(botao, { left: 0, top: 0, width: 100, height: 40 });
    fireEvent.pointerMove(botao, { clientX: 100, clientY: 30 });
    expect(botao.style.getPropertyValue("--cr-magnet-x")).toBe("12.00px");
    expect(botao.style.getPropertyValue("--cr-magnet-y")).toBe("6.00px");
    fireEvent.pointerLeave(botao);
    expect(botao.style.getPropertyValue("--cr-magnet-x")).toBe("0px");
    fireEvent.click(botao);
    expect(onClick).toHaveBeenCalledTimes(1);
    render(
      <MagneticButton href="#planos" data-testid="magnet-link">
        Planos
      </MagneticButton>,
    );
    expect(screen.getByRole("link", { name: "Planos" }).getAttribute("href")).toBe("#planos");
  });

  it("fica estático em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(<MagneticButton data-testid="magnet">Mover</MagneticButton>);
    const botao = screen.getByTestId("magnet");
    expect(botao.getAttribute("data-magnetic-button")).toBe("estatico");
    expect(botao.getAttribute("data-motion")).toBe("reduzido");
    posicionar(botao, { left: 0, top: 0, width: 100, height: 40 });
    fireEvent.pointerMove(botao, { clientX: 100, clientY: 30 });
    expect(botao.style.getPropertyValue("--cr-magnet-x")).toBe("");
  });
});

describe("ShimmerButton", () => {
  it("exibe feixe especular, highlight superior e dispara clique", () => {
    const onClick = vi.fn();
    render(
      <ShimmerButton onClick={onClick} data-testid="shimmer">
        Assinar
      </ShimmerButton>,
    );
    const botao = screen.getByTestId("shimmer");
    expect(botao.getAttribute("data-shimmer-button")).toBe("animado");
    expect(botao.querySelector("[data-shimmer-feixe]")).toBeTruthy();
    expect(botao.querySelector("[data-shimmer-highlight]")).toBeTruthy();
    fireEvent.click(botao);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("remove o feixe animado em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(<ShimmerButton data-testid="shimmer">Assinar</ShimmerButton>);
    const botao = screen.getByTestId("shimmer");
    expect(botao.getAttribute("data-shimmer-button")).toBe("estatico");
    expect(botao.getAttribute("data-motion")).toBe("reduzido");
    expect(botao.querySelector("[data-shimmer-feixe]")).toBeNull();
  });
});

describe("DockMacOS", () => {
  it("amplia ícones por proximidade, mostra tooltip, ativo e suporta clique", () => {
    const onClick = vi.fn();
    render(
      <DockMacOS
        rotulo="Dock"
        data-testid="dock"
        itens={[
          { id: "a", rotulo: "Projetos", icone: <span>P</span>, onClick },
          { id: "b", rotulo: "Documentos", icone: <span>D</span>, ativo: true, href: "#docs" },
        ]}
      />,
    );
    const dock = screen.getByTestId("dock");
    expect(screen.getByRole("toolbar", { name: "Dock" })).toBe(dock);
    expect(dock.getAttribute("data-dock-macos")).toBe("ativo");
    const primeiro = screen.getByRole("button", { name: "Projetos" });
    const segundo = screen.getByRole("link", { name: "Documentos" });
    expect(segundo.getAttribute("href")).toBe("#docs");
    expect(dock.querySelectorAll('[data-dock-ativo="true"]')).toHaveLength(1);
    expect(dock.querySelectorAll("[data-dock-tooltip]")).toHaveLength(2);
    posicionar(primeiro, { left: 0, top: 0, width: 40, height: 40 });
    posicionar(segundo, { left: 50, top: 0, width: 40, height: 40 });
    fireEvent.pointerMove(dock, { clientX: 70 });
    expect(segundo.style.transform).toContain("scale(1.4");
    expect(primeiro.style.transform).toContain("scale(1.");
    fireEvent.pointerLeave(dock);
    expect(segundo.style.transform).toBe("");
    fireEvent.click(primeiro);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("não amplia em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(
      <DockMacOS data-testid="dock" itens={[{ id: "a", rotulo: "Projetos", icone: <span>P</span> }]} />,
    );
    const dock = screen.getByTestId("dock");
    expect(dock.getAttribute("data-dock-macos")).toBe("estatico");
    expect(dock.getAttribute("data-motion")).toBe("reduzido");
    const item = screen.getByRole("button", { name: "Projetos" });
    posicionar(item, { left: 0, top: 0, width: 40, height: 40 });
    fireEvent.pointerMove(dock, { clientX: 20 });
    expect(item.style.transform).toBe("");
  });
});

describe("TiltCard", () => {
  it("inclina em 3D com perspectiva e atualiza o reflexo especular", () => {
    render(
      <TiltCard anguloMax={10} data-testid="tilt">
        <p>Conteúdo</p>
      </TiltCard>,
    );
    const cartao = screen.getByTestId("tilt");
    expect(cartao.getAttribute("data-tilt-card")).toBe("ativo");
    expect(cartao.querySelector("[data-tilt-brilho]")).toBeTruthy();
    posicionar(cartao, { left: 0, top: 0, width: 200, height: 100 });
    fireEvent.pointerMove(cartao, { clientX: 200, clientY: 0 });
    expect(cartao.style.transform).toBe("perspective(900px) rotateX(10deg) rotateY(10deg)");
    expect(cartao.style.getPropertyValue("--cr-tilt-brilho-x")).toBe("100.0%");
    expect(cartao.style.getPropertyValue("--cr-tilt-brilho-y")).toBe("0.0%");
    fireEvent.pointerLeave(cartao);
    expect(cartao.style.transform).toBe("perspective(900px) rotateX(0deg) rotateY(0deg)");
  });

  it("desativa inclinação, reflexo e movimento em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(
      <TiltCard data-testid="tilt">
        <p>Conteúdo</p>
      </TiltCard>,
    );
    const cartao = screen.getByTestId("tilt");
    expect(cartao.getAttribute("data-tilt-card")).toBe("estatico");
    expect(cartao.getAttribute("data-motion")).toBe("reduzido");
    expect(cartao.querySelector("[data-tilt-brilho]")).toBeNull();
    posicionar(cartao, { left: 0, top: 0, width: 200, height: 100 });
    fireEvent.pointerMove(cartao, { clientX: 200, clientY: 0 });
    expect(cartao.style.transform).toBe("");
  });
});

describe("AnimatedBeam", () => {
  it("renderiza nós, centro e curvas Bézier com feixes animados", () => {
    render(
      <AnimatedBeam
        centro={{ rotulo: "API", subtitulo: "Gateway" }}
        esquerda={[
          { id: "web", rotulo: "Web", tag: "React" },
          { id: "app", rotulo: "App" },
        ]}
        direita={[{ id: "db", rotulo: "Banco", tag: "SQL" }]}
        data-testid="beam"
      />,
    );
    const raiz = screen.getByTestId("beam");
    expect(raiz.getAttribute("data-animated-beam")).toBe("animado");
    expect(raiz.querySelectorAll("[data-animated-beam-no]")).toHaveLength(3);
    expect(raiz.querySelector("[data-animated-beam-centro]")?.textContent).toContain("API");
    expect(raiz.querySelectorAll("[data-animated-beam-curva]")).toHaveLength(3);
    const feixes = raiz.querySelectorAll<SVGPathElement>(".cr-animated-beam-path");
    expect(feixes).toHaveLength(3);
    expect(feixes[0].style.animationName).toBe("cr-animated-beam");
    const paradas = raiz.querySelectorAll("linearGradient stop");
    expect(paradas[0]?.getAttribute("stop-color")).toBe("var(--cr-acento)");
    expect(paradas[1]?.getAttribute("stop-color")).toBe("var(--cr-contexto)");
  });

  it("usa curvas estáticas em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(
      <AnimatedBeam
        centro={{ rotulo: "API" }}
        esquerda={[{ id: "web", rotulo: "Web" }]}
        direita={[{ id: "db", rotulo: "Banco" }]}
        data-testid="beam"
      />,
    );
    const raiz = screen.getByTestId("beam");
    expect(raiz.getAttribute("data-animated-beam")).toBe("estatico");
    expect(raiz.getAttribute("data-motion")).toBe("reduzido");
    expect(raiz.querySelectorAll(".cr-animated-beam-path")).toHaveLength(0);
    expect(raiz.querySelectorAll("[data-animated-beam-curva]")).toHaveLength(2);
  });
});

describe("OrbitingBadges", () => {
  it("posiciona badges em anéis concêntricos com contra-rotação do texto", () => {
    render(
      <OrbitingBadges
        centro={<span>Núcleo</span>}
        interno={["React", "TS"]}
        externo={["Node", "SQL", "Edge"]}
        data-testid="orbita"
      />,
    );
    const raiz = screen.getByTestId("orbita");
    expect(raiz.getAttribute("data-orbiting-badges")).toBe("animado");
    expect(raiz.querySelectorAll('[data-orbita-item="interno"]')).toHaveLength(2);
    expect(raiz.querySelectorAll('[data-orbita-item="externo"]')).toHaveLength(3);
    expect(screen.getByText("Núcleo")).toBeTruthy();
    expect(screen.getByText("React")).toBeTruthy();
    expect(raiz.querySelector("[data-orbita-grupo='externo']")?.getAttribute("style")).toContain("cr-orbita");
    const badges = raiz.querySelectorAll<HTMLElement>(".cr-orbita-badge");
    expect(badges).toHaveLength(5);
    expect(badges[0].style.animationName).toBe("cr-orbita-inversa");
    expect(badges[0].parentElement?.style.left).not.toBe("");
  });

  it("fica estático em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(
      <OrbitingBadges centro="Núcleo" interno={["React"]} externo={["Node"]} data-testid="orbita" />,
    );
    const raiz = screen.getByTestId("orbita");
    expect(raiz.getAttribute("data-orbiting-badges")).toBe("estatico");
    expect(raiz.getAttribute("data-motion")).toBe("reduzido");
    expect(raiz.querySelectorAll(".cr-orbita-anel")).toHaveLength(0);
    expect(raiz.querySelectorAll(".cr-orbita-badge")).toHaveLength(0);
    expect(screen.getByText("React")).toBeTruthy();
  });
});

describe("MorphingDialog", () => {
  it("abre o diálogo com backdrop blur e fecha com Escape", () => {
    render(
      <MorphingDialog
        titulo="Detalhe técnico"
        subtitulo="Memorial de cálculo"
        tag="Novo"
        resumo="Resumo do cartão"
        detalhe={<p>Conteúdo completo</p>}
        data-testid="morph"
      />,
    );
    const gatilho = screen.getByRole("button", { name: /Detalhe técnico/ });
    expect(gatilho.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(gatilho);
    const dialogo = screen.getByRole("dialog");
    expect(dialogo.getAttribute("aria-modal")).toBe("true");
    expect(dialogo.getAttribute("aria-labelledby")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Detalhe técnico" })).toBeTruthy();
    expect(screen.getByText("Conteúdo completo")).toBeTruthy();
    const fundo = screen.getByTestId("morph").querySelector<HTMLElement>("[data-morphing-dialog-backdrop]");
    expect(fundo?.className).toContain("backdrop-blur-md");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(gatilho.getAttribute("aria-expanded")).toBe("false");
  });

  it("fecha ao clicar fora ou no botão Fechar e respeita movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(
      <MorphingDialog
        titulo="Detalhe"
        resumo="Resumo"
        detalhe={<p>Conteúdo</p>}
        data-testid="morph"
      />,
    );
    const raiz = screen.getByTestId("morph");
    expect(raiz.getAttribute("data-motion")).toBe("reduzido");
    fireEvent.click(screen.getByRole("button", { name: /Detalhe/ }));
    const dialogo = screen.getByRole("dialog");
    expect(dialogo.getAttribute("data-motion")).toBe("reduzido");
    expect(dialogo.style.animationName).toBe("");
    const fundo = raiz.querySelector<HTMLElement>("[data-morphing-dialog-backdrop]");
    fireEvent.click(fundo!);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Detalhe/ }));
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});



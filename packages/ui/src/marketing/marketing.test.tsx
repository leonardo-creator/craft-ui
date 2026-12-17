// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  BentoCard,
  BentoGrid,
  GradePlanos,
  HeroTecnico,
  Marquee,
  MorphingCard,
  SecaoTransicao,
  SpotlightCard,
  TabelaComparativa,
  TextEffect,
} from "./index";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.motion;
  vi.unstubAllGlobals();
});

describe("TextEffect", () => {
  it("divide em palavras e aplica atraso escalonado com tokens de motion", () => {
    render(<TextEffect texto="Obras precisas" intervalo={50} duracao={300} data-testid="txt" />);
    const raiz = screen.getByTestId("txt");
    expect(raiz.textContent).toBe("Obras precisas");
    expect(raiz.getAttribute("data-text-effect")).toBe("slide-up");
    const partes = Array.from(raiz.querySelectorAll<HTMLElement>("span")).filter((el) => el.style.transitionDuration !== "");
    expect(partes).toHaveLength(2);
    expect(partes[0].style.transitionDelay).toBe("0ms");
    expect(partes[1].style.transitionDelay).toBe("50ms");
    expect(partes[0].style.transitionDuration).toBe("300ms");
  });

  it("renderiza texto estático imediatamente em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(<TextEffect texto="Obras precisas" efeito="blur" data-testid="txt" />);
    const raiz = screen.getByTestId("txt");
    expect(raiz.textContent).toBe("Obras precisas");
    expect(raiz.getAttribute("data-motion")).toBe("reduzido");
    expect(raiz.getAttribute("data-text-effect")).toBe("estatico");
    expect(raiz.querySelectorAll("span")).toHaveLength(0);
  });
});

describe("HeroTecnico", () => {
  it("renderiza eyebrow, título, CTAs, grade e prévia", () => {
    const { container } = render(
      <HeroTecnico
        eyebrow="REA Engenharia"
        titulo="Projeto técnico"
        subtitulo="Uma plataforma."
        ctaPrimario={<button type="button">Começar</button>}
        ctaSecundario={<a href="#demo">Ver demo</a>}
        previa={<div>Palco</div>}
        previaPosicao="inferior"
        grade
        efeitoTitulo="fade"
        data-testid="hero"
      />,
    );
    const hero = screen.getByTestId("hero");
    expect(hero.getAttribute("data-previa-posicao")).toBe("inferior");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Projeto técnico");
    expect(screen.getByText("REA Engenharia")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Começar" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver demo" })).toBeTruthy();
    expect(screen.getByText("Palco")).toBeTruthy();
    expect(container.querySelector('[data-grid="true"]')).toBeTruthy();
    expect(hero.querySelector('[data-text-effect="fade"]')).toBeTruthy();
  });

  it("usa título estático em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(<HeroTecnico titulo="Título estático" efeitoTitulo="slide-up" />);
    const efeito = document.querySelector('[data-text-effect="estatico"]');
    expect(efeito).toBeTruthy();
    expect(efeito?.textContent).toBe("Título estático");
  });
});

describe("BentoGrid e BentoCard", () => {
  it("aplica grid 1-2-3 e destaque de colunas e linhas", () => {
    const onClick = vi.fn();
    render(
      <BentoGrid data-testid="grid">
        <BentoCard titulo="Destaque" descricao="Dois por dois" colSpan={2} rowSpan={2} onClick={onClick} data-testid="card" />
        <BentoCard titulo="Simples" />
      </BentoGrid>,
    );
    const grid = screen.getByTestId("grid");
    expect(grid.className).toContain("grid-cols-1");
    expect(grid.className).toContain("sm:grid-cols-2");
    expect(grid.className).toContain("lg:grid-cols-3");
    const card = screen.getByTestId("card");
    expect(card.getAttribute("data-col-span")).toBe("2");
    expect(card.getAttribute("data-row-span")).toBe("2");
    expect(card.className).toContain("sm:col-span-2");
    expect(card.className).toContain("row-span-2");
    expect(card.className).toContain("motion-reduce:transition-none");
    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("SpotlightCard", () => {
  it("atualiza --x/--y no mousemove sem re-render", () => {
    render(
      <SpotlightCard data-testid="spot">
        <span>Conteúdo</span>
      </SpotlightCard>,
    );
    const card = screen.getByTestId("spot");
    fireEvent.pointerMove(card, { clientX: 40, clientY: 12 });
    expect(card.style.getPropertyValue("--x")).toBe("40px");
    expect(card.style.getPropertyValue("--y")).toBe("12px");
    expect(card.querySelector("[data-spotlight-glow]")).toBeTruthy();
  });

  it("desativa glow e rastreamento em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(<SpotlightCard data-testid="spot">Conteúdo</SpotlightCard>);
    const card = screen.getByTestId("spot");
    expect(card.getAttribute("data-motion")).toBe("reduzido");
    expect(card.querySelector("[data-spotlight-glow]")).toBeNull();
    fireEvent.pointerMove(card, { clientX: 40, clientY: 12 });
    expect(card.style.getPropertyValue("--x")).toBe("");
  });
});

describe("Marquee", () => {
  it("duplica conteúdo para loop contínuo e respeita direção e hover", () => {
    render(<Marquee itens={["Alfa", "Beta"]} direcao="direita" velocidade={12} data-testid="m" />);
    const marquee = screen.getByTestId("m");
    expect(marquee.getAttribute("data-marquee")).toBe("animado");
    expect(marquee.getAttribute("data-direcao")).toBe("direita");
    expect(marquee.getAttribute("data-pausar-no-hover")).toBe("true");
    expect(marquee.style.getPropertyValue("--cr-marquee-dur")).toBe("12s");
    expect(screen.getAllByText("Alfa")).toHaveLength(2);
    const trilha = marquee.querySelector<HTMLElement>("[data-marquee-trilha]");
    expect(trilha?.style.animationDirection).toBe("reverse");
    expect(trilha?.style.animationDuration).toBe("var(--cr-marquee-dur)");
    expect(marquee.textContent).toContain("animation-play-state:paused");
  });

  it("usa fallback estático sem duplicar em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(<Marquee itens={["Alfa", "Beta"]} data-testid="m" />);
    const marquee = screen.getByTestId("m");
    expect(marquee.getAttribute("data-marquee")).toBe("estatico");
    expect(marquee.getAttribute("data-motion")).toBe("reduzido");
    expect(screen.getAllByText("Alfa")).toHaveLength(1);
  });
});

describe("MorphingCard", () => {
  it("expande detalhe, gerencia foco e fecha com Escape", () => {
    const onAbrirChange = vi.fn();
    render(
      <MorphingCard
        titulo="Card técnico"
        resumo="Resumo curto"
        detalhe={<p>Conteúdo expandido</p>}
        onAbrirChange={onAbrirChange}
        data-testid="morph"
      />,
    );
    const gatilho = screen.getByRole("button", { name: /Card técnico/ });
    expect(gatilho.getAttribute("aria-expanded")).toBe("false");
    const detalhe = screen.getByRole("region", { hidden: true });
    expect(detalhe.getAttribute("data-aberto")).toBe("false");
    fireEvent.click(gatilho);
    expect(gatilho.getAttribute("aria-expanded")).toBe("true");
    expect(detalhe.getAttribute("data-aberto")).toBe("true");
    expect(detalhe.getAttribute("aria-hidden")).toBe("false");
    expect(onAbrirChange).toHaveBeenLastCalledWith(true);
    expect(document.activeElement).toBe(detalhe);
    fireEvent.keyDown(detalhe, { key: "Escape" });
    expect(gatilho.getAttribute("aria-expanded")).toBe("false");
    expect(onAbrirChange).toHaveBeenLastCalledWith(false);
    expect(document.activeElement).toBe(gatilho);
  });
});

describe("SecaoTransicao", () => {
  it("mostra imediatamente quando não existe IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(
      <SecaoTransicao data-testid="sec">
        <p>Seção</p>
      </SecaoTransicao>,
    );
    const sec = screen.getByTestId("sec");
    expect(sec.getAttribute("data-estado")).toBe("visivel");
    expect(sec.className).toContain("opacity-100");
    expect(sec.className).toContain("motion-reduce:transition-none");
  });

  it("mostra imediatamente em movimento reduzido", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(
      <SecaoTransicao data-testid="sec">
        <p>Seção</p>
      </SecaoTransicao>,
    );
    const sec = screen.getByTestId("sec");
    expect(sec.getAttribute("data-estado")).toBe("visivel");
    expect(sec.getAttribute("data-motion")).toBe("reduzido");
  });

  it("revela uma única vez quando entra na viewport", () => {
    let callbackIO: IntersectionObserverCallback | null = null;
    const observe = vi.fn();
    const disconnect = vi.fn();
    class ObservadorFalso {
      root = null;
      rootMargin = "";
      thresholds = [];
      constructor(cb: IntersectionObserverCallback) {
        callbackIO = cb;
      }
      observe = observe;
      disconnect = disconnect;
      unobserve = vi.fn();
      takeRecords = () => [];
    }
    vi.stubGlobal("IntersectionObserver", ObservadorFalso);
    render(
      <SecaoTransicao efeito="slide-up" data-testid="sec">
        <p>Seção</p>
      </SecaoTransicao>,
    );
    const sec = screen.getByTestId("sec");
    expect(sec.getAttribute("data-estado")).toBe("oculto");
    expect(observe).toHaveBeenCalledWith(sec);
    act(() => {
      callbackIO!([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    expect(sec.getAttribute("data-estado")).toBe("visivel");
    expect(disconnect).toHaveBeenCalled();
  });
});

describe("GradePlanos", () => {
  it("renderiza planos, destaca o plano principal e lista recursos", () => {
    render(
      <GradePlanos
        titulo="Planos"
        subtitulo="Escolha o ideal"
        planos={[
          { id: "start", nome: "Start", preco: "R$ 99", periodo: "/mês", recursos: ["1 projeto"], cta: <button type="button">Assinar Start</button> },
          { id: "pro", nome: "Pro", preco: "R$ 299", periodo: "/mês", destaque: true, recursos: ["Projetos ilimitados"], cta: <button type="button">Assinar Pro</button> },
        ]}
        data-testid="grade"
      />,
    );
    expect(screen.getByRole("heading", { name: "Planos" })).toBeTruthy();
    expect(screen.getByText("Mais popular")).toBeTruthy();
    const destaques = screen.getByTestId("grade").querySelectorAll('[data-destaque="true"]');
    expect(destaques).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Assinar Pro" })).toBeTruthy();
    expect(screen.getByText("1 projeto")).toBeTruthy();
    expect(screen.getByTestId("grade").querySelector("ul")?.className).toContain("md:grid-cols-2");
  });
});

describe("TabelaComparativa", () => {
  it("exibe matriz acessível com status, ícones e coluna em destaque", () => {
    render(
      <TabelaComparativa
        planos={[
          { id: "basico", nome: "Básico" },
          { id: "pro", nome: "Pro", destaque: true },
        ]}
        recursos={[
          { id: "r1", nome: "Relatórios", valores: { basico: true, pro: true } },
          { id: "r2", nome: "Exportação", valores: { basico: false, pro: "parcial" } },
          { id: "r3", nome: "Suporte", valores: { basico: "E-mail", pro: "24/7" } },
        ]}
        data-testid="tabela"
      />,
    );
    const tabela = screen.getByTestId("tabela");
    expect(tabela.querySelector("table")).toBeTruthy();
    expect(tabela.querySelectorAll('[data-valor="incluido"]')).toHaveLength(2);
    expect(tabela.querySelectorAll('[data-valor="ausente"]')).toHaveLength(1);
    expect(tabela.querySelectorAll('[data-valor="parcial"]')).toHaveLength(1);
    expect(screen.getByText("Parcial")).toBeTruthy();
    expect(screen.getByText("24/7")).toBeTruthy();
    expect(screen.getAllByText("Não incluído")).toHaveLength(1);
    expect(tabela.querySelectorAll('th[data-destaque="true"]')).toHaveLength(1);
  });
});
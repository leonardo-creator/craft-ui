// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import {
  CraftMotionProvider,
  DURACOES,
  EASINGS,
  IndicadorAbaDeslizante,
  NumeroAnimado,
  TRANSICAO_FUNCIONAL,
  TRANSICAO_VITRINE,
  useMovimentoReduzido,
} from "./index";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.motion;
});

function SondaMovimento() {
  const reduzido = useMovimentoReduzido();
  return <span data-testid="sonda">{reduzido ? "reduzido" : "normal"}</span>;
}

describe("CraftMotionProvider e presets", () => {
  it("expõe os presets funcionais e de vitrine em segundos", () => {
    expect(TRANSICAO_FUNCIONAL.duration).toBe(0.14);
    expect(TRANSICAO_VITRINE.duration).toBe(0.36);
    expect(DURACOES.base).toBe(160);
    expect(EASINGS.out).toHaveLength(4);
  });

  it("envolve os filhos respeitando data-motion=reduzido", () => {
    const { rerender } = render(
      <CraftMotionProvider>
        <SondaMovimento />
      </CraftMotionProvider>,
    );
    expect(screen.getByTestId("sonda").textContent).toBe("normal");
    document.documentElement.dataset.motion = "reduzido";
    rerender(
      <CraftMotionProvider>
        <SondaMovimento />
      </CraftMotionProvider>,
    );
    expect(screen.getByTestId("sonda").textContent).toBe("reduzido");
  });
});

describe("NumeroAnimado", () => {
  it("formata em pt-BR com unidade e tabular-nums", () => {
    render(<NumeroAnimado valor={1234.5} sufixo=" kN" data-testid="numero" />);
    const el = screen.getByTestId("numero");
    expect(el.textContent).toBe("1.234,5 kN");
    expect(el.className).toContain("tabular-nums");
    expect(el.getAttribute("data-numero-animado")).toBe("estatico");
  });

  it("aceita prefixo, unidade e casas decimais fixas", () => {
    render(<NumeroAnimado valor={12.3} prefixo="R$ " unidade=" m" casasDecimais={2} data-testid="numero" />);
    expect(screen.getByTestId("numero").textContent).toBe("R$ 12,30 m");
  });

  it("em movimento reduzido renderiza o valor estático sem animação", () => {
    document.documentElement.dataset.motion = "reduzido";
    render(<NumeroAnimado valor={42} unidade="%" data-testid="numero" />);
    const el = screen.getByTestId("numero");
    expect(el.textContent).toBe("42%");
    expect(el.getAttribute("data-motion")).toBe("reduzido");
    expect(el.getAttribute("data-numero-animado")).toBe("estatico");
  });
});

describe("IndicadorAbaDeslizante", () => {
  it("desliza conforme o índice com tokens de motion", () => {
    render(<IndicadorAbaDeslizante indice={1} total={3} />);
    const el = document.querySelector<HTMLElement>("[data-indicador-aba]")!;
    expect(el).toBeTruthy();
    expect(el.getAttribute("data-indice")).toBe("1");
    expect(el.style.transform).toBe("translateX(100%)");
    expect(parseFloat(el.style.width)).toBeCloseTo(33.333, 2);
    expect(el.className).toContain("duration-[var(--cr-dur-base)]");
    expect(el.className).toContain("ease-[var(--cr-ease-spring-snappy)]");
    expect(el.className).toContain("motion-reduce:transition-none");
  });

  it("limita o índice e some sem abas", () => {
    const { container, rerender } = render(<IndicadorAbaDeslizante indice={9} total={3} />);
    expect(document.querySelector<HTMLElement>("[data-indicador-aba]")!.style.transform).toBe("translateX(200%)");
    rerender(<IndicadorAbaDeslizante indice={0} total={0} />);
    expect(container.firstChild).toBeNull();
  });
});

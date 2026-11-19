// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useGuardaAlteracoes, type DecisaoPerda } from "./GuardaAlteracoes";

afterEach(cleanup);

function Hospedeiro({ tituloBase, decisoes, onAcao }: { tituloBase?: string; decisoes: DecisaoPerda[]; onAcao?: () => void }) {
  const g = useGuardaAlteracoes({ tituloBase });
  return (
    <div>
      {g.dialogo}
      <button onClick={g.marcarSujo}>sujar</button>
      <button onClick={g.marcarSalvo}>salvar</button>
      <button onClick={() => void g.confirmarPerda().then((d) => decisoes.push(d))}>confirmar</button>
      <button onClick={g.envolverAcao(() => onAcao?.())}>ação envolvida</button>
      <span data-testid="sujo">{String(g.sujo)}</span>
    </div>
  );
}

describe("useGuardaAlteracoes", () => {
  it("título da janela ganha • quando sujo e volta ao base ao salvar", () => {
    render(<Hospedeiro tituloBase="Ponte metálica" decisoes={[]} />);
    fireEvent.click(screen.getByText("sujar"));
    expect(document.title).toBe("• Ponte metálica");
    fireEvent.click(screen.getByText("salvar"));
    expect(document.title).toBe("Ponte metálica");
  });

  it("confirmarPerda limpo resolve descartar sem diálogo", async () => {
    const decisoes: DecisaoPerda[] = [];
    render(<Hospedeiro decisoes={decisoes} />);
    fireEvent.click(screen.getByText("confirmar"));
    await waitFor(() => expect(decisoes).toEqual(["descartar"]));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sujo: diálogo perigoso com foco inicial em Cancelar; Descartar resolve descartar", async () => {
    const decisoes: DecisaoPerda[] = [];
    render(<Hospedeiro decisoes={decisoes} />);
    fireEvent.click(screen.getByText("sujar"));
    fireEvent.click(screen.getByText("confirmar"));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Alterações não salvas")).toBeTruthy();
    await waitFor(() => expect((document.activeElement as HTMLElement).textContent).toContain("Cancelar"));
    const descartar = screen.getByText("Descartar alterações");
    descartar.focus();
    fireEvent.click(descartar);
    await waitFor(() => expect(decisoes).toEqual(["descartar"]));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sujo: Cancelar mantém as alterações", async () => {
    const decisoes: DecisaoPerda[] = [];
    render(<Hospedeiro decisoes={decisoes} />);
    fireEvent.click(screen.getByText("sujar"));
    fireEvent.click(screen.getByText("confirmar"));
    await waitFor(() => expect((document.activeElement as HTMLElement).textContent).toContain("Cancelar"));
    fireEvent.click(screen.getByText("Cancelar"));
    await waitFor(() => expect(decisoes).toEqual(["cancelar"]));
  });

  it("envolverAcao: direto quando limpo; com sujo, só depois de descartar", async () => {
    const onAcao = vi.fn();
    const decisoes: DecisaoPerda[] = [];
    render(<Hospedeiro decisoes={decisoes} onAcao={onAcao} />);
    fireEvent.click(screen.getByText("ação envolvida"));
    expect(onAcao).toHaveBeenCalledTimes(1);

    // sujo + cancelar: ação não roda
    fireEvent.click(screen.getByText("sujar"));
    fireEvent.click(screen.getByText("ação envolvida"));
    fireEvent.click(screen.getByText("Cancelar"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onAcao).toHaveBeenCalledTimes(1); // cancelar NÃO roda a ação

    // sujo + descartar: ação roda
    fireEvent.click(screen.getByText("ação envolvida"));
    const descartar = screen.getByText("Descartar alterações");
    descartar.focus();
    fireEvent.click(descartar);
    await waitFor(() => expect(onAcao).toHaveBeenCalledTimes(2));
  });

  it("bloqueia beforeunload somente quando sujo", () => {
    render(<Hospedeiro decisoes={[]} />);
    fireEvent.click(screen.getByText("sujar"));
    const comSujo = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(comSujo);
    expect(comSujo.defaultPrevented).toBe(true);
    fireEvent.click(screen.getByText("salvar"));
    const limpo = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(limpo);
    expect(limpo.defaultPrevented).toBe(false);
  });
});

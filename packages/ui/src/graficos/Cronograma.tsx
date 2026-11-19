/**
 * Cronograma — GradeTarefas à esquerda + Gantt (children) à direita, com
 * ROLAGEM VERTICAL ÚNICA (04-TB-02): os dois painéis marcam o corpo com
 * `data-craft-rolagem`; este wrapper espelha o scrollTop entre eles (com
 * flag anti-loop) e a roda do mouse rola os dois juntos. A rolagem
 * HORIZONTAL continua independente por lado (cada um tem sua largura).
 * A divisória entre os lados é arrastável (200–720 px).
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export function Cronograma({
  larguraGrade = 420,
  altura = 360,
  minLargura = 200,
  maxLargura = 720,
  grade,
  children,
}: {
  /** Largura inicial da coluna da grade (px). */
  larguraGrade?: number;
  /** Altura total do par grade+gantt (px). */
  altura?: number;
  minLargura?: number;
  maxLargura?: number;
  /** Normalmente <GradeTarefas … />. */
  grade: ReactNode;
  /** Normalmente <Gantt … />. */
  children: ReactNode;
}) {
  const [largura, setLargura] = useState(larguraGrade);
  const [arrastando, setArrastando] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  // Espelha o scrollTop entre os corpos [data-craft-rolagem] com flag anti-loop.
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    let programatico = false;
    const alvos = () => [...el.querySelectorAll<HTMLElement>("[data-craft-rolagem]")];
    const ouvintes: Array<() => void> = [];
    for (const a of alvos()) {
      const f = () => {
        if (programatico) return;
        programatico = true;
        for (const b of alvos()) b.scrollTop = a.scrollTop;
        requestAnimationFrame(() => (programatico = false));
      };
      a.addEventListener("scroll", f);
      ouvintes.push(() => a.removeEventListener("scroll", f));
    }
    return () => ouvintes.forEach((f) => f());
  });

  // Roda do mouse sobre o wrapper rola os dois corpos juntos (não só o sob o cursor).
  const roda = useCallback((e: React.WheelEvent) => {
    const alvos = [...(raiz.current?.querySelectorAll<HTMLElement>("[data-craft-rolagem]") ?? [])];
    if (!alvos.length) return;
    // deixa o navegador rolar o elemento sob o cursor; espelha para os demais
    for (const a of alvos) if (a !== e.target) a.scrollTop += e.deltaY;
  }, []);

  const comecarArrasto = (e: React.PointerEvent) => {
    e.preventDefault();
    setArrastando(true);
    const x0 = e.clientX;
    const l0 = largura;
    const mover = (ev: PointerEvent) =>
      setLargura(Math.max(minLargura, Math.min(maxLargura, l0 + ev.clientX - x0)));
    const soltar = () => {
      setArrastando(false);
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  };

  return (
    <div ref={raiz} className="flex select-none overflow-hidden border border-linha" style={{ height: altura }} onWheel={roda}>
      <div className="h-full shrink-0 overflow-hidden" style={{ width: largura }}>
        {grade}
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="redimensionar grade"
        data-testid="cronograma-divisoria"
        onPointerDown={comecarArrasto}
        className={`w-1 shrink-0 cursor-col-resize bg-linha ${arrastando ? "bg-acento" : "hover:bg-acento"}`}
      />
      <div className="h-full min-w-0 flex-1">{children}</div>
    </div>
  );
}

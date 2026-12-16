import { useState, type CSSProperties, type KeyboardEvent } from "react";
import type { Vec3 } from "./geometria";

export type Vista3D = "topo" | "frente" | "direita" | "tras" | "esquerda" | "isometrica";

export interface ItemVista {
  vista: Vista3D;
  rotulo: string;
}

export const VISTAS_CUBO: ItemVista[] = [
  { vista: "topo", rotulo: "Topo" },
  { vista: "frente", rotulo: "Frente" },
  { vista: "direita", rotulo: "Direita" },
  { vista: "tras", rotulo: "Trás" },
  { vista: "esquerda", rotulo: "Esquerda" },
  { vista: "isometrica", rotulo: "Isométrica" },
];

function normalizar(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

export function direcaoVista3D(vista: Vista3D): Vec3 {
  switch (vista) {
    case "topo":
      return normalizar([0, -0.001, 1]);
    case "frente":
      return [0, -1, 0];
    case "direita":
      return [1, 0, 0];
    case "tras":
      return [0, 1, 0];
    case "esquerda":
      return [-1, 0, 0];
    case "isometrica":
      return normalizar([1, -1.2, 0.8]);
  }
}

export interface ViewCubeProps {
  vistaAtual?: Vista3D | null;
  onSelecionarVista: (vista: Vista3D) => void;
}

function estiloFace(ativo: boolean, sobre: boolean): CSSProperties {
  return {
    fill: ativo || sobre ? "var(--cr-acento-suave, #eff6ff)" : "var(--cr-painel-2, #f9fafb)",
    stroke: ativo ? "var(--cr-acento, #2563eb)" : "var(--cr-linha-forte, #d1d5db)",
    strokeWidth: 1.5,
    cursor: "pointer",
    transition: "fill 120ms",
  };
}

const estiloTextoFace: CSSProperties = {
  fill: "var(--cr-texto-2, #4b5563)",
  pointerEvents: "none",
  userSelect: "none",
};

export function ViewCube({ vistaAtual = null, onSelecionarVista }: ViewCubeProps) {
  const [sobre, setSobre] = useState<Vista3D | null>(null);

  function acionar(vista: Vista3D) {
    onSelecionarVista(vista);
  }

  function tecla(e: KeyboardEvent<SVGGElement>, vista: Vista3D) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      acionar(vista);
    }
  }

  function propsFace(vista: Vista3D) {
    return {
      role: "button",
      tabIndex: 0,
      "aria-label": `Vista ${vista}`,
      onClick: () => acionar(vista),
      onKeyDown: (e: KeyboardEvent<SVGGElement>) => tecla(e, vista),
      onPointerEnter: () => setSobre(vista),
      onPointerLeave: () => setSobre((atual) => (atual === vista ? null : atual)),
    };
  }

  return (
    <div
      className="pointer-events-auto absolute right-2 top-2 z-20 flex w-[116px] select-none flex-col items-center gap-1 border border-linha bg-painel/95 p-1.5 shadow-flutuante"
      aria-label="Cubo de vistas"
    >
      <svg viewBox="0 0 100 86" width="84" height="72">
        <g {...propsFace("topo")}>
          <polygon points="50,4 88,24 50,44 12,24" style={estiloFace(vistaAtual === "topo", sobre === "topo")} />
          <text x="50" y="30" textAnchor="middle" fontSize="8" style={estiloTextoFace}>Topo</text>
        </g>
        <g {...propsFace("frente")}>
          <polygon points="12,24 50,44 50,82 12,62" style={estiloFace(vistaAtual === "frente", sobre === "frente")} />
          <text x="31" y="56" textAnchor="middle" fontSize="8" style={estiloTextoFace}>Frente</text>
        </g>
        <g {...propsFace("direita")}>
          <polygon points="88,24 50,44 50,82 88,62" style={estiloFace(vistaAtual === "direita", sobre === "direita")} />
          <text x="69" y="56" textAnchor="middle" fontSize="8" style={estiloTextoFace}>Direita</text>
        </g>
      </svg>

      <svg viewBox="0 0 58 46" width="48" height="38" aria-label="Eixos X Y Z" role="img">
        <g strokeWidth="2.4" strokeLinecap="round" fill="none">
          <line x1="28" y1="28" x2="52" y2="38" style={{ stroke: "var(--cr-eixo-x, #dc2626)" }} />
          <line x1="28" y1="28" x2="4" y2="38" style={{ stroke: "var(--cr-eixo-y, #16a34a)" }} />
          <line x1="28" y1="28" x2="28" y2="4" style={{ stroke: "var(--cr-eixo-z, #2563eb)" }} />
        </g>
        <g fontSize="8" fontFamily="monospace" textAnchor="middle">
          <text x="54" y="44" style={{ fill: "var(--cr-eixo-x, #dc2626)" }}>X</text>
          <text x="4" y="44" style={{ fill: "var(--cr-eixo-y, #16a34a)" }}>Y</text>
          <text x="35" y="8" style={{ fill: "var(--cr-eixo-z, #2563eb)" }}>Z</text>
        </g>
        <circle cx="28" cy="28" r="2.2" style={{ fill: "var(--cr-texto-3, #9ca3af)" }} />
      </svg>

      <div className="grid w-full grid-cols-2 gap-0.5">
        {VISTAS_CUBO.map(({ vista, rotulo }) => {
          const ativo = vistaAtual === vista;
          return (
            <button
              key={vista}
              type="button"
              aria-pressed={ativo}
              onClick={() => acionar(vista)}
              className="border px-1 py-0.5 text-[10px] leading-tight"
              style={{
                borderColor: ativo ? "var(--cr-acento, #2563eb)" : "var(--cr-linha, #e5e7eb)",
                background: ativo ? "var(--cr-acento, #2563eb)" : "var(--cr-painel, #ffffff)",
                color: ativo ? "#ffffff" : "var(--cr-texto-2, #4b5563)",
              }}
            >
              {rotulo}
            </button>
          );
        })}
      </div>
    </div>
  );
}

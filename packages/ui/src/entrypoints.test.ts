import { describe, expect, it } from "vitest";

const fs = (await import("node:" + "fs")) as { readFileSync: (arquivo: URL | string, codificacao: string) => string };
const styles = fs.readFileSync(new URL("./styles.css", import.meta.url), "utf8");

function ler(relativo: string): string {
  return fs.readFileSync(new URL(relativo, import.meta.url), "utf8");
}

const ENTRADAS_ISOLADAS = ["core/index.ts", "app/index.ts", "motion/index.ts", "marketing/index.ts"];
const TERMOS_PROIBIDOS = ["viewport", "three", "@react-three", "Canvas2DInfinito", "Prancheta2D", "Gantt"];

describe("isolamento dos entrypoints", () => {
  for (const arquivo of ENTRADAS_ISOLADAS) {
    it(`${arquivo} não referencia viewport, three/R3F, Canvas2DInfinito, Prancheta2D ou Gantt`, () => {
      const conteudo = ler(`./${arquivo}`);
      for (const termo of TERMOS_PROIBIDOS) {
        expect(conteudo).not.toContain(termo);
      }
    });
  }

  it("core não importa motion/react nem @number-flow/react", () => {
    const conteudo = ler("./core/index.ts");
    expect(conteudo).not.toContain("motion/react");
    expect(conteudo).not.toContain("@number-flow/react");
  });
});
describe("styles.css — OKLCH, presets e motion", () => {
  it("usa cores em oklch e preserva a identidade por disciplina", () => {
    expect(styles).toContain("oklch(");
    for (const disciplina of ["krono", "atlas", "hefesto", "nereu", "styx", "metis", "ares"]) {
      expect(styles).toContain(`data-disciplina="${disciplina}"`);
    }
  });

  it("define os 5 presets de produto", () => {
    for (const produto of ["neutro", "esmeralda", "indigo", "ambar", "grafite"]) {
      expect(styles).toContain(`data-produto="${produto}"`);
    }
  });

  it("define as 3 densidades", () => {
    for (const densidade of ["compacta", "confortavel", "editorial"]) {
      expect(styles).toContain(`data-densidade="${densidade}"`);
    }
  });
});
describe("styles.css — tokens de motion e reduced motion", () => {
  it("define os tokens oficiais de motion", () => {
    expect(styles).toContain("--cr-dur-micro:");
    expect(styles).toContain("--cr-dur-base:");
    expect(styles).toContain("--cr-dur-lenta:");
    expect(styles).toContain("--cr-dur-vitrine:");
    expect(styles).toContain("--cr-ease-out:");
    expect(styles).toContain("--cr-ease-spring-snappy:");
    expect(styles).toContain("--cr-ease-spring-gentle:");
    expect(styles).toContain("linear(");
  });

  it("inclui utilitários nativos e respeito a movimento reduzido", () => {
    expect(styles).toContain("@starting-style");
    expect(styles).toContain("field-sizing: content");
    expect(styles).toContain("transition-behavior: allow-discrete");
    expect(styles).toContain("prefers-reduced-motion");
    expect(styles).toContain('data-motion="reduzido"');
    expect(styles).toContain("contrast-color(red)");
    expect(styles).toContain("--cr-acento-texto");
  });
});
describe("entrypoints importam limpo", () => {
  it("importa @craft/ui/core", async () => {
    expect(await import("@craft/ui/core")).toBeTruthy();
  });
  it("importa @craft/ui/app", async () => {
    expect(await import("@craft/ui/app")).toBeTruthy();
  });
  it("importa @craft/ui/motion", async () => {
    expect(await import("@craft/ui/motion")).toBeTruthy();
  });
  it("importa @craft/ui/marketing", async () => {
    expect(await import("@craft/ui/marketing")).toBeTruthy();
  });
  it("importa @craft/ui/engineering", async () => {
    expect(await import("@craft/ui/engineering")).toBeTruthy();
  });
});

describe("contrato de exports do package.json", () => {
  const pkg = JSON.parse(ler("../package.json")) as {
    sideEffects: string[];
    exports: Record<string, string>;
    peerDependenciesMeta: Record<string, { optional?: boolean }>;
  };

  it("expõe os entrypoints modulares mantendo os existentes", () => {
    expect(Object.keys(pkg.exports)).toEqual(
      expect.arrayContaining([".", "./core", "./app", "./motion", "./marketing", "./engineering", "./viewport", "./styles.css"]),
    );
  });

  it("marca os peers opcionais e sideEffects apenas para CSS", () => {
    expect(pkg.sideEffects).toEqual(["*.css"]);
    expect(pkg.peerDependenciesMeta.motion?.optional).toBe(true);
    expect(pkg.peerDependenciesMeta["@number-flow/react"]?.optional).toBe(true);
  });
});
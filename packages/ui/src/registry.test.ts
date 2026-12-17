import { describe, expect, it } from "vitest";

const fs = (await import("node:" + "fs")) as { readFileSync: (arquivo: URL | string, codificacao: string) => string };
const registro = JSON.parse(fs.readFileSync(new URL("../registry.json", import.meta.url), "utf8")) as {
  version: string;
  generatedAt: string;
  entrypoints: Record<string, string>;
  tokens: { prefix: string; colorSpace: string; themes: Record<string, string[]>; motion: { functional: string[]; showcase: string[]; easings: string[] } };
  components: Array<{
    name: string;
    entrypoint: string;
    category: string;
    description: string;
    props: string[];
    tokensUsed: string[];
    snippet: string;
  }>;
};

const ENTRYPOINTS = ["core", "motion", "app", "marketing", "engineering", "viewport"] as const;

describe("registry.json — schema", () => {
  it("declara versão, data, entrypoints e tokens canônicos", () => {
    expect(registro.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(Number.isNaN(Date.parse(registro.generatedAt))).toBe(false);
    expect(Object.keys(registro.entrypoints)).toEqual(
      expect.arrayContaining([
        ".",
        "./core",
        "./app",
        "./motion",
        "./marketing",
        "./engineering",
        "./viewport",
        "./styles.css",
        "./registry.json",
      ]),
    );
    expect(registro.tokens.prefix).toBe("--cr-");
    expect(registro.tokens.colorSpace).toBe("oklch");
    expect(registro.tokens.themes.densidade).toEqual(["compacta", "confortavel", "editorial"]);
    expect(registro.tokens.themes.motion).toEqual(["normal", "reduzido"]);
  });
  it("lista componentes com todos os campos obrigatórios e tokens --cr-*", () => {
    expect(registro.components.length).toBeGreaterThan(80);
    for (const componente of registro.components) {
      expect(typeof componente.name).toBe("string");
      expect(componente.name.length).toBeGreaterThan(0);
      expect(ENTRYPOINTS).toContain(componente.entrypoint);
      expect(typeof componente.category).toBe("string");
      expect(componente.category.length).toBeGreaterThan(0);
      expect(typeof componente.description).toBe("string");
      expect(componente.description.length).toBeGreaterThan(0);
      expect(Array.isArray(componente.props)).toBe(true);
      expect(componente.props.every((prop) => typeof prop === "string")).toBe(true);
      expect(Array.isArray(componente.tokensUsed)).toBe(true);
      expect(componente.tokensUsed.length).toBeGreaterThan(0);
      expect(componente.tokensUsed.every((token) => typeof token === "string" && token.startsWith("--cr-"))).toBe(true);
      expect(typeof componente.snippet).toBe("string");
      expect(componente.snippet.length).toBeGreaterThan(0);
    }
  });

  it("não repete o mesmo componente dentro do mesmo entrypoint", () => {
    const chaves = registro.components.map((c) => `${c.entrypoint}:${c.name}`);
    expect(new Set(chaves).size).toBe(chaves.length);
  });

  it("expõe ./registry.json nos exports do pacote", () => {
    const pacote = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      exports: Record<string, string>;
    };
    expect(pacote.exports["./registry.json"]).toBe("./registry.json");
  });
});

const MODULOS: Record<"core" | "motion" | "app" | "marketing", Record<string, unknown>> = {
  core: (await import("@craft/ui/core")) as Record<string, unknown>,
  motion: (await import("@craft/ui/motion")) as Record<string, unknown>,
  app: (await import("@craft/ui/app")) as Record<string, unknown>,
  marketing: (await import("@craft/ui/marketing")) as Record<string, unknown>,
};

describe("registry.json — zero drift com os exports reais", () => {
  for (const entrypoint of ["core", "motion", "app", "marketing"] as const) {
    it(`${entrypoint}: todo componente do registry existe no entrypoint`, () => {
      const modulo = MODULOS[entrypoint];
      const nomes = registro.components.filter((c) => c.entrypoint === entrypoint).map((c) => c.name);
      expect(nomes.length).toBeGreaterThan(0);
      for (const nome of nomes) {
        expect(modulo[nome]).toBeDefined();
      }
    });

    it(`${entrypoint}: todo componente público exportado está no registry`, () => {
      const modulo = MODULOS[entrypoint];
      const reais = Object.entries(modulo)
        .filter(([nome, valor]) => /^[A-Z]/.test(nome) && typeof valor === "function")
        .map(([nome]) => nome)
        .sort();
      const registrados = registro.components
        .filter((c) => c.entrypoint === entrypoint)
        .map((c) => c.name)
        .sort();
      expect(registrados).toEqual(reais);
    });
  }
});

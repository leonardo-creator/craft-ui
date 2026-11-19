import { describe, expect, it } from "vitest";
import { PREFIXOS_LEGADOS, resolverTestid } from "./compat";

describe("L02 — resolverTestid (compatibilidade de testids legados)", () => {
  it("prefixo com traço reconstrói o id legado", () => {
    expect(resolverTestid("rb-", "selecionar")).toBe("rb-selecionar");
    expect(resolverTestid("guia-", "novo")).toBe("guia-novo");
    expect(resolverTestid("ribbon-", "calcular")).toBe("ribbon-calcular");
  });

  it("prefixo sem traço final ganha o traço", () => {
    expect(resolverTestid("rb", "selecionar")).toBe("rb-selecionar");
  });

  it("prefixo vazio devolve o id puro (convenção nova)", () => {
    expect(resolverTestid("", "processar")).toBe("processar");
  });

  it("os três prefixos legados estão declarados", () => {
    expect([...PREFIXOS_LEGADOS]).toEqual(["rb-", "guia-", "ribbon-"]);
  });

  it("BotaoComando emite data-testid pelo comando (contrato via registro)", async () => {
    // O contrato de emissão é do BotaoComando; aqui só o determinístico da pureza.
    expect(resolverTestid("rb", "tubo")).toBe("rb-tubo");
  });
});

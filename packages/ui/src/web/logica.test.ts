import { describe, expect, it } from "vitest";
import { agruparPorDia, forcaSenha, formatarBytes, letraPorTecla, paginasVisiveis, rotuloDia, validarArquivo, variacao } from "./logica";

describe("forcaSenha", () => {
  it("vazia não tem nível", () => expect(forcaSenha("").nivel).toBe(0));
  it("curta nunca passa de razoável", () => expect(forcaSenha("Ab1!").nivel).toBeLessThanOrEqual(2));
  it("longa e variada é forte", () => expect(forcaSenha("Medicao-Obra-2026").nivel).toBe(4));
  it("diz o que falta", () => expect(forcaSenha("abcdefgh").falta).toContain("inclua um número"));
});

describe("validarArquivo", () => {
  const xlsx = { nome: "Pontos.XLSX", tamanho: 2048, tipo: "" };
  it("aceita por extensão sem diferenciar caixa", () => expect(validarArquivo(xlsx, { aceitar: [".xlsx"] })).toBeNull());
  it("aceita por MIME curinga", () => expect(validarArquivo({ nome: "f.jpg", tamanho: 1, tipo: "image/jpeg" }, { aceitar: ["image/*"] })).toBeNull());
  it("recusa formato e diz qual enviar", () => expect(validarArquivo(xlsx, { aceitar: [".csv"] })).toMatch(/Envie \.csv/));
  it("recusa acima do limite", () => expect(validarArquivo({ ...xlsx, tamanho: 6 * 1024 * 1024 }, { maxBytes: 5 * 1024 * 1024 })).toMatch(/limite é 5 MB/));
  it("formata bytes em pt-BR", () => expect(formatarBytes(1536)).toBe("1,5 KB"));
});

describe("paginasVisiveis", () => {
  it("poucas páginas mostra todas", () => expect(paginasVisiveis(2, 4)).toEqual([1, 2, 3, 4]));
  it("meio com saltos", () => expect(paginasVisiveis(7, 20)).toEqual([1, "…", 6, 7, 8, "…", 20]));
  it("não usa … para buraco de uma página", () => expect(paginasVisiveis(4, 10)).toEqual([1, 2, 3, 4, 5, "…", 10]));
  it("zero páginas", () => expect(paginasVisiveis(1, 0)).toEqual([]));
});

describe("variacao", () => {
  it("subir é bom quando maior é melhor", () => expect(variacao(110, 100)).toMatchObject({ sentido: "subiu", boa: true }));
  it("atraso caindo é bom", () => expect(variacao(3, 5, "menor")).toMatchObject({ sentido: "caiu", boa: true }));
  it("sem base não inventa", () => expect(variacao(10, undefined)).toEqual({ relativa: null, sentido: "igual", boa: null }));
  it("relativa", () => expect(variacao(120, 100).relativa).toBeCloseTo(0.2));
});

describe("histórico", () => {
  const hoje = new Date(2026, 10, 18, 15, 0);
  it("rótulos relativos", () => {
    expect(rotuloDia(new Date(2026, 10, 18, 8), hoje)).toBe("Hoje");
    expect(rotuloDia(new Date(2026, 10, 17, 23), hoje)).toBe("Ontem");
  });
  it("agrupa do mais recente para o mais antigo", () => {
    const g = agruparPorDia(
      [
        { quando: new Date(2026, 10, 17, 9).toISOString(), t: "b" },
        { quando: new Date(2026, 10, 18, 9).toISOString(), t: "a" },
        { quando: new Date(2026, 10, 17, 18).toISOString(), t: "c" },
      ],
      hoje,
    );
    expect(g.map((x) => x.dia)).toEqual(["Hoje", "Ontem"]);
    expect(g[1].itens.map((x) => x.t)).toEqual(["c", "b"]);
  });
});

describe("letraPorTecla", () => {
  const L = ["A", "B", "C", "D", "E"];
  it("letra", () => expect(letraPorTecla("c", L)).toBe("C"));
  it("número", () => expect(letraPorTecla("2", L)).toBe("B"));
  it("fora da faixa", () => expect(letraPorTecla("6", L)).toBeNull());
  it("outra tecla", () => expect(letraPorTecla("x", L)).toBeNull());
});

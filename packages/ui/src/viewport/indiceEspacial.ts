/**
 * Índice espacial bidimensional sem dependência externa.
 *
 * Implementação: grid hash multi-célula. Cada item é inserido em todas as
 * células tocadas pelo seu bbox; itens com bbox gigante (mais de
 * MAX_CELULAS_POR_ITEM células) caem numa lista linear consultada junto.
 *
 * Tudo é calculado em coordenadas de mundo (inclusive UTM grande, ex.:
 * x = 500000, y = 7.500.000) usando Math.floor(coordenada / célula),
 * sem perda de precisão relevante.
 */
import type { BBox2D, Ponto2D } from "./renderers2d/tipos";

interface Entrada<T> {
  item: T;
  bbox: BBox2D;
  id: number;
}

const MAX_CELULAS_POR_ITEM = 256;
const TAMANHO_CELULA_PADRAO = 64;

function normalizarBBox(bbox: BBox2D): BBox2D | null {
  const { minX, minY, maxX, maxY } = bbox;
  if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
    return null;
  }
  return {
    minX: Math.min(minX, maxX),
    minY: Math.min(minY, maxY),
    maxX: Math.max(minX, maxX),
    maxY: Math.max(minY, maxY),
  };
}

function intersecta(a: BBox2D, b: BBox2D): boolean {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

export class IndiceEspacial<T> {
  private readonly celulas = new Map<number, Map<number, Entrada<T>[]>>();
  private readonly grandes: Entrada<T>[] = [];
  private readonly tamanhoCelula: number;
  private proximoId = 1;

  constructor(tamanhoCelula = TAMANHO_CELULA_PADRAO) {
    this.tamanhoCelula =
      Number.isFinite(tamanhoCelula) && tamanhoCelula > 0 ? tamanhoCelula : TAMANHO_CELULA_PADRAO;
  }

  inserir(item: T, bbox: BBox2D): void {
    const b = normalizarBBox(bbox);
    if (!b) return;
    const entrada: Entrada<T> = { item, bbox: b, id: this.proximoId++ };
    this.inserirEntrada(entrada);
  }

  inserirLote(itens: Array<{ item: T; bbox: BBox2D }>): void {
    for (const it of itens) this.inserir(it.item, it.bbox);
  }

  consultarBBox(bbox: BBox2D): T[] {
    const consulta = normalizarBBox(bbox);
    if (!consulta) return [];
    const vistos = new Set<number>();
    const resultado: T[] = [];
    const registrar = (entrada: Entrada<T>) => {
      if (vistos.has(entrada.id)) return;
      vistos.add(entrada.id);
      if (intersecta(entrada.bbox, consulta)) resultado.push(entrada.item);
    };

    const tamanho = this.tamanhoCelula;
    const minCellX = Math.floor(consulta.minX / tamanho);
    const maxCellX = Math.floor(consulta.maxX / tamanho);
    const minCellY = Math.floor(consulta.minY / tamanho);
    const maxCellY = Math.floor(consulta.maxY / tamanho);
    const nx = maxCellX - minCellX + 1;
    const ny = maxCellY - minCellY + 1;

    if (Number.isFinite(nx) && Number.isFinite(ny) && nx > 0 && ny > 0 && nx * ny <= MAX_CELULAS_POR_ITEM * 16) {
      for (let cx = minCellX; cx <= maxCellX; cx++) {
        const coluna = this.celulas.get(cx);
        if (!coluna) continue;
        for (let cy = minCellY; cy <= maxCellY; cy++) {
          const lista = coluna.get(cy);
          if (!lista) continue;
          for (let i = 0; i < lista.length; i++) registrar(lista[i]);
        }
      }
    } else {
      // consulta enorme: varre todas as células ocupadas (raro; evita laço absurdo).
      for (const coluna of this.celulas.values()) {
        for (const lista of coluna.values()) {
          for (let i = 0; i < lista.length; i++) {
            const e = lista[i];
            if (intersecta(e.bbox, consulta)) registrar(e);
          }
        }
      }
    }

    for (let i = 0; i < this.grandes.length; i++) registrar(this.grandes[i]);
    return resultado;
  }

  maisProximo(
    ponto: Ponto2D,
    raio: number,
    pontoDe: (item: T) => Ponto2D,
  ): { item: T; distancia: number } | null {
    if (!Number.isFinite(ponto.x) || !Number.isFinite(ponto.y)) return null;
    if (!Number.isFinite(raio) || raio < 0) return null;

    const caixa: BBox2D = {
      minX: ponto.x - raio,
      minY: ponto.y - raio,
      maxX: ponto.x + raio,
      maxY: ponto.y + raio,
    };
    const candidatos = this.consultarBBox(caixa);
    let melhor: { item: T; distancia: number } | null = null;
    for (let i = 0; i < candidatos.length; i++) {
      const item = candidatos[i];
      const p = pontoDe(item);
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const d = Math.hypot(p.x - ponto.x, p.y - ponto.y);
      if (d <= raio && (!melhor || d < melhor.distancia)) melhor = { item, distancia: d };
    }
    return melhor;
  }

  limpar(): void {
    this.celulas.clear();
    this.grandes.length = 0;
    this.proximoId = 1;
  }

  private inserirEntrada(entrada: Entrada<T>): void {
    const tamanho = this.tamanhoCelula;
    const b = entrada.bbox;
    const minCellX = Math.floor(b.minX / tamanho);
    const maxCellX = Math.floor(b.maxX / tamanho);
    const minCellY = Math.floor(b.minY / tamanho);
    const maxCellY = Math.floor(b.maxY / tamanho);
    const nx = maxCellX - minCellX + 1;
    const ny = maxCellY - minCellY + 1;

    if (!Number.isFinite(nx) || !Number.isFinite(ny) || nx <= 0 || ny <= 0) {
      this.grandes.push(entrada);
      return;
    }
    if (nx > MAX_CELULAS_POR_ITEM || ny > MAX_CELULAS_POR_ITEM || nx * ny > MAX_CELULAS_POR_ITEM) {
      this.grandes.push(entrada);
      return;
    }

    for (let cx = minCellX; cx <= maxCellX; cx++) {
      let coluna = this.celulas.get(cx);
      if (!coluna) {
        coluna = new Map<number, Entrada<T>[]>();
        this.celulas.set(cx, coluna);
      }
      for (let cy = minCellY; cy <= maxCellY; cy++) {
        let lista = coluna.get(cy);
        if (!lista) {
          lista = [];
          coluna.set(cy, lista);
        }
        lista.push(entrada);
      }
    }
  }
}

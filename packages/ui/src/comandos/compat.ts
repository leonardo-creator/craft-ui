/**
 * Compatibilidade de testids legados. As frentes antigas localizavam botões
 * por prefixo ("rb-selecionar", "guia-novo", "ribbon-calcular"); a convenção
 * nova é o id do comando puro (`data-testid={comando.testid ?? comando.id}`).
 * As superfícies (Ribbon, BarraFerramentas) aceitam `prefixoTestid` para
 * emitir os ids antigos sem renomear nada — e esta função pura reconstrói o
 * id legado a partir do prefixo + id do comando.
 */

/** Prefixos legados reconhecidos (já com o traço). */
export const PREFIXOS_LEGADOS = ["rb-", "guia-", "ribbon-"] as const;
export type PrefixoLegado = (typeof PREFIXOS_LEGADOS)[number];

/**
 * Reconstrói o testid legado: aceita o prefixo com ou sem o traço final
 * ("rb" e "rb-" produzem "rb-selecionar"). Prefixo vazio devolve o id puro
 * (a convenção nova). Pura e determinística.
 */
export function resolverTestid(prefixoLegado: string, idComando: string): string {
  if (prefixoLegado === "") return idComando;
  const p = prefixoLegado.endsWith("-") ? prefixoLegado : `${prefixoLegado}-`;
  return `${p}${idComando}`;
}

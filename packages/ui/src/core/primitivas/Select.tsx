"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { Fragment, useId, type ReactNode } from "react";

export interface OpcaoSelect {
  valor: string;
  rotulo: ReactNode;
  desabilitada?: boolean;
  grupo?: string;
}

export interface SelectProps {
  opcoes: OpcaoSelect[];
  valor?: string | null;
  valorInicial?: string | null;
  onChange?: (valor: string) => void;
  placeholder?: string;
  rotulo?: ReactNode;
  ariaLabel?: string;
  erro?: string | boolean;
  desabilitado?: boolean;
  id?: string;
  name?: string;
  className?: string;
  "data-testid"?: string;
}

type SecaoOpcoes = { grupo: string | null; opcoes: OpcaoSelect[] };

function agruparOpcoes(opcoes: OpcaoSelect[]): SecaoOpcoes[] {
  const secoes: SecaoOpcoes[] = [];
  const indices = new Map<string, number>();
  for (const opcao of opcoes) {
    const chave = opcao.grupo ?? "";
    let indice = indices.get(chave);
    if (indice === undefined) {
      indice = secoes.length;
      indices.set(chave, indice);
      secoes.push({ grupo: opcao.grupo ?? null, opcoes: [] });
    }
    secoes[indice].opcoes.push(opcao);
  }
  return secoes;
}
export function Select({
  opcoes,
  valor,
  valorInicial,
  onChange,
  placeholder = "Selecionar…",
  rotulo,
  ariaLabel,
  erro,
  desabilitado,
  id,
  name,
  className = "",
  "data-testid": dataTestId,
}: SelectProps) {
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const temErro = Boolean(erro);
  const textoErro = typeof erro === "string" ? erro : null;
  const itens = opcoes.map((opcao) => ({ label: opcao.rotulo, value: opcao.valor }));
  const secoes = agruparOpcoes(opcoes);

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {rotulo && (
        <label htmlFor={idCampo} className="text-[12px] text-texto-2">
          {rotulo}
        </label>
      )}
      <BaseSelect.Root
        value={valor === undefined ? undefined : valor}
        defaultValue={valorInicial ?? undefined}
        onValueChange={(novoValor) => {
          if (typeof novoValor === "string") onChange?.(novoValor);
        }}
        disabled={desabilitado}
        name={name}
        items={itens}
      >
        <BaseSelect.Trigger
          id={idCampo}
          data-testid={dataTestId}
          aria-label={ariaLabel}
          aria-invalid={temErro ? true : undefined}
          className={`flex h-8 w-full items-center justify-between gap-2 rounded-md border bg-painel px-2.5 text-left text-[12px] text-texto outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:border-texto-3 data-[popup-open]:border-acento data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 ${
            temErro ? "border-erro bg-erro-suave" : "border-linha-forte"
          }`}
        >
          <BaseSelect.Value placeholder={placeholder} className="truncate data-[placeholder]:text-texto-3" />
          <BaseSelect.Icon aria-hidden="true" className="shrink-0 text-texto-3">
            ▾
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner sideOffset={4} alignItemWithTrigger={false} className="z-[70]">
            <BaseSelect.Popup
              data-craft-overlay
              className="cr-overlay-nativo max-h-64 w-max min-w-[var(--anchor-width,160px)] overflow-auto rounded-lg border border-linha-forte bg-painel p-1 text-[12px] text-texto shadow-flutuante transition-[opacity,transform] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none"
            >
              <BaseSelect.List>
                {secoes.map((secao) => {
                  const conteudo = secao.opcoes.map((opcao) => {
                    const rotuloTexto = typeof opcao.rotulo === "string" ? opcao.rotulo : undefined;
                    return (
                      <BaseSelect.Item
                        key={opcao.valor}
                        value={opcao.valor}
                        label={rotuloTexto}
                        disabled={opcao.desabilitada}
                        className="relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-[12px] text-texto outline-none transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none data-[highlighted]:bg-acento-suave data-[selected]:text-acento data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45"
                      >
                        <BaseSelect.ItemText className="flex-1 truncate">{opcao.rotulo}</BaseSelect.ItemText>
                        <BaseSelect.ItemIndicator className="text-acento" aria-hidden="true">
                          ✓
                        </BaseSelect.ItemIndicator>
                      </BaseSelect.Item>
                    );
                  });

                  if (!secao.grupo) {
                    return <Fragment key="sem-grupo">{conteudo}</Fragment>;
                  }

                  return (
                    <BaseSelect.Group key={secao.grupo}>
                      <BaseSelect.GroupLabel className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wide text-texto-3">
                        {secao.grupo}
                      </BaseSelect.GroupLabel>
                      {conteudo}
                    </BaseSelect.Group>
                  );
                })}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
      {textoErro && (
        <p role="alert" className="text-[11px] text-erro">
          {textoErro}
        </p>
      )}
    </div>
  );
}
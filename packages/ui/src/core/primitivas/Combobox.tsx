"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface OpcaoCombobox {
  valor: string;
  rotulo: string;
  descricao?: string;
  grupo?: string;
  desabilitada?: boolean;
}

export interface ComboboxProps {
  opcoes: OpcaoCombobox[];
  rotulo?: ReactNode;
  ariaLabel?: string;
  placeholder?: string;
  placeholderBusca?: string;
  valor?: string | null;
  valorInicial?: string | null;
  valores?: string[];
  valoresIniciais?: string[];
  multiplo?: boolean;
  onChange?: (valor: string | null) => void;
  onChangeMultiplo?: (valores: string[]) => void;
  permitirCriacao?: boolean;
  aoCriar?: (texto: string) => void;
  erro?: string | boolean;
  desabilitado?: boolean;
  id?: string;
  name?: string;
  className?: string;
  textoVazio?: string;
  "data-testid"?: string;
}

type ItemLista = { tipo: "opcao"; opcao: OpcaoCombobox } | { tipo: "criar"; texto: string };

function normalizarBusca(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
export function Combobox({
  opcoes,
  rotulo,
  ariaLabel,
  placeholder = "Selecione…",
  placeholderBusca = "Buscar…",
  valor,
  valorInicial,
  valores,
  valoresIniciais,
  multiplo = false,
  onChange,
  onChangeMultiplo,
  permitirCriacao = false,
  aoCriar,
  erro,
  desabilitado = false,
  id,
  name,
  className = "",
  textoVazio = "Nenhum resultado",
  "data-testid": dataTestId,
}: ComboboxProps) {
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const idLista = `${idCampo}-lista`;
  const campoRef = useRef<HTMLDivElement>(null);

  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [valorInterno, setValorInterno] = useState<string | null>(valorInicial ?? null);
  const [valoresInternos, setValoresInternos] = useState<string[]>(valoresIniciais ?? []);
  const [indiceAtivo, setIndiceAtivo] = useState(0);

  const temErro = Boolean(erro);
  const textoErro = typeof erro === "string" ? erro : null;
  const valorAtual = multiplo ? null : valor !== undefined ? valor : valorInterno;
  const valoresAtuais = multiplo ? valores ?? valoresInternos : [];

  const termo = normalizarBusca(busca);
  const filtradas = useMemo(() => {
    if (!termo) return opcoes;
    return opcoes.filter((opcao) => {
      if (normalizarBusca(opcao.rotulo).includes(termo)) return true;
      if (opcao.descricao && normalizarBusca(opcao.descricao).includes(termo)) return true;
      if (opcao.grupo && normalizarBusca(opcao.grupo).includes(termo)) return true;
      return false;
    });
  }, [opcoes, termo]);

  const textoCriacao =
    permitirCriacao && busca.trim().length > 0 && !opcoes.some((opcao) => normalizarBusca(opcao.rotulo) === termo)
      ? busca.trim()
      : null;

  const itensVisiveis: ItemLista[] = filtradas.map((opcao) => ({ tipo: "opcao", opcao }));
  if (textoCriacao) itensVisiveis.push({ tipo: "criar", texto: textoCriacao });

  const primeiroSelecionavel = itensVisiveis.findIndex(
    (item) => item.tipo === "criar" || !item.opcao.desabilitada,
  );
  const itemAtivo = itensVisiveis[indiceAtivo];
  const indiceEfetivo =
    itemAtivo && (itemAtivo.tipo === "criar" || !itemAtivo.opcao.desabilitada)
      ? indiceAtivo
      : primeiroSelecionavel;
  const idAtivo = indiceEfetivo >= 0 ? `${idLista}-op-${indiceEfetivo}` : undefined;
  function rotuloDe(valorOpcao: string): string {
    return opcoes.find((opcao) => opcao.valor === valorOpcao)?.rotulo ?? valorOpcao;
  }

  function abrir() {
    if (desabilitado) return;
    setAberto(true);
  }

  function fechar() {
    setAberto(false);
    setBusca("");
  }

  function selecionar(opcao: OpcaoCombobox) {
    if (opcao.desabilitada) return;
    if (multiplo) {
      const jaSelecionado = valoresAtuais.includes(opcao.valor);
      const proximos = jaSelecionado
        ? valoresAtuais.filter((v) => v !== opcao.valor)
        : [...valoresAtuais, opcao.valor];
      if (valores === undefined) setValoresInternos(proximos);
      onChangeMultiplo?.(proximos);
      setBusca("");
      setIndiceAtivo(0);
    } else {
      if (valor === undefined) setValorInterno(opcao.valor);
      onChange?.(opcao.valor);
      fechar();
    }
  }

  function criar(texto: string) {
    aoCriar?.(texto);
    if (multiplo) {
      const proximos = valoresAtuais.includes(texto) ? valoresAtuais : [...valoresAtuais, texto];
      if (valores === undefined) setValoresInternos(proximos);
      onChangeMultiplo?.(proximos);
      setBusca("");
      setIndiceAtivo(0);
    } else {
      if (valor === undefined) setValorInterno(texto);
      onChange?.(texto);
      fechar();
    }
  }

  function remover(valorOpcao: string) {
    const proximos = valoresAtuais.filter((v) => v !== valorOpcao);
    if (valores === undefined) setValoresInternos(proximos);
    onChangeMultiplo?.(proximos);
  }
  function moverAtivo(direcao: 1 | -1) {
    if (!itensVisiveis.length) return;
    let indice = indiceEfetivo >= 0 ? indiceEfetivo : 0;
    for (let passo = 0; passo < itensVisiveis.length; passo++) {
      indice = (indice + direcao + itensVisiveis.length) % itensVisiveis.length;
      const item = itensVisiveis[indice];
      if (item.tipo === "criar" || !item.opcao.desabilitada) {
        setIndiceAtivo(indice);
        return;
      }
    }
  }

  function aoTeclar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!aberto) {
        abrir();
        setIndiceAtivo(0);
      } else {
        moverAtivo(1);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberto) {
        abrir();
        setIndiceAtivo(0);
      } else {
        moverAtivo(-1);
      }
      return;
    }
    if (e.key === "Enter") {
      if (!aberto) return;
      const item = indiceEfetivo >= 0 ? itensVisiveis[indiceEfetivo] : undefined;
      if (!item) return;
      e.preventDefault();
      if (item.tipo === "criar") criar(item.texto);
      else selecionar(item.opcao);
      return;
    }
    if (e.key === "Escape") {
      if (!aberto) return;
      e.preventDefault();
      e.stopPropagation();
      fechar();
    }
  }

  const textoExibido = aberto ? busca : multiplo ? busca : valorAtual != null ? rotuloDe(valorAtual) : busca;
  const estaSelecionado = (valorOpcao: string) =>
    multiplo ? valoresAtuais.includes(valorOpcao) : valorAtual === valorOpcao;
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {rotulo && (
        <label htmlFor={idCampo} className="text-[12px] text-texto-2">
          {rotulo}
        </label>
      )}
      <BasePopover.Root
        open={aberto}
        onOpenChange={(abertoNovo) => {
          if (desabilitado) return;
          if (abertoNovo) setAberto(true);
          else fechar();
        }}
      >
        <div
          ref={campoRef}
          data-testid={dataTestId}
          aria-invalid={temErro ? true : undefined}
          onClick={() => abrir()}
          className={`flex min-h-8 w-full cursor-text flex-wrap items-center gap-1 rounded-md border bg-painel px-2 py-1 text-[12px] text-texto transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none focus-within:border-acento ${
            temErro ? "border-erro bg-erro-suave" : "border-linha-forte hover:border-texto-3"
          } ${desabilitado ? "cursor-not-allowed opacity-50" : ""}`}
        >
          {multiplo && valoresAtuais.length > 0 && (
            <span className="flex flex-wrap items-center gap-1">
              {valoresAtuais.map((valorChip) => (
                <span
                  key={valorChip}
                  className="inline-flex items-center gap-1 rounded border border-acento-borda bg-acento-suave px-1.5 py-0.5 text-[11px] text-acento"
                >
                  {rotuloDe(valorChip)}
                  <button
                    type="button"
                    aria-label={`Remover ${rotuloDe(valorChip)}`}
                    disabled={desabilitado}
                    onClick={(e) => {
                      e.stopPropagation();
                      remover(valorChip);
                    }}
                    className="inline-flex h-3.5 w-3.5 items-center justify-center rounded text-[11px] leading-none text-acento transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:bg-painel"
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </span>
              ))}
            </span>
          )}
          <input
            id={idCampo}
            role="combobox"
            type="text"
            autoComplete="off"
            disabled={desabilitado}
            aria-label={ariaLabel ?? (typeof rotulo === "string" ? rotulo : undefined)}
            aria-expanded={aberto}
            aria-controls={aberto ? idLista : undefined}
            aria-autocomplete="list"
            aria-activedescendant={aberto ? idAtivo : undefined}
            aria-invalid={temErro ? true : undefined}
            placeholder={multiplo ? placeholderBusca : placeholder}
            value={textoExibido}
            onChange={(e) => {
              setBusca(e.target.value);
              setIndiceAtivo(0);
              abrir();
            }}
            onClick={(e) => {
              e.stopPropagation();
              abrir();
            }}
            onKeyDown={aoTeclar}
            className="min-w-[80px] flex-1 bg-transparent text-[12px] text-texto outline-none placeholder:text-texto-3 disabled:cursor-not-allowed"
          />
        </div>
        {name && multiplo && valoresAtuais.map((valorAtualMultiplo) => (
          <input key={valorAtualMultiplo} type="hidden" name={name} value={valorAtualMultiplo} />
        ))}
        {name && !multiplo && <input type="hidden" name={name} value={valorAtual ?? ""} />}
        <BasePopover.Portal>
          <BasePopover.Positioner anchor={campoRef} side="bottom" align="start" sideOffset={4} className="z-[70]">
            <BasePopover.Popup
              data-craft-overlay
              className="cr-overlay-nativo w-[var(--anchor-width)] min-w-[200px] max-w-[min(420px,calc(100vw-16px))] rounded-lg border border-linha-forte bg-painel p-1 text-[12px] text-texto shadow-flutuante transition-[opacity,transform] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none"
            >
              <div
                id={idLista}
                role="listbox"
                aria-label={typeof rotulo === "string" ? rotulo : ariaLabel}
                className="max-h-64 overflow-auto"
              >
                {itensVisiveis.length === 0 && (
                  <p className="px-2 py-1.5 text-[12px] text-texto-3">{textoVazio}</p>
                )}
                {itensVisiveis.map((item, indice) => {
                  const ativo = indice === indiceEfetivo;
                  if (item.tipo === "criar") {
                    return (
                      <div
                        key="__criar__"
                        id={`${idLista}-op-${indice}`}
                        role="option"
                        aria-selected={false}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => criar(item.texto)}
                        className={`flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-[12px] text-acento ${
                          ativo ? "bg-acento-suave" : ""
                        }`}
                      >
                        <span aria-hidden="true">+</span>
                        <span className="flex-1 truncate">Criar “{item.texto}”</span>
                      </div>
                    );
                  }

                  const opcao = item.opcao;
                  const selecionado = estaSelecionado(opcao.valor);
                  return (
                    <div
                      key={opcao.valor}
                      id={`${idLista}-op-${indice}`}
                      role="option"
                      aria-selected={selecionado}
                      aria-disabled={opcao.desabilitada || undefined}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selecionar(opcao)}
                      className={`flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-[12px] ${
                        opcao.desabilitada ? "cursor-not-allowed text-texto-3 opacity-50" : "text-texto"
                      } ${ativo && !opcao.desabilitada ? "bg-acento-suave" : ""} ${
                        selecionado && !opcao.desabilitada ? "text-acento" : ""
                      }`}
                    >
                      <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center text-acento" aria-hidden="true">
                        {selecionado ? "✓" : ""}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{opcao.rotulo}</span>
                        {opcao.descricao && (
                          <span className="block truncate text-[11px] text-texto-3">{opcao.descricao}</span>
                        )}
                      </span>
                      {opcao.grupo && <span className="shrink-0 text-[10px] text-texto-3">{opcao.grupo}</span>}
                    </div>
                  );
                })}
              </div>
            </BasePopover.Popup>
          </BasePopover.Positioner>
        </BasePopover.Portal>
      </BasePopover.Root>
      {textoErro && (
        <p role="alert" className="text-[11px] text-erro">
          {textoErro}
        </p>
      )}
    </div>
  );
}
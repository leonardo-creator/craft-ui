"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Icone, type NomeIcone } from "../../base/icones";

export interface ItemSidebarNav {
  id: string;
  rotulo: ReactNode;
  icone?: NomeIcone;
  href?: string;
  ativo?: boolean;
  aoClicar?: () => void;
  etiqueta?: ReactNode;
}

export interface TrilhaAppShell {
  id?: string;
  rotulo: ReactNode;
  href?: string;
  aoClicar?: () => void;
}

export interface SidebarNavProps {
  itens: ItemSidebarNav[];
  titulo?: ReactNode;
  iconeTitulo?: NomeIcone;
  recolhida?: boolean;
  onAlternarRecolher?: () => void;
  ariaLabel?: string;
  className?: string;
}

export function SidebarNav({
  itens,
  titulo,
  iconeTitulo,
  recolhida = false,
  onAlternarRecolher,
  ariaLabel = "Navegação principal",
  className = "",
}: SidebarNavProps) {
  return (
    <nav
      aria-label={ariaLabel}
      data-recolhida={recolhida ? "true" : "false"}
      className={`flex h-full flex-col border-r border-linha bg-painel transition-[width] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none ${
        recolhida ? "w-14" : "w-56"
      } ${className}`}
    >
      <div className={`flex h-12 shrink-0 items-center gap-2 border-b border-linha ${recolhida ? "justify-center px-0" : "px-3"}`}>
        {iconeTitulo && <Icone nome={iconeTitulo} tamanho={18} className="shrink-0 text-acento" />}
        {!recolhida && titulo && <span className="truncate text-[13px] font-semibold text-texto">{titulo}</span>}
      </div>      <ul className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-1.5">
        {itens.map((item) => {
          const rotuloTexto = typeof item.rotulo === "string" ? item.rotulo : undefined;
          const conteudo = (
            <>
              {item.icone && <Icone nome={item.icone} tamanho={16} className="shrink-0" />}
              {!recolhida && <span className="min-w-0 flex-1 truncate">{item.rotulo}</span>}
              {!recolhida && item.etiqueta}
            </>
          );
          const classe = `flex h-8 w-full items-center gap-2 rounded-md text-[12px] transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none ${
            recolhida ? "justify-center px-0" : "px-2"
          } ${item.ativo ? "bg-acento-suave text-acento" : "text-texto-2 hover:bg-painel-2 hover:text-texto"}`;
          return (
            <li key={item.id}>
              {item.href ? (
                <a
                  href={item.href}
                  onClick={item.aoClicar}
                  aria-current={item.ativo ? "page" : undefined}
                  aria-label={recolhida ? rotuloTexto : undefined}
                  title={recolhida ? rotuloTexto : undefined}
                  className={classe}
                >
                  {conteudo}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={item.aoClicar}
                  aria-current={item.ativo ? "page" : undefined}
                  aria-label={recolhida ? rotuloTexto : undefined}
                  title={recolhida ? rotuloTexto : undefined}
                  className={classe}
                >
                  {conteudo}
                </button>
              )}
            </li>
          );
        })}
      </ul>      {onAlternarRecolher && (
        <button
          type="button"
          onClick={onAlternarRecolher}
          aria-label={recolhida ? "Expandir barra lateral" : "Recolher barra lateral"}
          aria-expanded={!recolhida}
          className="flex h-10 shrink-0 items-center justify-center gap-1.5 border-t border-linha text-texto-3 transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:bg-painel-2 hover:text-texto"
        >
          <Icone nome="barra" tamanho={15} />
          {!recolhida && <span className="text-[11px]">Recolher</span>}
        </button>
      )}
    </nav>
  );
}

export interface AppShellProps {
  itens: ItemSidebarNav[];
  children: ReactNode;
  titulo?: ReactNode;
  iconeTitulo?: NomeIcone;
  breadcrumbs?: TrilhaAppShell[];
  acoes?: ReactNode;
  atalhoColapsar?: boolean;
  colapsadaInicial?: boolean;
  ariaLabel?: string;
  className?: string;
  "data-testid"?: string;
}

export function AppShell({
  itens,
  children,
  titulo,
  iconeTitulo,
  breadcrumbs,
  acoes,
  atalhoColapsar = true,
  colapsadaInicial = false,
  ariaLabel,
  className = "",
  "data-testid": dataTestId,
}: AppShellProps) {
  const [colapsada, setColapsada] = useState(colapsadaInicial);
  const [drawerAberto, setDrawerAberto] = useState(false);

  useEffect(() => {
    function aoTeclar(e: globalThis.KeyboardEvent) {
      if (atalhoColapsar && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setColapsada((atual) => !atual);
      }
      if (e.key === "Escape") setDrawerAberto(false);
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [atalhoColapsar]);
  return (
    <div data-testid={dataTestId} className={`flex min-h-screen bg-fundo text-texto ${className}`}>
      <aside className="hidden shrink-0 md:flex">
        <SidebarNav
          itens={itens}
          titulo={titulo}
          iconeTitulo={iconeTitulo}
          recolhida={colapsada}
          onAlternarRecolher={() => setColapsada((atual) => !atual)}
          ariaLabel={ariaLabel}
        />
      </aside>
      {drawerAberto && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-texto/20" onClick={() => setDrawerAberto(false)} aria-hidden="true" />
          <div className="relative z-10 flex h-full">
            <SidebarNav itens={itens} titulo={titulo} iconeTitulo={iconeTitulo} ariaLabel={ariaLabel} />
            <button
              type="button"
              aria-label="Fechar navegação"
              onClick={() => setDrawerAberto(false)}
              className="m-2 flex h-8 w-8 items-center justify-center rounded-md border border-linha-forte bg-painel text-texto-2 hover:bg-painel-2 hover:text-texto"
            >
              <Icone nome="fechar" tamanho={16} />
            </button>
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-linha bg-painel px-3 md:px-4">
          <button
            type="button"
            aria-label="Abrir navegação"
            onClick={() => setDrawerAberto(true)}
            className="flex h-8 w-8 items-center justify-center rounded-md text-texto-2 hover:bg-painel-2 hover:text-texto md:hidden"
          >
            <Icone nome="barra" tamanho={16} />
          </button>
          <div className="min-w-0 flex-1">            {breadcrumbs && breadcrumbs.length > 0 && (
              <nav aria-label="Trilha de navegação">
                <ol className="flex min-w-0 items-center gap-1 text-[11px] text-texto-3">
                  {breadcrumbs.map((item, indice) => {
                    const ultimo = indice === breadcrumbs.length - 1;
                    return (
                      <li key={item.id ?? indice} className="flex min-w-0 items-center gap-1">
                        {indice > 0 && <Icone nome="seta" tamanho={11} className="shrink-0 text-texto-3" />}
                        {item.href ? (
                          <a href={item.href} onClick={item.aoClicar} className="truncate hover:text-texto">
                            {item.rotulo}
                          </a>
                        ) : (
                          <span className={`truncate ${ultimo ? "text-texto-2" : ""}`}>{item.rotulo}</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>
            )}
            {titulo && !(breadcrumbs && breadcrumbs.length > 0) && (
              <div className="truncate text-[13px] font-semibold text-texto">{titulo}</div>
            )}
          </div>
          {acoes && <div className="flex shrink-0 items-center gap-1.5">{acoes}</div>}
        </header>
        <main className="min-w-0 flex-1 overflow-x-hidden p-3 md:p-4">{children}</main>
      </div>
    </div>
  );
}
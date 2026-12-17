"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icone } from "../../base/icones";
import { formatarBytes, validarArquivo, type RegrasArquivo } from "../../web/logica";

export interface ArquivoDropzone {
  id: string;
  arquivo: File;
  erro: string | null;
  progresso?: number;
  previewUrl?: string | null;
}

export interface DropzoneProps extends RegrasArquivo {
  arquivos?: ArquivoDropzone[];
  onChange?: (arquivos: ArquivoDropzone[]) => void;
  multiplo?: boolean;
  instrucao?: ReactNode;
  ajuda?: ReactNode;
  className?: string;
  "data-testid"?: string;
}

function criarPreview(arquivo: File): string | null {
  if (!arquivo.type.startsWith("image/")) return null;
  if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return null;
  try {
    return URL.createObjectURL(arquivo);
  } catch {
    return null;
  }
}

export function Dropzone({
  aceitar = [],
  maxBytes,
  arquivos,
  onChange,
  multiplo = true,
  instrucao,
  ajuda,
  className = "",
  "data-testid": dataTestId,
}: DropzoneProps) {
  const [internos, setInternos] = useState<ArquivoDropzone[]>([]);
  const [sobre, setSobre] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const criados = useRef<Set<string>>(new Set());
  const sequencia = useRef(0);
  const idLimites = useId();
  const lista = arquivos ?? internos;
  const regras: RegrasArquivo = { aceitar, maxBytes };
  function revogar(url: string | null | undefined) {
    if (!url || !criados.current.has(url)) return;
    if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url);
    criados.current.delete(url);
  }

  function definir(nova: ArquivoDropzone[]) {
    const ids = new Set(nova.map((item) => item.id));
    for (const item of lista) {
      if (!ids.has(item.id)) revogar(item.previewUrl);
    }
    if (arquivos === undefined) setInternos(nova);
    onChange?.(nova);
  }

  useEffect(() => {
    const urls = criados.current;
    return () => {
      if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
        urls.forEach((url) => URL.revokeObjectURL(url));
      }
      urls.clear();
    };
  }, []);

  function receber(listaArquivos: FileList | null) {
    if (!listaArquivos?.length) return;
    const todos = Array.from(listaArquivos);
    const selecionados = multiplo ? todos : todos.slice(0, 1);
    const novos: ArquivoDropzone[] = selecionados.map((arquivo) => {
      const previewUrl = criarPreview(arquivo);
      if (previewUrl) criados.current.add(previewUrl);
      return {
        id: `arquivo-${Date.now()}-${++sequencia.current}`,
        arquivo,
        erro: validarArquivo({ nome: arquivo.name, tamanho: arquivo.size, tipo: arquivo.type }, regras),
        previewUrl,
      };
    });
    definir(multiplo ? [...lista, ...novos] : novos);
  }

  const limites = [aceitar.length ? aceitar.join(", ") : null, maxBytes ? `até ${formatarBytes(maxBytes)}` : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className={className}>
      <div
        data-testid={dataTestId}
        role="region"
        aria-label="Área de envio de arquivos"
        aria-describedby={limites ? idLimites : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setSobre(true);
        }}
        onDragLeave={() => setSobre(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSobre(false);
          receber(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors duration-[var(--cr-dur-base)] motion-reduce:transition-none ${
          sobre ? "border-acento bg-acento-suave" : "border-linha-forte bg-painel-2"
        }`}
      >
        <Icone nome="upload" tamanho={22} className={sobre ? "text-acento" : "text-texto-3"} />
        <p className="mt-2 text-[13px] text-texto">
          {instrucao ?? "Arraste os arquivos para cá"} ou{" "}
          <button type="button" onClick={() => inputRef.current?.click()} className="font-semibold text-acento underline underline-offset-2">
            escolha no computador
          </button>
        </p>
        {limites && (
          <p id={idLimites} className="mt-1 text-[11.5px] text-texto-3">
            {limites}
          </p>
        )}
        {ajuda && <p className="mt-1 text-[11.5px] text-texto-2">{ajuda}</p>}
        <input
          ref={inputRef}
          type="file"
          hidden
          multiple={multiplo}
          accept={aceitar.join(",") || undefined}
          aria-label={multiplo ? "Selecionar arquivos" : "Selecionar arquivo"}
          onChange={(e) => {
            receber(e.target.files);
            e.target.value = "";
          }}
        />
      </div>      {lista.length > 0 && (
        <ul className="mt-2 divide-y divide-linha rounded-lg border border-linha bg-painel">
          {lista.map((item) => {
            const progresso = typeof item.progresso === "number" ? Math.min(100, Math.max(0, item.progresso)) : null;
            return (
              <li key={item.id} data-erro={item.erro ? "true" : "false"} className="flex items-start gap-2.5 px-2.5 py-2 text-[12px]">
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt={`Pré-visualização de ${item.arquivo.name}`}
                    className="h-10 w-10 shrink-0 rounded-md border border-linha object-cover"
                  />
                ) : (
                  <Icone
                    nome={item.erro ? "alerta" : "arquivo"}
                    tamanho={16}
                    className={`mt-0.5 shrink-0 ${item.erro ? "text-erro" : "text-texto-3"}`}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-texto">{item.arquivo.name}</div>
                  <div className={`text-[11px] ${item.erro ? "text-erro" : "text-texto-3"}`}>
                    {item.erro ?? formatarBytes(item.arquivo.size)}
                  </div>                  {progresso !== null && (
                    <div
                      role="progressbar"
                      aria-label={`Progresso de ${item.arquivo.name}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progresso}
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-painel-2"
                    >
                      <div
                        className="h-full rounded-full bg-acento transition-[width] duration-[var(--cr-dur-base)] ease-[var(--cr-ease-out)] motion-reduce:transition-none"
                        style={{ width: `${progresso}%` }}
                      />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => definir(lista.filter((outro) => outro.id !== item.id))}
                  aria-label={`Remover ${item.arquivo.name}`}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-texto-3 transition-colors duration-[var(--cr-dur-micro)] motion-reduce:transition-none hover:bg-painel-2 hover:text-texto"
                >
                  <Icone nome="fechar" tamanho={13} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
/**
 * EnvioArquivo — área de soltar + botão, valida formato/tamanho na hora e lista
 * os arquivos com o erro de cada um. Visto em: geraddor-kml (excel-upload),
 * melhor-rota (excel-import), relatório de pendências (image-uploader),
 * flashcard (import-dialog), gestaooficina (import-clients-dialog),
 * rdo (MidiaSection), controle-pessoal (FotosMapa).
 */
import { useId, useRef, useState, type ReactNode } from "react";
import { Icone } from "../base/icones";
import { formatarBytes, validarArquivo, type RegrasArquivo } from "./logica";

export interface ArquivoEnviado {
  arquivo: File;
  erro: string | null;
}

export function EnvioArquivo({
  aceitar = [],
  maxBytes,
  multiplo = false,
  instrucao = "Arraste o arquivo para cá",
  ajuda,
  arquivos,
  onChange,
}: RegrasArquivo & {
  multiplo?: boolean;
  instrucao?: ReactNode;
  /** Ex.: "Colunas: nome, latitude, longitude". */
  ajuda?: ReactNode;
  arquivos: ArquivoEnviado[];
  onChange: (lista: ArquivoEnviado[]) => void;
}) {
  const [sobre, setSobre] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const regras = { aceitar, maxBytes };
  function receber(lista: FileList | null) {
    if (!lista?.length) return;
    const novos = [...lista].map((f) => ({ arquivo: f, erro: validarArquivo({ nome: f.name, tamanho: f.size, tipo: f.type }, regras) }));
    onChange(multiplo ? [...arquivos, ...novos] : novos.slice(0, 1));
  }
  const limites = [aceitar.length ? aceitar.join(", ") : null, maxBytes ? `até ${formatarBytes(maxBytes)}` : null].filter(Boolean).join(" · ");
  return (
    <div>
      <div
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
        className={`flex flex-col items-center border border-dashed px-4 py-6 text-center ${sobre ? "border-acento bg-acento-suave" : "border-linha-forte bg-painel-2"}`}
      >
        <Icone nome="enviar" tamanho={22} className={sobre ? "text-acento" : "text-texto-3"} />
        <p className="mt-2 text-[13px] text-texto">
          {instrucao} ou{" "}
          <button type="button" onClick={() => input.current?.click()} className="font-semibold text-acento underline underline-offset-2">
            escolha no computador
          </button>
        </p>
        {limites && (
          <p id={`${id}-lim`} className="mt-1 text-[11.5px] text-texto-3">
            {limites}
          </p>
        )}
        {ajuda && <p className="mt-1 text-[11.5px] text-texto-2">{ajuda}</p>}
        <input
          ref={input}
          type="file"
          hidden
          multiple={multiplo}
          accept={aceitar.join(",") || undefined}
          aria-describedby={limites ? `${id}-lim` : undefined}
          onChange={(e) => {
            receber(e.target.files);
            e.target.value = ""; // permite escolher o mesmo arquivo de novo
          }}
        />
      </div>
      {arquivos.length > 0 && (
        <ul className="mt-2 divide-y divide-linha border border-linha bg-painel">
          {arquivos.map((a, i) => (
            <li key={`${a.arquivo.name}-${i}`} className="flex items-center gap-2 px-2.5 py-2 text-[12px]">
              <Icone nome={a.erro ? "alerta" : "arquivo"} tamanho={15} className={a.erro ? "shrink-0 text-erro" : "shrink-0 text-texto-3"} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-texto">{a.arquivo.name}</div>
                <div className={a.erro ? "text-erro" : "text-texto-3"}>{a.erro ?? formatarBytes(a.arquivo.size)}</div>
              </div>
              <button
                type="button"
                onClick={() => onChange(arquivos.filter((_, j) => j !== i))}
                aria-label={`Remover ${a.arquivo.name}`}
                className="flex h-6 w-6 shrink-0 items-center justify-center text-texto-3 hover:bg-painel-2 hover:text-texto"
              >
                <Icone nome="fechar" tamanho={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

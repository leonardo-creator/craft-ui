import { useState, type ReactNode } from "react";
import { Icone } from "@craft/ui";

export function CabecalhoPagina({
  sobretitulo,
  titulo,
  resumo,
  complemento,
}: {
  sobretitulo: string;
  titulo: string;
  resumo: ReactNode;
  complemento?: ReactNode;
}) {
  return (
    <header className="max-w-[74ch]">
      <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-acento">{sobretitulo}</p>
      <h1 className="titulo-vitrine mt-2 text-[32px] leading-[1.05] font-extrabold text-texto sm:text-[42px]">{titulo}</h1>
      <p className="mt-4 text-[14.5px] leading-relaxed text-texto-2">{resumo}</p>
      {complemento && <div className="mt-4">{complemento}</div>}
    </header>
  );
}

export function BotaoCopiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  function marcar() {
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 1600);
  }

  function copiar() {
    const fallback = () => {
      const area = document.createElement("textarea");
      area.value = texto;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        if (document.execCommand("copy")) marcar();
      } finally {
        document.body.removeChild(area);
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(texto).then(marcar, fallback);
    } else {
      fallback();
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      aria-label="Copiar código"
      className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-linha bg-painel px-2 text-[11.5px] text-texto-2 transition-colors hover:border-acento hover:text-acento"
    >
      <Icone nome={copiado ? "ok" : "copiar"} tamanho={13} />
      {copiado ? "Copiado" : "Copiar código"}
    </button>
  );
}

export function BlocoCodigo({
  codigo,
  legenda = "exemplo de uso",
  className = "",
}: {
  codigo: string;
  legenda?: string;
  className?: string;
}) {
  const texto = codigo.trim();
  return (
    <div className={`min-w-0 overflow-hidden rounded-md border border-linha bg-painel ${className}`}>
      <div className="flex items-center justify-between gap-2 border-b border-linha bg-painel-2 px-3 py-1">
        <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-texto-3">{legenda}</span>
        <BotaoCopiar texto={texto} />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[11.5px] leading-relaxed text-texto-2">{texto}</pre>
    </div>
  );
}

export function Secao({
  id,
  titulo,
  descricao,
  children,
  className = "",
}: {
  id?: string;
  titulo: string;
  descricao?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`min-w-0 border-b border-linha pb-8 last:border-b-0 ${className}`}>
      <header className="mb-3 max-w-[74ch]">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-texto">{titulo}</h2>
        {descricao && <p className="mt-1 text-[13px] leading-relaxed text-texto-2">{descricao}</p>}
      </header>
      {children}
    </section>
  );
}

export function BlocoDemo({
  titulo,
  descricao,
  codigo,
  children,
  previewClassName = "papel p-4 sm:p-5",
  className = "",
}: {
  titulo: string;
  descricao?: ReactNode;
  codigo?: string;
  children: ReactNode;
  previewClassName?: string;
  className?: string;
}) {
  return (
    <section className={`min-w-0 border-b border-linha pb-8 last:border-b-0 ${className}`}>
      <header className="mb-3 max-w-[74ch]">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-texto">{titulo}</h2>
        {descricao && <p className="mt-1 text-[13px] leading-relaxed text-texto-2">{descricao}</p>}
      </header>
      <div className="min-w-0 overflow-hidden rounded-md border border-linha bg-painel">
        <div className={previewClassName}>{children}</div>
        {codigo && (
          <div className="min-w-0 border-t border-linha bg-painel-2">
            <div className="flex items-center justify-between gap-2 border-b border-linha px-3 py-1">
              <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-texto-3">exemplo de uso</span>
              <BotaoCopiar texto={codigo.trim()} />
            </div>
            <pre className="overflow-x-auto p-3 font-mono text-[11.5px] leading-relaxed text-texto-2">{codigo.trim()}</pre>
          </div>
        )}
      </div>
    </section>
  );
}

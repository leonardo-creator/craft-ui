/**
 * Acesso: CampoSenha (mostrar/ocultar, Caps Lock, força) e FormularioAcesso (entrar).
 * Visto em 9 apps: conformidade (login/register/reset), projectobra (auth-layout,
 * change-password), flashcard, gestaooficina (password-form), saneacontrol
 * (RegistroForm, RedefinirForm), controle-pessoal, intelectus, enem, rdo.
 *
 * O componente não guarda nem envia credencial: entrega usuário/senha para o
 * `onEntrar` do app, que fala com o próprio backend.
 */
import { useId, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { Icone } from "../base/icones";
import { forcaSenha } from "./logica";

const CAMPO = "h-8 w-full border border-linha-forte bg-painel px-2 text-[13px] text-texto outline-none placeholder:text-texto-3 hover:border-texto-3 focus:border-acento aria-[invalid=true]:border-erro";

export function CampoSenha({
  mostrarForca,
  className = "",
  ...resto
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { mostrarForca?: boolean }) {
  const [visivel, setVisivel] = useState(false);
  const [caps, setCaps] = useState(false);
  const id = useId();
  const f = mostrarForca ? forcaSenha(String(resto.value ?? "")) : null;
  const corForca = ["", "bg-erro", "bg-alerta", "bg-acento", "bg-sucesso"];
  return (
    <div className={className}>
      <div className="relative">
        <input
          {...resto}
          type={visivel ? "text" : "password"}
          aria-describedby={[resto["aria-describedby"], caps ? `${id}-caps` : "", f?.nivel ? `${id}-forca` : ""].filter(Boolean).join(" ") || undefined}
          onKeyUp={(e) => {
            setCaps(e.getModifierState?.("CapsLock") ?? false);
            resto.onKeyUp?.(e);
          }}
          className={`${CAMPO} pr-9`}
        />
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visivel}
          className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-texto-3 hover:text-texto"
        >
          <Icone nome={visivel ? "olhoFechado" : "olho"} tamanho={15} />
        </button>
      </div>
      {caps && (
        <p id={`${id}-caps`} className="mt-1 text-[11px] text-alerta">
          Caps Lock está ligado.
        </p>
      )}
      {f && f.nivel > 0 && (
        <div id={`${id}-forca`} className="mt-1.5">
          <div className="flex gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={`h-1 flex-1 ${n <= f.nivel ? corForca[f.nivel] : "bg-linha"}`} />
            ))}
          </div>
          <p className="mt-1 text-[11px] text-texto-2">
            Senha {f.rotulo.toLowerCase()}
            {f.falta.length > 0 && f.nivel < 4 ? `: ${f.falta[0]}.` : "."}
          </p>
        </div>
      )}
    </div>
  );
}

export function FormularioAcesso({
  titulo = "Entrar",
  subtitulo,
  marca,
  rotuloUsuario = "E-mail",
  tipoUsuario = "email",
  onEntrar,
  erro,
  carregando,
  esqueci,
  rodape,
  nivelTitulo = 1,
  focarAoAbrir = true,
}: {
  titulo?: ReactNode;
  subtitulo?: ReactNode;
  /** Logo do app. */
  marca?: ReactNode;
  rotuloUsuario?: string;
  tipoUsuario?: "email" | "text";
  onEntrar: (usuario: string, senha: string) => void;
  /** Mensagem do backend (ex.: "E-mail ou senha não conferem."). */
  erro?: string | null;
  carregando?: boolean;
  /** Link "Esqueci minha senha". */
  esqueci?: ReactNode;
  /** "Não tem conta? Criar conta" etc. */
  rodape?: ReactNode;
  /** 1 numa tela de login própria; 2 ou 3 quando o formulário fica dentro de outra página. */
  nivelTitulo?: 1 | 2 | 3;
  /** Põe o cursor no primeiro campo ao abrir (desligue quando o formulário não é o foco da página). */
  focarAoAbrir?: boolean;
}) {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [faltando, setFaltando] = useState<"usuario" | "senha" | null>(null);
  const id = useId();
  const H = `h${nivelTitulo}` as "h1" | "h2" | "h3";
  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!usuario.trim()) return setFaltando("usuario");
    if (!senha) return setFaltando("senha");
    setFaltando(null);
    onEntrar(usuario.trim(), senha);
  }
  const msg = faltando === "usuario" ? `Preencha o ${rotuloUsuario.toLowerCase()}.` : faltando === "senha" ? "Preencha a senha." : erro;
  return (
    <form onSubmit={enviar} noValidate aria-busy={carregando} className="w-full max-w-sm border border-linha bg-painel p-6 shadow-flutuante">
      {marca && <div className="mb-5">{marca}</div>}
      <H className="text-[18px] font-semibold text-texto">{titulo}</H>
      {subtitulo && <p className="mt-1 text-[12.5px] text-texto-2">{subtitulo}</p>}
      {msg && (
        <div role="alert" className="mt-4 flex items-start gap-2 border border-erro/40 bg-erro-suave px-2.5 py-2 text-[12px] text-erro">
          <Icone nome="alerta" tamanho={15} className="mt-px shrink-0" />
          {msg}
        </div>
      )}
      <label htmlFor={`${id}-u`} className="mt-4 block text-[12px] font-medium text-texto-2">
        {rotuloUsuario}
      </label>
      <input
        id={`${id}-u`}
        type={tipoUsuario}
        autoComplete={tipoUsuario === "email" ? "email" : "username"}
        value={usuario}
        onChange={(e) => setUsuario(e.target.value)}
        aria-invalid={faltando === "usuario"}
        autoFocus={focarAoAbrir}
        className={`${CAMPO} mt-1`}
      />
      <div className="mt-3 flex items-baseline justify-between">
        <label htmlFor={`${id}-s`} className="text-[12px] font-medium text-texto-2">
          Senha
        </label>
        {esqueci && <span className="text-[11.5px]">{esqueci}</span>}
      </div>
      <CampoSenha id={`${id}-s`} autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} aria-invalid={faltando === "senha"} className="mt-1" />
      <button
        type="submit"
        disabled={carregando}
        className="mt-5 flex h-9 w-full items-center justify-center gap-2 border border-acento bg-acento text-[13px] font-semibold text-white hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
      >
        {carregando && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" aria-hidden="true" />}
        {carregando ? "Entrando…" : "Entrar"}
      </button>
      {rodape && <div className="mt-4 text-center text-[12px] text-texto-2">{rodape}</div>}
    </form>
  );
}

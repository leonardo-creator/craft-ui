/**
 * Miniaturas desenhadas de cada componente para as pranchas da página inicial.
 * SVG puro com os tokens --cr-* (funciona nos dois temas e não abre contexto WebGL).
 */
import type { ReactNode } from "react";

const c = (t: string) => `var(--cr-${t})`;
const MONO = "var(--font-mono)";
const SANS = "var(--font-sans)";

function Txt({ x, y, children, t = "texto-2", s = 9, w = 400, mono, a }: { x: number; y: number; children: ReactNode; t?: string; s?: number; w?: number; mono?: boolean; a?: "end" | "middle" }) {
  return (
    <text x={x} y={y} fill={c(t)} fontSize={s} fontWeight={w} fontFamily={mono ? MONO : SANS} textAnchor={a}>
      {children}
    </text>
  );
}

function Painel({ x, y, w, h, fill = "painel", r = 3, sombra }: { x: number; y: number; w: number; h: number; fill?: string; r?: number; sombra?: boolean }) {
  return (
    <>
      {sombra && <rect x={x + 2} y={y + 4} width={w} height={h} rx={r} fill={c("texto")} opacity={0.08} />}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={c(fill)} stroke={c("linha-forte")} />
    </>
  );
}

function Campo({ x, y, rotulo, valor, un }: { x: number; y: number; rotulo: string; valor: string; un: string }) {
  return (
    <g>
      <Txt x={x} y={y + 13}>{rotulo}</Txt>
      <rect x={x + 70} y={y} width={92} height={19} rx={2} fill={c("painel")} stroke={c("linha-forte")} />
      <Txt x={x + 140} y={y + 13} mono t="texto" a="end">{valor}</Txt>
      <Txt x={x + 157} y={y + 13} mono t="texto-3" a="end" s={8}>{un}</Txt>
    </g>
  );
}

const PREVIAS: Record<string, ReactNode> = {
  tokens: (
    <>
      {["acento", "sucesso", "alerta", "erro", "contexto", "texto"].map((t, i) => (
        <g key={t}>
          <rect x={28 + i * 46} y={36} width={38} height={38} rx={4} fill={c(t)} />
          <Txt x={47 + i * 46} y={88} a="middle" s={7} mono t="texto-3">{t}</Txt>
        </g>
      ))}
      {["M5 3l6 16 2-7 7-2z", "M12 3v18M8 21h8M8 3h8", "M3 12h18M3 9v6M21 9v6", "M3 9l9-5 9 5-9 5zM3 9v4l9 5 9-5V9", "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 3v4M12 17v4M3 12h4M17 12h4", "M3 9h12a3 3 0 0 1 3 3v9M3 15h9v6", "M4 18h16M4 15v6M20 15v6M4 9l8-5 8 5"].map((d, i) => (
        <g key={i} transform={`translate(${36 + i * 37} 112) scale(1.1)`}>
          <path d={d} fill="none" stroke={c("texto")} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      <Txt x={28} y={168} s={18} w={600} t="texto">Aa</Txt>
      <Txt x={62} y={168} s={13} mono t="texto-2">1.234,56 kN</Txt>
    </>
  ),

  vista3d: (
    <>
      {/* plano de trabalho em perspectiva */}
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} stroke={c("grade-fina")} strokeWidth={0.8}>
          <line x1={40 + i * 20} y1={150 + i * 4} x2={160 + i * 20} y2={110 + i * 4} />
          <line x1={40 + i * 15} y1={150 - i * 5} x2={200 + i * 15} y2={182 - i * 5} />
        </g>
      ))}
      {/* pórtico */}
      <g stroke={c("acento")} strokeWidth={3} strokeLinecap="round">
        <line x1={110} y1={140} x2={110} y2={62} />
        <line x1={200} y1={128} x2={200} y2={50} />
        <line x1={110} y1={62} x2={200} y2={50} />
        <line x1={150} y1={156} x2={150} y2={78} />
        <line x1={150} y1={78} x2={240} y2={66} />
        <line x1={240} y1={144} x2={240} y2={66} />
        <line x1={110} y1={62} x2={150} y2={78} />
        <line x1={200} y1={50} x2={240} y2={66} />
      </g>
      <line x1={200} y1={50} x2={150} y2={156} stroke={c("contexto")} strokeWidth={3} strokeDasharray="5 4" strokeLinecap="round" />
      {[[110, 62], [200, 50], [150, 78], [240, 66]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={3.5} fill={c("painel")} stroke={c("acento")} strokeWidth={1.5} />
      ))}
      <g strokeWidth={2} strokeLinecap="round" transform="translate(30 172)">
        <line x1={0} y1={0} x2={22} y2={0} stroke={c("eixo-x")} />
        <line x1={0} y1={0} x2={0} y2={-22} stroke={c("eixo-z")} />
        <line x1={0} y1={0} x2={-12} y2={8} stroke={c("eixo-y")} />
      </g>
    </>
  ),

  prancheta: (
    <>
      {Array.from({ length: 16 }, (_, i) => (
        <line key={`v${i}`} x1={i * 20 + 10} y1={0} x2={i * 20 + 10} y2={200} stroke={c(i % 5 === 0 ? "grade-forte" : "grade-fina")} strokeWidth={i % 5 === 0 ? 0.9 : 0.5} />
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <line key={`h${i}`} x1={0} y1={i * 20 + 10} x2={320} y2={i * 20 + 10} stroke={c(i % 5 === 0 ? "grade-forte" : "grade-fina")} strokeWidth={i % 5 === 0 ? 0.9 : 0.5} />
      ))}
      <g stroke={c("texto")} strokeWidth={2.5}>
        <line x1={70} y1={50} x2={250} y2={50} />
        <line x1={70} y1={130} x2={250} y2={130} />
        <line x1={70} y1={50} x2={70} y2={130} />
        <line x1={170} y1={50} x2={170} y2={130} />
        <line x1={250} y1={50} x2={250} y2={130} />
      </g>
      {[70, 170, 250].flatMap((x) => [50, 130].map((y) => <rect key={`${x}${y}`} x={x - 6} y={y - 6} width={12} height={12} fill={c("texto")} />))}
      <g stroke={c("texto-2")} strokeWidth={0.8}>
        <line x1={70} y1={160} x2={170} y2={160} />
        <line x1={70} y1={154} x2={70} y2={166} />
        <line x1={170} y1={154} x2={170} y2={166} />
      </g>
      <rect x={100} y={152} width={40} height={14} fill={c("painel")} />
      <Txt x={120} y={163} mono a="middle" t="texto">5,00</Txt>
      <line x1={250} y1={90} x2={290} y2={90} stroke={c("acento")} strokeWidth={1} strokeDasharray="3 3" />
      <circle cx={250} cy={90} r={5} fill="none" stroke={c("acento")} strokeWidth={1.5} />
      <Painel x={216} y={100} w={88} h={20} fill="painel" />
      <Txt x={222} y={114} mono s={8} t="texto">@3,00 &lt;90</Txt>
    </>
  ),

  comandos: (
    <>
      <Painel x={20} y={24} w={30} h={152} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={26} y={30 + i * 20} width={18} height={16} rx={2} fill={c(i === 1 ? "acento-suave" : "painel-2")} stroke={i === 1 ? c("acento") : "none"} />
      ))}
      <Painel x={84} y={34} w={210} h={130} sombra />
      <rect x={96} y={46} width={186} height={22} rx={3} fill={c("painel-2")} stroke={c("acento")} />
      <Txt x={104} y={61} t="texto">desenhar viga</Txt>
      <rect x={160} y={52} width={1} height={11} fill={c("texto")} />
      {[
        ["Desenhar viga", "V", true],
        ["Desenhar pilar", "P", false],
        ["Dividir barra", "D", false],
        ["Vista 3D", "F3", false],
      ].map(([t, k, on], i) => (
        <g key={String(t)}>
          <rect x={90} y={76 + i * 21} width={198} height={19} fill={on ? c("acento-suave") : "none"} />
          <Txt x={104} y={89 + i * 21} t={on ? "acento" : "texto"} w={on ? 600 : 400}>{t}</Txt>
          <rect x={258} y={79 + i * 21} width={22} height={13} rx={2} fill={c("painel")} stroke={c("linha-forte")} />
          <Txt x={269} y={89 + i * 21} mono s={7} a="middle">{k}</Txt>
        </g>
      ))}
    </>
  ),

  ribbon: (
    <>
      <Painel x={14} y={30} w={292} h={110} r={2} />
      {["Arquivo", "Início", "Desenho", "Análise", "Barra"].map((t, i) => (
        <g key={t}>
          {i === 1 && <rect x={18 + i * 54} y={34} width={50} height={20} fill={c("painel-2")} />}
          {i === 1 && <rect x={18 + i * 54} y={52} width={50} height={2} fill={c("acento")} />}
          <Txt x={43 + i * 54} y={48} a="middle" t={i === 4 ? "contexto" : i === 1 ? "acento" : "texto-2"} w={i === 1 ? 600 : 400}>{t}</Txt>
        </g>
      ))}
      <line x1={14} y1={56} x2={306} y2={56} stroke={c("linha")} />
      {[0, 1, 2].map((g) => (
        <g key={g}>
          {[0, 1, 2].map((b) => (
            <g key={b}>
              <rect x={24 + g * 96 + b * 28} y={64} width={24} height={24} rx={3} fill={c(g === 0 && b === 0 ? "acento-suave" : "painel-2")} />
              <rect x={26 + g * 96 + b * 28} y={94} width={20} height={4} rx={2} fill={c("linha-forte")} />
            </g>
          ))}
          <Txt x={60 + g * 96} y={128} a="middle" s={8} t="texto-3">{["Elementos", "Editar", "Exibir"][g]}</Txt>
          {g < 2 && <line x1={110 + g * 96} y1={62} x2={110 + g * 96} y2={132} stroke={c("linha")} />}
        </g>
      ))}
      <rect x={14} y={150} width={292} height={30} rx={2} fill={c("area")} stroke={c("linha")} />
    </>
  ),

  area: (
    <>
      <Painel x={12} y={16} w={296} h={168} r={2} fill="area" />
      <rect x={12} y={16} width={296} height={18} fill={c("painel")} stroke={c("linha-forte")} />
      <rect x={12} y={34} width={74} height={134} fill={c("painel")} stroke={c("linha")} />
      {["Pavimentos", "  Térreo", "    P1", "    V1", "  Cobertura"].map((t, i) => (
        <Txt key={i} x={18 + (t.length - t.trimStart().length) * 3} y={50 + i * 14} s={8} t={i === 2 ? "acento" : "texto-2"} w={i === 2 ? 600 : 400}>{t.trim()}</Txt>
      ))}
      <rect x={234} y={34} width={74} height={134} fill={c("painel")} stroke={c("linha")} />
      {["Seção", "fck", "Comprimento"].map((t, i) => (
        <g key={t}>
          <Txt x={240} y={52 + i * 18} s={7.5} t="texto-3">{t}</Txt>
          <Txt x={302} y={52 + i * 18} s={7.5} mono t="texto" a="end">{["20×50", "30", "5,00"][i]}</Txt>
        </g>
      ))}
      <g stroke={c("acento")} strokeWidth={2}>
        <line x1={110} y1={130} x2={110} y2={70} />
        <line x1={210} y1={130} x2={210} y2={70} />
        <line x1={110} y1={70} x2={210} y2={70} />
      </g>
      <rect x={12} y={168} width={296} height={16} fill={c("painel")} stroke={c("linha-forte")} />
      <Txt x={18} y={179} s={7.5} mono t="texto-3">x 12,500  y 3,000  z 6,000</Txt>
    </>
  ),

  dialogo: (
    <>
      <rect width={320} height={200} fill={c("texto")} opacity={0.12} />
      <Painel x={52} y={20} w={216} h={160} sombra />
      <rect x={52} y={20} width={216} height={26} rx={3} fill={c("painel-2")} stroke={c("linha-forte")} />
      <Txt x={62} y={37} w={600} t="texto" s={10}>Definir vento</Txt>
      <Txt x={258} y={37} a="end" t="texto-3">✕</Txt>
      <Campo x={62} y={56} rotulo="V0" valor="0" un="m/s" />
      <rect x={131} y={55} width={94} height={21} rx={3} fill="none" stroke={c("erro")} strokeWidth={1.5} />
      <Campo x={62} y={82} rotulo="S2" valor="0,98" un="" />
      <rect x={52} y={110} width={216} height={22} fill={c("erro-suave")} />
      <Txt x={62} y={125} t="erro" s={8.5}>V0 deve ser maior que 0 m/s</Txt>
      <rect x={154} y={146} width={50} height={22} rx={3} fill={c("painel")} stroke={c("linha-forte")} />
      <Txt x={179} y={161} a="middle">Cancelar</Txt>
      <rect x={210} y={146} width={48} height={22} rx={3} fill={c("acento")} />
      <Txt x={234} y={161} a="middle" t="painel" w={600}>OK</Txt>
    </>
  ),

  avisos: (
    <>
      <Painel x={28} y={30} w={130} h={104} sombra />
      {["Comentar", "Duplicar", "Bloquear", "Excluir…"].map((t, i) => (
        <g key={t}>
          {i === 1 && <rect x={32} y={38 + i * 22} width={122} height={20} rx={2} fill={c("acento-suave")} />}
          <Txt x={42} y={52 + i * 22} t={i === 3 ? "erro" : i === 1 ? "acento" : "texto"}>{t}</Txt>
          {i === 2 && <line x1={32} y1={102} x2={154} y2={102} stroke={c("linha")} />}
        </g>
      ))}
      {[
        ["sucesso", "Alterações salvas."],
        ["erro", "Não foi possível salvar."],
      ].map(([t, m], i) => (
        <g key={t}>
          <Painel x={150} y={124 + i * 32} w={156} h={26} sombra />
          <rect x={150} y={124 + i * 32} width={3} height={26} fill={c(t)} />
          <circle cx={164} cy={137 + i * 32} r={4} fill={c(t)} />
          <Txt x={174} y={140 + i * 32} t="texto">{m}</Txt>
        </g>
      ))}
    </>
  ),

  campos: (
    <>
      <Painel x={36} y={20} w={248} h={160} />
      <Txt x={48} y={40} s={8} w={600} t="texto-3">Geometria</Txt>
      <Campo x={48} y={48} rotulo="Vão" valor="5,00" un="m" />
      <Campo x={48} y={74} rotulo="Cobrimento" valor="0,025" un="m" />
      <Txt x={48} y={118} s={8} w={600} t="texto-3">Ações</Txt>
      <Txt x={48} y={139}>Estado-limite</Txt>
      <rect x={118} y={126} width={92} height={19} rx={2} fill={c("painel")} stroke={c("linha-forte")} />
      <rect x={118} y={126} width={46} height={19} rx={2} fill={c("acento")} />
      <Txt x={141} y={139} a="middle" t="painel" w={600}>ELU</Txt>
      <Txt x={187} y={139} a="middle">ELS</Txt>
      <Txt x={48} y={165}>2ª ordem</Txt>
      <rect x={118} y={154} width={26} height={14} rx={7} fill={c("acento")} />
      <circle cx={137} cy={161} r={5} fill={c("painel")} />
      <Txt x={220} y={60} s={7.5} t="acento" mono>"550cm"</Txt>
      <path d="M220 66 q-10 4 -14 -2" fill="none" stroke={c("acento")} strokeWidth={0.8} />
    </>
  ),

  tabela: (
    <>
      <Painel x={16} y={20} w={288} h={160} r={2} />
      <rect x={16} y={20} width={288} height={24} fill={c("painel-2")} stroke={c("linha-forte")} />
      {[
        ["Barra", 24, undefined],
        ["N  kN", 150, "end"],
        ["M  kN·m", 222, "end"],
        ["Uso", 292, "end"],
      ].map(([t, x, a]) => (
        <Txt key={String(t)} x={Number(x)} y={36} w={600} t="texto" a={a as "end" | undefined}>{t}</Txt>
      ))}
      {[
        ["V1", "-124,6", "38,2", "0,62"],
        ["V2", "-98,1", "41,7", "0,71"],
        ["P1", "-812,4", "12,9", "1,08"],
        ["P2", "-655,0", "9,4", "0,87"],
        ["V3", "-45,3", "22,0", "0,40"],
      ].map((l, i) => (
        <g key={l[0]}>
          {i === 2 && <rect x={17} y={45 + i * 22} width={286} height={22} fill={c("erro-suave")} />}
          {i === 1 && <rect x={17} y={45 + i * 22} width={286} height={22} fill={c("acento-suave")} />}
          <line x1={16} y1={67 + i * 22} x2={304} y2={67 + i * 22} stroke={c("linha")} />
          <Txt x={24} y={60 + i * 22} t="texto">{l[0]}</Txt>
          <Txt x={150} y={60 + i * 22} mono a="end" t="texto">{l[1]}</Txt>
          <Txt x={222} y={60 + i * 22} mono a="end" t="texto">{l[2]}</Txt>
          <Txt x={292} y={60 + i * 22} mono a="end" t={i === 2 ? "erro" : "texto"} w={i === 2 ? 600 : 400}>{l[3]}</Txt>
        </g>
      ))}
    </>
  ),

  graficos: (
    <>
      <g stroke={c("linha")} strokeWidth={0.8}>
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={40} y1={30 + i * 32} x2={296} y2={30 + i * 32} />
        ))}
      </g>
      <line x1={40} y1={158} x2={296} y2={158} stroke={c("texto-3")} />
      <line x1={40} y1={22} x2={40} y2={158} stroke={c("texto-3")} />
      <path d="M40 46 C 120 44, 200 70, 290 140" fill="none" stroke={c("acento")} strokeWidth={2.5} />
      <path d="M40 132 C 120 128, 200 100, 290 40" fill="none" stroke={c("erro")} strokeWidth={2.5} />
      <line x1={40} y1={110} x2={296} y2={110} stroke={c("alerta")} strokeWidth={1} strokeDasharray="4 3" />
      <circle cx={205} cy={84} r={5} fill={c("texto")} />
      <rect x={212} y={62} width={80} height={16} rx={2} fill={c("painel")} stroke={c("linha-forte")} />
      <Txt x={218} y={73} mono s={7.5} t="texto">Q 43,6  H 29,1</Txt>
      {[0, 20, 40, 60].map((v, i) => (
        <Txt key={v} x={40 + i * 83} y={172} mono s={7.5} t="texto-3" a="middle">{v}</Txt>
      ))}
      <Txt x={168} y={188} s={8} a="middle" t="texto-3">Vazão [L/s]</Txt>
    </>
  ),

  acesso: (
    <>
      <Painel x={90} y={14} w={140} h={172} sombra />
      <Txt x={104} y={40} s={12} w={700} t="acento">SaneaControl</Txt>
      <Txt x={104} y={58} s={11} w={600} t="texto">Entrar</Txt>
      <Txt x={104} y={78} s={7.5}>E-mail</Txt>
      <rect x={104} y={82} width={112} height={18} fill={c("painel")} stroke={c("linha-forte")} />
      <Txt x={109} y={94} s={8} t="texto">ana@obra.com.br</Txt>
      <Txt x={104} y={114} s={7.5}>Senha</Txt>
      <rect x={104} y={118} width={112} height={18} fill={c("painel")} stroke={c("acento")} />
      <Txt x={109} y={131} s={10} t="texto">••••••••</Txt>
      <path d="M200 127s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5z" fill="none" stroke={c("texto-3")} strokeWidth={1} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={104 + i * 29} y={141} width={25} height={3} fill={c(i < 3 ? "acento" : "linha")} />
      ))}
      <rect x={104} y={156} width={112} height={20} fill={c("acento")} />
      <Txt x={160} y={169} a="middle" t="painel" w={600}>Entrar</Txt>
    </>
  ),

  indicadores: (
    <>
      {[
        ["RNCs abertas", "47", "▼ 9,6%", "sucesso", [61, 58, 55, 52, 47]],
        ["Faturamento", "45,2k", "▲ 8,1%", "sucesso", [33, 38, 40, 41, 45]],
        ["Atraso médio", "3,2 d", "▲ 23%", "erro", [2, 2.4, 2.6, 2.9, 3.2]],
        ["Questões", "1.284", "", "texto-3", [3, 5, 6, 9, 12]],
      ].map(([r, v, d, t, s], i) => {
        const x = 18 + (i % 2) * 146;
        const y = 22 + Math.floor(i / 2) * 82;
        const pts = (s as number[]).map((n, k) => `${x + 82 + k * 12},${y + 60 - (n / Math.max(...(s as number[]))) * 22}`).join(" ");
        return (
          <g key={String(r)}>
            <Painel x={x} y={y} w={138} h={72} />
            <Txt x={x + 10} y={y + 16} s={8}>{r}</Txt>
            <Txt x={x + 10} y={y + 40} s={18} w={600} mono t="texto">{v}</Txt>
            <Txt x={x + 10} y={y + 60} s={8} t={String(t)}>{d}</Txt>
            <polyline points={pts} fill="none" stroke={c("acento")} strokeWidth={1.3} />
          </g>
        );
      })}
    </>
  ),

  listas: (
    <>
      <Painel x={12} y={14} w={296} h={172} r={2} />
      {["Todas 57", "Em andamento 43", "Entregues 14"].map((t, i) => (
        <g key={t}>
          <Txt x={22 + i * 72} y={32} s={8.5} t={i === 0 ? "texto" : "texto-2"} w={i === 0 ? 600 : 400}>{t}</Txt>
          {i === 0 && <rect x={18} y={38} width={56} height={2} fill={c("acento")} />}
        </g>
      ))}
      <line x1={12} y1={40} x2={308} y2={40} stroke={c("linha")} />
      <rect x={22} y={48} width={190} height={17} fill={c("painel")} stroke={c("linha-forte")} />
      <Txt x={30} y={60} s={8} t="texto-3">Buscar por OS, cliente…</Txt>
      <rect x={218} y={48} width={80} height={17} fill={c("painel")} stroke={c("linha-forte")} />
      <Txt x={224} y={60} s={8}>Status ▾</Txt>
      <Txt x={22} y={82} s={7.5}>14 resultados</Txt>
      <rect x={76} y={73} width={78} height={13} fill={c("acento-suave")} stroke={c("acento-borda")} />
      <Txt x={81} y={83} s={7.5} t="acento">Status: Aberta ✕</Txt>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line x1={22} y1={96 + i * 16} x2={298} y2={96 + i * 16} stroke={c("linha")} />
          <Txt x={26} y={108 + i * 16} s={7.5} mono t="texto">OS-104{i}</Txt>
          <rect x={86} y={102 + i * 16} width={70} height={4} rx={2} fill={c("linha-forte")} />
          <rect x={196} y={100 + i * 16} width={44} height={10} fill={c(["acento-suave", "painel-2", "acento-suave", "painel-2"][i])} stroke={c("linha-forte")} strokeWidth={0.5} />
        </g>
      ))}
      {["‹", "1", "2", "3", "…", "8", "›"].map((t, i) => (
        <g key={i}>
          <rect x={186 + i * 16} y={164} width={14} height={14} fill={c(t === "1" ? "acento" : "painel")} stroke={c(t === "1" ? "acento" : "linha-forte")} />
          <Txt x={193 + i * 16} y={174} s={7.5} a="middle" mono t={t === "1" ? "painel" : "texto-2"}>{t}</Txt>
        </g>
      ))}
    </>
  ),

  arquivos: (
    <>
      <rect x={30} y={18} width={260} height={92} fill={c("acento-suave")} stroke={c("acento")} strokeDasharray="5 4" />
      <path d="M160 64V40M150 49l10-10 10 10M146 72h28" fill="none" stroke={c("acento")} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Txt x={160} y={92} a="middle" s={9} t="texto">Arraste o arquivo ou <tspan fill={c("acento")} fontWeight={600}>escolha</tspan></Txt>
      <Txt x={160} y={104} a="middle" s={7.5} t="texto-3">.xlsx, .csv · até 5 MB</Txt>
      {[
        ["pontos-rede.xlsx", "48 KB", "texto-3"],
        ["foto-pv12.heic", "Formato não aceito. Envie .xlsx, .csv.", "erro"],
      ].map(([n, d, t], i) => (
        <g key={String(n)}>
          <rect x={30} y={120 + i * 32} width={260} height={30} fill={c("painel")} stroke={c("linha")} />
          <rect x={40} y={128 + i * 32} width={11} height={14} fill="none" stroke={c(t === "erro" ? "erro" : "texto-3")} />
          <Txt x={60} y={133 + i * 32} s={8.5} t="texto">{n}</Txt>
          <Txt x={60} y={144 + i * 32} s={7.5} t={String(t)}>{d}</Txt>
          <Txt x={278} y={139 + i * 32} s={9} t="texto-3" a="end">✕</Txt>
        </g>
      ))}
    </>
  ),

  retorno: (
    <>
      {[
        ["alerta", "Há 2 rascunhos não enviados", "Revisar"],
        ["erro", "Medição 07 vencida há 3 dias", "Abrir"],
      ].map(([t, m, a], i) => (
        <g key={String(t)}>
          <rect x={16} y={16 + i * 30} width={288} height={24} fill={c(t === "erro" ? "erro-suave" : "painel")} stroke={c(String(t))} strokeOpacity={0.5} />
          <circle cx={30} cy={28 + i * 30} r={5} fill="none" stroke={c(String(t))} strokeWidth={1.5} />
          <Txt x={42} y={31 + i * 30} s={8.5} t="texto">{m}</Txt>
          <Txt x={292} y={31 + i * 30} s={8} w={600} t={String(t)} a="end">{a}</Txt>
        </g>
      ))}
      <Painel x={16} y={82} w={140} h={102} />
      <rect x={72} y={96} width={28} height={28} fill={c("painel-2")} stroke={c("linha-forte")} />
      <path d="M86 103v14M79 110h14" stroke={c("texto-2")} strokeWidth={1.5} />
      <Txt x={86} y={140} a="middle" s={8.5} w={600} t="texto">Nenhum RDO ainda</Txt>
      <rect x={48} y={152} width={76} height={18} fill={c("acento")} />
      <Txt x={86} y={164} a="middle" s={7.5} t="painel" w={600}>Criar o primeiro</Txt>
      <Painel x={164} y={82} w={140} h={102} />
      {[0, 1, 2].map((i) => (
        <g key={i} opacity={0.9}>
          <rect x={174} y={94 + i * 30} width={22} height={22} fill={c("linha")} />
          <rect x={202} y={96 + i * 30} width={70} height={7} fill={c("linha")} />
          <rect x={202} y={108 + i * 30} width={92} height={5} fill={c("linha")} />
        </g>
      ))}
    </>
  ),

  passos: (
    <>
      <Painel x={14} y={16} w={292} h={110} />
      {["Método", "Dados", "Estilo"].map((t, i) => (
        <g key={t}>
          {i === 1 && <rect x={15 + i * 97} y={17} width={97} height={32} fill={c("acento-suave")} />}
          <circle cx={34 + i * 97} cy={33} r={9} fill={c(i === 0 ? "sucesso" : i === 1 ? "acento" : "painel")} stroke={c(i === 2 ? "linha-forte" : i === 0 ? "sucesso" : "acento")} />
          <Txt x={34 + i * 97} y={36} a="middle" s={8} mono t={i === 2 ? "texto-3" : "painel"} w={600}>{i === 0 ? "✓" : i + 1}</Txt>
          <Txt x={48 + i * 97} y={36} s={8.5} t={i === 1 ? "texto" : "texto-2"} w={i === 1 ? 600 : 400}>{t}</Txt>
        </g>
      ))}
      <line x1={14} y1={49} x2={306} y2={49} stroke={c("linha")} />
      <rect x={26} y={58} width={268} height={30} fill={c("acento-suave")} stroke={c("acento")} strokeDasharray="4 3" />
      <rect x={14} y={98} width={292} height={28} fill={c("painel-2")} stroke={c("linha")} />
      <rect x={196} y={104} width={44} height={16} fill={c("painel")} stroke={c("linha-forte")} />
      <Txt x={218} y={115} a="middle" s={7.5}>Voltar</Txt>
      <rect x={246} y={104} width={50} height={16} fill={c("acento")} />
      <Txt x={271} y={115} a="middle" s={7.5} t="painel" w={600}>Avançar</Txt>
      {["Quais colunas a planilha precisa?", "Em que formato vão as coordenadas?"].map((t, i) => (
        <g key={t}>
          <rect x={14} y={136 + i * 24} width={292} height={22} fill={c("painel")} stroke={c("linha")} />
          <Txt x={24} y={150 + i * 24} s={8.5} t="texto">{t}</Txt>
          <Txt x={294} y={150 + i * 24} s={8} t="texto-3" a="end">▾</Txt>
        </g>
      ))}
    </>
  ),

  historico: (
    <>
      <Txt x={40} y={28} s={8.5} w={600}>Hoje</Txt>
      <line x1={46} y1={36} x2={46} y2={176} stroke={c("linha-forte")} />
      {[
        ["sucesso", "RNC aprovada pela fiscalização", "09:12", 46],
        ["info", "Evidência anexada (3 fotos)", "08:40", 76],
        ["alerta", "Status: Em correção", "16:05", 128],
        ["erro", "RNC aberta: reaterro sem ensaio", "10:30", 158],
      ].map(([t, m, h, y]) => (
        <g key={String(m)}>
          <circle cx={46} cy={Number(y)} r={5} fill={c(String(t))} stroke={c("painel")} strokeWidth={2} />
          <Txt x={60} y={Number(y) + 3} s={9} t="texto">{m}</Txt>
          <Txt x={60} y={Number(y) + 15} s={7.5} mono t="texto-3">{h}</Txt>
        </g>
      ))}
      <Txt x={40} y={110} s={8.5} w={600}>Ontem</Txt>
    </>
  ),

  questao: (
    <>
      <Painel x={20} y={10} w={280} h={180} />
      <Txt x={32} y={28} s={7.5} t="texto-3">Hidráulica · Questão 1</Txt>
      <rect x={32} y={36} width={250} height={5} rx={2} fill={c("linha-forte")} />
      <rect x={32} y={46} width={190} height={5} rx={2} fill={c("linha-forte")} />
      {["A", "B", "C", "D"].map((l, i) => {
        const certa = l === "C";
        const errada = l === "B";
        return (
          <g key={l}>
            <rect x={32} y={60 + i * 26} width={256} height={22} fill={c(certa ? "painel" : errada ? "erro-suave" : "painel")} stroke={c(certa ? "sucesso" : errada ? "erro" : "linha")} />
            {certa && <rect x={32} y={60 + i * 26} width={256} height={22} fill={c("sucesso")} opacity={0.1} />}
            <circle cx={46} cy={71 + i * 26} r={7} fill={c(certa ? "sucesso" : errada ? "erro" : "painel")} stroke={c(certa ? "sucesso" : errada ? "erro" : "linha-forte")} />
            <Txt x={46} y={74 + i * 26} a="middle" s={7.5} mono w={600} t={certa || errada ? "painel" : "texto-2"}>{l}</Txt>
            <rect x={60} y={69 + i * 26} width={[60, 50, 70, 44][i]} height={4} rx={2} fill={c("linha-forte")} />
            {certa && <Txt x={280} y={74 + i * 26} s={7.5} w={600} t="sucesso" a="end">Resposta certa</Txt>}
            {errada && <Txt x={280} y={74 + i * 26} s={7.5} w={600} t="erro" a="end">Sua resposta</Txt>}
          </g>
        );
      })}
      <Txt x={32} y={178} s={7.5} t="texto-3">A–E marcam · Enter confirma</Txt>
    </>
  ),

  app: (
    <>
      <Painel x={10} y={10} w={300} h={180} r={2} fill="area" />
      <rect x={10} y={10} width={300} height={30} fill={c("painel")} stroke={c("linha-forte")} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={18 + i * 22} y={18} width={16} height={14} rx={2} fill={c(i === 2 ? "acento-suave" : "painel-2")} />
      ))}
      <rect x={10} y={40} width={64} height={110} fill={c("painel")} stroke={c("linha")} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={18 + (i % 2) * 8} y={50 + i * 14} width={36} height={5} rx={2} fill={c(i === 2 ? "acento" : "linha-forte")} />
      ))}
      <g stroke={c("acento")} strokeWidth={2.2} strokeLinecap="round">
        <line x1={120} y1={128} x2={120} y2={68} />
        <line x1={200} y1={118} x2={200} y2={58} />
        <line x1={120} y1={68} x2={200} y2={58} />
        <line x1={150} y1={138} x2={150} y2={78} />
        <line x1={230} y1={128} x2={230} y2={68} />
        <line x1={150} y1={78} x2={230} y2={68} />
        <line x1={120} y1={68} x2={150} y2={78} />
        <line x1={200} y1={58} x2={230} y2={68} />
      </g>
      <rect x={10} y={150} width={300} height={40} fill={c("painel")} stroke={c("linha")} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={18} y={157 + i * 10} width={60} height={4} rx={2} fill={c("linha-forte")} />
          <rect x={250} y={157 + i * 10} width={50} height={4} rx={2} fill={c("texto-3")} />
        </g>
      ))}
    </>
  ),
};

export function Previa({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 320 200" className="block h-full w-full" aria-hidden="true" focusable="false">
      {PREVIAS[id]}
    </svg>
  );
}

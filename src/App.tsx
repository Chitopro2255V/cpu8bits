import { useEffect, useRef, useState } from 'react';
import { assemble } from './assembler';
import { reset, step } from './cpu';
import { EXAMPLES } from './example';
import { explain, HELP } from './explain';
import { check, LESSONS } from './lessons';
import { fromHash, loadSaved, store, toHash } from './share';

// Todo lo que se puede abrir: lecciones, demos y un programa recibido por enlace.
const ITEMS = [
  ...LESSONS.map(l => ({ key: l.id, code: l.starter, delay: 400, about: l.learn })),
  ...EXAMPLES.map(e => ({ key: e.name, code: e.code, delay: e.delay, about: e.about })),
];

function start() {
  const saved = loadSaved();
  const shared = fromHash(location.hash);
  if (shared !== null) {
    saved.current = 'compartido';
    saved.drafts.compartido = shared;
    history.replaceState(null, '', location.pathname);
    store(saved);
  }
  const item = ITEMS.find(i => i.key === saved.current);
  const current = item || saved.current === 'compartido' ? saved.current : EXAMPLES[0].name;
  const code = saved.drafts[current] ?? item?.code ?? EXAMPLES[0].code;
  let program = { bytes: [] as number[], lineAt: {} as Record<number, number> };
  let error = '';
  try { program = assemble(code); } catch (e) { error = (e as Error).message; }
  return { saved: { ...saved, current }, code, program, error, delay: item?.delay ?? 200 };
}
const initial = start();

export default function App() {
  const [saved, setSaved] = useState(initial.saved);
  const [code, setCode] = useState(initial.code);
  const [loaded, setLoaded] = useState({ code: initial.code, ...initial.program });
  const [cpu, setCpu] = useState(() => reset(initial.program.bytes));
  const [running, setRunning] = useState(false);
  const [delay, setDelay] = useState(initial.delay);
  const [error, setError] = useState(initial.error);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [notice, setNotice] = useState('');
  const editor = useRef<HTMLTextAreaElement>(null);

  const current = saved.current;
  const lesson = LESSONS.find(l => l.id === current);
  const item = ITEMS.find(i => i.key === current);
  useEffect(() => store(saved), [saved]);

  useEffect(() => {
    if (!running || cpu.halted) return;
    const timer = setTimeout(() => setCpu(step), delay);
    return () => clearTimeout(timer);
  }, [running, cpu, delay]);

  const audio = useRef<AudioContext | null>(null);
  const [sound, setSound] = useState(false);
  useEffect(() => {
    const ctx = audio.current;
    if (!sound || !ctx || !running || cpu.halted) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 220 + cpu.a * 4; // el tono sigue al registro A
    gain.gain.value = 0.02;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.03);
  }, [cpu]);

  const load = (source: string) => {
    setRunning(false);
    try {
      const program = assemble(source);
      setLoaded({ code: source, ...program });
      setCpu(reset(program.bytes));
      setError('');
    } catch (e) { setError((e as Error).message); }
  };
  const write = (next: string) => {
    setCode(next);
    setResult(null);
    setSaved(v => ({ ...v, drafts: { ...v.drafts, [v.current]: next } }));
  };
  const open = (key: string) => {
    const next = ITEMS.find(i => i.key === key)!;
    const source = saved.drafts[key] ?? next.code;
    setSaved(v => ({ ...v, current: key }));
    setCode(source);
    load(source);
    setDelay(next.delay);
    setResult(null);
    setShowHint(false);
    setRunning(!LESSONS.some(l => l.id === key)); // las demos arrancan solas
  };
  const verify = () => {
    if (!lesson) return;
    const problem = check(code, lesson);
    setResult({ ok: !problem, text: problem ?? '¡Lección superada!' });
    load(code);
    setRunning(true);
    if (!problem) setSaved(v => ({ ...v, done: [...new Set([...v.done, lesson.id])] }));
  };
  const share = async () => {
    const url = `${location.origin}${location.pathname}#${toHash(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice('Enlace copiado');
    } catch {
      location.hash = toHash(code);
      setNotice('Copia la barra de direcciones');
    }
    setTimeout(() => setNotice(''), 2500);
  };

  const dirty = code !== loaded.code;
  const line = dirty || cpu.halted ? 0 : loaded.lineAt[cpu.pc] ?? 0;
  const bits = cpu.a.toString(2).padStart(8, '0');

  // El editor sigue a la línea que se está ejecutando.
  useEffect(() => {
    const box = editor.current;
    if (!box || !line) return;
    const top = 12 + (line - 1) * 22;
    if (top < box.scrollTop || top + 22 > box.scrollTop + box.clientHeight) box.scrollTop = top - box.clientHeight / 2;
  }, [line]);

  return (
    <main>
      <header><h1>&gt; cpu8<span className="cursor">_</span></h1><p>Una computadora de 8 bits que puedes ver pensar.</p></header>

      <details className="panel guide">
        <summary>¿Cómo funciona?</summary>
        <ol>
          <li><b>Empieza por la lección 1</b>, o abre una demo para ver qué puede hacer.</li>
          <li><b>Pulsa Paso</b> y lee “Qué va a pasar”. La línea verde es la siguiente instrucción.</li>
          <li><b>Pulsa Ejecutar</b> para verlo correr solo.</li>
        </ol>
        <p><b>Qué demuestra:</b> que sabes cómo una CPU busca, decodifica y ejecuta instrucciones, cómo se traduce ensamblador a bytes y cómo un ciclo o una decisión salen de simples saltos.</p>
        <p><b>Glosario:</b> <b>A</b> es la casilla donde se hacen las cuentas. <b>PC</b> es la dirección de la siguiente instrucción. <b>Z</b> vale 1 si la última suma o resta dio cero, y <b>C</b> si se salió del rango 0–255.</p>
        <ul className="ref">{Object.values(HELP).map(h => <li key={h}>{h}</li>)}</ul>
      </details>

      <h2>Aprende ensamblador · {LESSONS.filter(l => saved.done.includes(l.id)).length} de {LESSONS.length} lecciones</h2>
      <nav className="lessons" aria-label="Lecciones">
        {LESSONS.map((l, i) => (
          <button key={l.id} aria-pressed={current === l.id} className={saved.done.includes(l.id) ? 'done' : ''} onClick={() => open(l.id)}>
            <span>{saved.done.includes(l.id) ? '✓' : i + 1}</span>{l.title}
          </button>
        ))}
      </nav>

      <h2>Demos</h2>
      <nav className="demos" aria-label="Demostraciones">
        {EXAMPLES.map(e => (
          <button key={e.name} aria-pressed={current === e.name} onClick={() => open(e.name)}><span>{e.icon}</span>{e.name}</button>
        ))}
      </nav>

      <div className="grid">
        <section className="panel">
          {lesson ? (
            <div className="lesson">
              <h3>{lesson.title}</h3>
              <p className="muted">{lesson.learn}</p>
              <p><b>Reto:</b> {lesson.task}</p>
              {showHint ? <p className="muted">Pista: {lesson.hint}</p> : <button onClick={() => setShowHint(true)}>Ver pista</button>}
            </div>
          ) : <p className="muted">{item?.about ?? 'Programa que te compartieron. Pulsa Ejecutar para verlo.'}</p>}
          <textarea ref={editor} value={code} wrap="off" spellCheck={false} aria-label="Código ensamblador" onChange={e => write(e.target.value)}
            className={line ? 'tracking' : ''} style={{ '--line': line } as React.CSSProperties} />
          <div className="buttons">
            {lesson && <button className="primary" onClick={verify}>Comprobar</button>}
            <button className={dirty ? 'primary' : ''} onClick={() => load(code)}>Ensamblar</button>
            <button onClick={() => { setRunning(false); setCpu(step); }} disabled={cpu.halted || dirty}>Paso</button>
            <button className="primary" onClick={() => setRunning(!running)} disabled={cpu.halted || dirty}>{running && !cpu.halted ? 'Pausa' : 'Ejecutar'}</button>
            <button onClick={() => { setRunning(false); setCpu(reset(loaded.bytes)); }}>Reiniciar</button>
            <button onClick={share}>{notice || 'Compartir'}</button>
            {item && code !== item.code && <button onClick={() => { write(item.code); load(item.code); }}>Restaurar original</button>}
          </div>
          <label className="muted">Velocidad <input type="range" min={10} max={800} step={10} value={810 - delay} onChange={e => setDelay(810 - Number(e.target.value))} /></label>
          <button aria-pressed={sound} onClick={() => { audio.current ??= new AudioContext(); void audio.current.resume(); setSound(!sound); }}>
            Sonido: {sound ? 'sí' : 'no'}
          </button>
          {result && <p className={result.ok ? 'win' : 'error'} role="status">{result.text}</p>}
          {dirty && <p className="muted">Cambiaste el código: pulsa Ensamblar.</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </section>

        <section className="panel">
          <div className="screen" role="img" aria-label="Pantalla de 8 por 8 píxeles">
            {cpu.mem.slice(248).flatMap((row, y) => Array.from({ length: 8 }, (_, x) => <i key={`${y}-${x}`} className={row & (128 >> x) ? 'on' : ''} />))}
          </div>
          <h2>Qué va a pasar</h2>
          <p className="now">{explain(cpu)}</p>
          <div className="registers">
            <div><small>A</small><b key={cpu.a}>{cpu.a}</b></div><div><small>PC</small><b key={cpu.pc}>{cpu.pc}</b></div>
            <div><small>Z</small>{Number(cpu.z)}</div><div><small>C</small>{Number(cpu.c)}</div>
          </div>
          <div className="leds" aria-label={`A en binario: ${bits}`}>{[...bits].map((b, i) => <i key={i} className={b === '1' ? 'on' : ''}>{b}</i>)}</div>
          <h2>Salida</h2>
          <output>{cpu.out.join('  ') || '_'}</output>
          <h2>Memoria (256 bytes)</h2>
          <div className="memory">
            {cpu.mem.map((byte, i) => (
              <code key={i} title={`Dirección ${i} = ${byte}`} className={i === cpu.pc || i === cpu.pc + 1 ? 'pc' : byte ? 'used' : ''}>
                {byte.toString(16).padStart(2, '0')}
              </code>
            ))}
          </div>
          <p className="muted">La memoria se muestra en hexadecimal. En verde: la instrucción actual.</p>
        </section>
      </div>
    </main>
  );
}

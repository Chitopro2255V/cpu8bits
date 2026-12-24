import { useEffect, useRef, useState } from 'react';
import { assemble } from './assembler';
import { reset, step } from './cpu';
import { EXAMPLES } from './example';
import { explain, HELP } from './explain';

const first = assemble(EXAMPLES[0].code);

export default function App() {
  const [example, setExample] = useState(EXAMPLES[0]);
  const [code, setCode] = useState(example.code);
  const [loaded, setLoaded] = useState({ code: example.code, ...first });
  const [cpu, setCpu] = useState(() => reset(first.bytes));
  const [running, setRunning] = useState(false);
  const [delay, setDelay] = useState(EXAMPLES[0].delay);
  const [error, setError] = useState('');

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
  const choose = (name: string) => {
    const next = EXAMPLES.find(e => e.name === name)!;
    setExample(next);
    setCode(next.code);
    load(next.code);
    setDelay(next.delay);
    setRunning(true);
  };

  const dirty = code !== loaded.code;
  const line = dirty || cpu.halted ? 0 : loaded.lineAt[cpu.pc] ?? 0;
  const bits = cpu.a.toString(2).padStart(8, '0');

  return (
    <main>
      <header><h1>&gt; cpu8<span className="cursor">_</span></h1><p>Una computadora de 8 bits que puedes ver pensar.</p></header>

      <details className="panel guide" open>
        <summary>¿Cómo funciona?</summary>
        <ol>
          <li><b>Elige un ejemplo</b> (o escribe tu programa y pulsa Ensamblar).</li>
          <li><b>Pulsa Paso</b> y lee “Qué va a pasar”. La línea verde es la siguiente instrucción.</li>
          <li><b>Pulsa Ejecutar</b> para verlo correr solo.</li>
        </ol>
        <p><b>Qué demuestra:</b> que sabes cómo una CPU busca, decodifica y ejecuta instrucciones, cómo se traduce ensamblador a bytes y cómo un ciclo o una decisión salen de simples saltos.</p>
        <p><b>Glosario:</b> <b>A</b> es la casilla donde se hacen las cuentas. <b>PC</b> es la dirección de la siguiente instrucción. <b>Z</b> vale 1 si la última suma o resta dio cero, y <b>C</b> si se salió del rango 0–255.</p>
        <ul className="ref">{Object.values(HELP).map(h => <li key={h}>{h}</li>)}</ul>
      </details>

      <nav className="demos" aria-label="Demostraciones">
        {EXAMPLES.map(e => (
          <button key={e.name} aria-pressed={example === e} onClick={() => choose(e.name)}><span>{e.icon}</span>{e.name}</button>
        ))}
      </nav>

      <div className="grid">
        <section className="panel">
          <p className="muted">{example.about}</p>
          <textarea value={code} wrap="off" spellCheck={false} aria-label="Código ensamblador" onChange={e => setCode(e.target.value)}
            className={line ? 'tracking' : ''} style={{ '--line': line } as React.CSSProperties} />
          <div className="buttons">
            <button className={dirty ? 'primary' : ''} onClick={() => load(code)}>Ensamblar</button>
            <button onClick={() => { setRunning(false); setCpu(step); }} disabled={cpu.halted || dirty}>Paso</button>
            <button className="primary" onClick={() => setRunning(!running)} disabled={cpu.halted || dirty}>{running && !cpu.halted ? 'Pausa' : 'Ejecutar'}</button>
            <button onClick={() => { setRunning(false); setCpu(reset(loaded.bytes)); }}>Reiniciar</button>
          </div>
          <label className="muted">Velocidad <input type="range" min={10} max={800} step={10} value={810 - delay} onChange={e => setDelay(810 - Number(e.target.value))} /></label>
          <button aria-pressed={sound} onClick={() => { audio.current ??= new AudioContext(); void audio.current.resume(); setSound(!sound); }}>
            Sonido: {sound ? 'sí' : 'no'}
          </button>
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

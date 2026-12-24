import { assemble } from './assembler';
import { reset, step } from './cpu';

interface Case { set?: Record<string, number>; out?: number[]; screen?: number[] }
export interface Lesson { id: string; title: string; learn: string; task: string; hint: string; starter: string; cases: Case[] }

const starter = (data = '') => `; Escribe tu programa aquí\n\n\n  HLT\n${data && '\n' + data + '\n'}`;

export const LESSONS: Lesson[] = [
  { id: 'numero', title: 'Tu primer programa', learn: 'LDI pone un número en A y OUT lo muestra.',
    task: 'Muestra el número 7 en la salida.', hint: 'Son dos líneas antes del HLT: cargar y mostrar.',
    starter: starter(), cases: [{ out: [7] }] },
  { id: 'suma', title: 'Sumar dos datos', learn: 'Los datos viven en memoria. LDA los lee y ADD los suma.',
    task: 'Muestra a + b.', hint: 'LDA a, luego ADD b, luego OUT.', starter: starter('a: DB 25\nb: DB 17'),
    cases: [{ set: { a: 25, b: 17 }, out: [42] }, { set: { a: 100, b: 50 }, out: [150] }] },
  { id: 'fila', title: 'Tu primer píxel', learn: 'Las direcciones 248 a 255 son las filas de la pantalla. STA escribe en ellas.',
    task: 'Enciende solo la fila de arriba, completa.', hint: '255 en binario son ocho unos. Guárdalo en 248.',
    starter: starter(), cases: [{ screen: [255, 0, 0, 0, 0, 0, 0, 0] }] },
  { id: 'equis', title: 'Dibuja una X', learn: 'Cada fila es un número; sus bits valen 128, 64, 32, 16, 8, 4, 2 y 1.',
    task: 'Dibuja una X que ocupe toda la pantalla.', hint: 'La fila de arriba es 128 + 1 = 129. La de abajo también.',
    starter: starter(), cases: [{ screen: [129, 66, 36, 24, 24, 36, 66, 129] }] },
  { id: 'regresiva', title: 'Cuenta regresiva', learn: 'Un ciclo es un salto hacia atrás; JZ sirve para salir cuando llegas a cero.',
    task: 'Muestra n, n−1, … hasta 1.', hint: 'Muestra, resta uno, pregunta con JZ si terminaste, guarda y repite con JMP.',
    starter: starter('n:   DB 5\nuno: DB 1'),
    cases: [{ set: { n: 5 }, out: [5, 4, 3, 2, 1] }, { set: { n: 3 }, out: [3, 2, 1] }] },
  { id: 'mayor', title: 'El mayor de dos', learn: 'Al restar, C = 1 significa que el número restado era más grande. Así decide una CPU.',
    task: 'Muestra el mayor entre a y b.', hint: 'Haz a − b y usa JC para saltar a la parte que muestra b.',
    starter: starter('a: DB 9\nb: DB 4'),
    cases: [{ set: { a: 9, b: 4 }, out: [9] }, { set: { a: 3, b: 8 }, out: [8] }, { set: { a: 5, b: 5 }, out: [5] }] },
  { id: 'multiplica', title: 'Jefe final: multiplicar', learn: 'Multiplicar es sumar muchas veces.',
    task: 'Muestra a × b (b es al menos 1).', hint: 'Suma a en res, resta uno a b y repite hasta que b sea cero.',
    starter: starter('a:   DB 6\nb:   DB 7\nuno: DB 1\nres: DB 0'),
    cases: [{ set: { a: 6, b: 7 }, out: [42] }, { set: { a: 3, b: 4 }, out: [12] }, { set: { a: 9, b: 1 }, out: [9] }] },
];

/** Prueba el programa con varios datos. Devuelve null si pasa, o el motivo del fallo. */
export function check(source: string, lesson: Lesson): string | null {
  let program: ReturnType<typeof assemble>;
  try { program = assemble(source); } catch (e) { return (e as Error).message; }

  for (const { set = {}, out, screen } of lesson.cases) {
    let s = reset(program.bytes);
    const mem = [...s.mem];
    for (const [label, value] of Object.entries(set)) {
      if (!(label in program.labels)) return `No borres la etiqueta "${label}".`;
      mem[program.labels[label]] = value;
    }
    s = { ...s, mem };
    for (let i = 0; i < 3000 && !s.halted; i++) s = step(s);

    const given = Object.entries(set).map(([k, v]) => `${k} = ${v}`).join(', ');
    const when = given ? `Con ${given}: ` : '';
    if (s.error) return when + s.error;
    if (!s.halted) return when + 'tu programa no termina. Revisa el ciclo.';
    if (out && out.join() !== s.out.join()) return `${when}se esperaba ${out.join(', ')} y salió ${s.out.join(', ') || 'nada'}.`;
    if (screen) {
      const row = screen.findIndex((v, i) => v !== s.mem[248 + i]);
      if (row >= 0) return `La fila ${row + 1} (dirección ${248 + row}) debería ser ${screen[row]} y es ${s.mem[248 + row]}.`;
    }
  }
  return null;
}

const loop = (first: string, second: string) => `inicio:
  LDA res
  ADD ${first}      ; acumular
  STA res
  LDA ${second}
  SUB uno    ; contar hacia atrás
  STA ${second}
  JZ fin     ; ¿llegó a cero?
  JMP inicio
fin:
  LDA res
  OUT
  HLT
`;

// Las direcciones 248-255 son las filas de la pantalla; cada bit es un píxel.
const frame = (rows: number[]) => rows.map((r, i) => `  LDI ${r}\n  STA ${248 + i}`).join('\n');
const animation = (...frames: number[][]) => `inicio:\n${frames.map(frame).join('\n')}\n  JMP inicio\n`;

export interface Example { name: string; icon: string; about: string; code: string; delay: number; out?: number }

export const EXAMPLES: Example[] = [
  { name: 'Corazón latiendo', icon: '♥', delay: 30, about: 'Dos dibujos que se alternan: así funciona una animación.',
    code: animation([0, 102, 255, 255, 255, 126, 60, 24], [0, 0, 36, 126, 126, 60, 24, 0]) },
  { name: 'Carita', icon: '☺', delay: 80, about: 'Cada fila es un número: sus 8 bits son 8 píxeles.',
    code: `${frame([60, 66, 165, 129, 165, 153, 66, 60])}\n  HLT\n` },
  { name: 'Escáner', icon: '⇤', delay: 80, about: 'Sumar un número consigo mismo desplaza sus bits a la izquierda.',
    code: `inicio:
  LDI 1
  STA p
ciclo:
  LDA p
  STA 251
  STA 252
  ADD p       ; p x 2 = mover el píxel
  JC inicio   ; se salió: volver a empezar
  STA p
  JMP ciclo
p: DB 0
` },
  { name: 'Ajedrez', icon: '▚', delay: 30, about: 'Alterna 170 (10101010) y 85 (01010101).',
    code: animation([170, 85, 170, 85, 170, 85, 170, 85], [85, 170, 85, 170, 85, 170, 85, 170]) },
  { name: 'Sumar 1 a 10', icon: 'Σ', delay: 400, about: 'Un ciclo que suma n, n−1… hasta 1. Resultado: 55.', out: 55,
    code: `; Suma 1 + 2 + ... + 10\n${loop('n', 'n')}\nn:   DB 10\nuno: DB 1\nres: DB 0\n` },
  { name: 'Multiplicar 6 × 7', icon: '×', delay: 400, about: 'La CPU no sabe multiplicar: suma 6 siete veces. Resultado: 42.', out: 42,
    code: `; 6 x 7 sumando varias veces\n${loop('x', 'veces')}\nx:     DB 6\nveces: DB 7\nuno:   DB 1\nres:   DB 0\n` },
  { name: 'Fibonacci', icon: 'φ', delay: 400, about: 'Muestra la serie hasta que la suma ya no cabe en 8 bits (bandera C).', out: 144,
    code: `; Serie de Fibonacci
inicio:
  LDA a
  OUT
  ADD b
  JC fin     ; más de 255: terminar
  STA t
  LDA b
  STA a
  LDA t
  STA b
  JMP inicio
fin: HLT

a: DB 0
b: DB 1
t: DB 0
` },
];

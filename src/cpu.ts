// CPU de 8 bits: un registro (A), banderas Z y C, 256 bytes de memoria.
// Cada instrucción ocupa 2 bytes: código de operación y operando.
export const OPS = ['HLT', 'LDI', 'LDA', 'STA', 'ADD', 'SUB', 'JMP', 'JZ', 'JC', 'OUT'] as const;
export type Op = (typeof OPS)[number];

export interface State { a: number; pc: number; z: boolean; c: boolean; mem: number[]; out: number[]; halted: boolean; error?: string }

export function reset(program: number[]): State {
  const mem = Array.from({ length: 256 }, (_, i) => program[i] ?? 0);
  return { a: 0, pc: 0, z: false, c: false, mem, out: [], halted: false };
}

/** Un ciclo completo: buscar, decodificar y ejecutar. No modifica el estado recibido. */
export function step(s: State): State {
  if (s.halted) return s;
  const op = OPS[s.mem[s.pc]];                 // buscar y decodificar
  const arg = s.mem[(s.pc + 1) & 255];
  const n: State = { ...s, pc: (s.pc + 2) & 255 };

  const alu = (result: number) => {
    n.c = result > 255 || result < 0;
    n.a = result & 255;
    n.z = n.a === 0;
  };

  switch (op) {                                // ejecutar
    case 'HLT': n.halted = true; break;
    case 'LDI': n.a = arg; break;
    case 'LDA': n.a = s.mem[arg]; break;
    case 'STA': n.mem = s.mem.with(arg, s.a); break;
    case 'ADD': alu(s.a + s.mem[arg]); break;
    case 'SUB': alu(s.a - s.mem[arg]); break;
    case 'JMP': n.pc = arg; break;
    case 'JZ': if (s.z) n.pc = arg; break;
    case 'JC': if (s.c) n.pc = arg; break;
    case 'OUT': n.out = [...s.out, s.a]; break;
    default: return { ...s, halted: true, error: `Instrucción desconocida en la dirección ${s.pc}` };
  }
  return n;
}

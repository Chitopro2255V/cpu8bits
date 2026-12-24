import { OPS, step, type State } from './cpu';

export const HELP: Record<string, string> = {
  LDI: 'LDI n: pone el número n en A', LDA: 'LDA x: copia a A lo que hay en x', STA: 'STA x: guarda A en x',
  ADD: 'ADD x: suma x a A', SUB: 'SUB x: resta x a A', JMP: 'JMP x: salta a x',
  JZ: 'JZ x: salta a x si Z = 1', JC: 'JC x: salta a x si C = 1', OUT: 'OUT: muestra A en la salida',
  HLT: 'HLT: detiene la CPU', PANTALLA: 'Direcciones 248–255: las 8 filas de la pantalla', DB: 'DB n: reserva un byte con el número n (un dato)',
};

/** Explica en palabras lo que hará la siguiente instrucción. */
export function explain(s: State): string {
  if (s.halted) return s.error ?? 'El programa terminó. Pulsa Reiniciar para verlo otra vez.';
  const op = OPS[s.mem[s.pc]];
  const x = s.mem[(s.pc + 1) & 255];
  const next = step(s);
  const jump = (yes: boolean, why: string) => yes ? `${why}, así que salta a la dirección ${x}.` : `${why.replace(' es 1', ' es 0')}, así que no salta y sigue en orden.`;
  switch (op) {
    case 'LDI': return `Poner el número ${x} en A.`;
    case 'LDA': return `Leer la dirección ${x}, que contiene ${s.mem[x]}, y copiarlo a A.`;
    case 'STA': return `Guardar A (${s.a}) en la dirección ${x}.`;
    case 'ADD': return `Sumar ${s.a} + ${s.mem[x]}. A quedará en ${next.a}${next.c ? ' (no cupo en 8 bits, C = 1)' : ''}.`;
    case 'SUB': return `Restar ${s.a} − ${s.mem[x]}. A quedará en ${next.a}${next.z ? ' (cero, Z = 1)' : ''}.`;
    case 'JMP': return `Saltar a la dirección ${x}: así se hacen los ciclos.`;
    case 'JZ': return jump(s.z, 'Z es 1');
    case 'JC': return jump(s.c, 'C es 1');
    case 'OUT': return `Mostrar ${s.a} en la salida.`;
    case 'HLT': return 'Detener el programa.';
    default: return 'Ese byte no es una instrucción válida.';
  }
}

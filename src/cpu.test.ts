import { it, expect } from 'vitest';
import { assemble } from './assembler';
import { reset, step } from './cpu';
import { EXAMPLES } from './example';
import { explain } from './explain';

it.each(EXAMPLES)('$name', ({ code, out }) => {
  let s = reset(assemble(code).bytes);
  for (let i = 0; i < 3000 && !s.halted; i++) { expect(explain(s)).toBeTruthy(); s = step(s); }
  expect(s.error).toBeUndefined();
  if (out) expect([s.halted, s.out.at(-1)]).toEqual([true, out]);
  else expect(s.mem.slice(248).some(Boolean)).toBe(true);
});

it('avisa de errores con la línea', () => {
  expect(() => assemble('LDI 1\nJMP nada')).toThrow('Línea 2');
});

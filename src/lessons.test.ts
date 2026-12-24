import { it, expect } from 'vitest';
import { check, LESSONS } from './lessons';

const draw = (rows: number[]) => rows.map((v, i) => `LDI ${v}\nSTA ${248 + i}`).join('\n');
const SOLUTIONS: Record<string, string> = {
  numero: 'LDI 7\nOUT',
  suma: 'LDA a\nADD b\nOUT\nHLT\na: DB 25\nb: DB 17',
  fila: draw([255]),
  equis: draw([129, 66, 36, 24, 24, 36, 66, 129]),
  regresiva: 'x: LDA n\nOUT\nSUB uno\nJZ fin\nSTA n\nJMP x\nfin: HLT\nn: DB 5\nuno: DB 1',
  mayor: 'LDA a\nSUB b\nJC esb\nLDA a\nOUT\nHLT\nesb: LDA b\nOUT\nHLT\na: DB 9\nb: DB 4',
  multiplica: 'x: LDA res\nADD a\nSTA res\nLDA b\nSUB uno\nSTA b\nJZ fin\nJMP x\nfin: LDA res\nOUT\nHLT\na: DB 6\nb: DB 7\nuno: DB 1\nres: DB 0',
};

it.each(LESSONS)('$title se puede resolver y no viene resuelta', lesson => {
  expect(check(SOLUTIONS[lesson.id], lesson)).toBeNull();
  expect(check(lesson.starter, lesson)).not.toBeNull();
});

it('rechaza respuestas escritas a mano', () => {
  expect(check('LDI 42\nOUT\nHLT\na: DB 25\nb: DB 17', LESSONS[1])).toContain('a = 100');
});

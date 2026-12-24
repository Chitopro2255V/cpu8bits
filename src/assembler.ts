import { OPS, type Op } from './cpu';

/** Ensamblador de dos pasadas: primero ubica las etiquetas, luego genera los bytes. */
export function assemble(source: string) {
  const labels: Record<string, number> = {};
  const lines: { op: string; arg?: string; line: number; address: number }[] = [];
  let address = 0;

  source.split('\n').forEach((raw, i) => {
    let text = raw.split(';')[0].trim();
    const label = text.match(/^([a-z_]\w*):/i);
    if (label) {
      if (label[1] in labels) throw new Error(`Línea ${i + 1}: etiqueta repetida "${label[1]}"`);
      labels[label[1]] = address;
      text = text.slice(label[0].length).trim();
    }
    if (!text) return;
    const [op, arg, ...extra] = text.split(/\s+/);
    if (extra.length) throw new Error(`Línea ${i + 1}: sobra texto`);
    lines.push({ op: op.toUpperCase(), arg, line: i + 1, address });
    address += op.toUpperCase() === 'DB' ? 1 : 2;
  });
  if (address > 256) throw new Error('El programa no cabe en 256 bytes');

  const bytes: number[] = [];
  const lineAt: Record<number, number> = {};
  for (const { op, arg, line, address } of lines) {
    const fail = (message: string): never => { throw new Error(`Línea ${line}: ${message}`); };
    const value = () => {
      if (!arg) return fail(`${op} necesita un operando`);
      const n = Object.hasOwn(labels, arg) ? labels[arg] : Number(arg);
      return Number.isInteger(n) && n >= 0 && n <= 255 ? n : fail(`operando inválido "${arg}"`);
    };
    lineAt[address] = line;
    if (op === 'DB') { bytes.push(value()); continue; }
    const code = OPS.indexOf(op as Op);
    if (code < 0) fail(`instrucción desconocida "${op}"`);
    bytes.push(code, op === 'HLT' || op === 'OUT' ? 0 : value());
  }
  return { bytes, lineAt, labels };
}

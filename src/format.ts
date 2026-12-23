import type { Category, Data, Item } from './types';

export function formatPrice(cents: number | null): string {
  if (cents === null) return 'Sin precio';
  return new Intl.NumberFormat('es-ES', {
    style: 'currency', currency: 'EUR', useGrouping: 'always',
    minimumFractionDigits: cents % 100 ? 2 : 0,
  } as Intl.NumberFormatOptions).format(cents / 100);
}

/** Acepta "1.048,50", "1048.5", "1.048" o "649 €". Devuelve null si está vacío y NaN si no se entiende. */
export function parseDecimal(input: string): number | null {
  let text = input.replace(/[\s€]/g, '');
  if (!text) return null;
  if (text.includes(',')) text = text.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(text)) text = text.replace(/\./g, '');
  return /^\d+(\.\d+)?$|^\.\d+$/.test(text) ? Number(text) : NaN;
}

export const toInput = (value: number | null) => (value === null ? '' : String(value).replace('.', ','));

export function formatSize({ width, depth, height }: Item): string {
  const parts: [string, number | null][] = [['ancho', width], ['fondo', depth], ['alto', height]];
  const known = parts.filter(([, value]) => value !== null);
  if (known.length === 3) return known.map(([, value]) => toInput(value)).join(' × ') + ' cm';
  return known.map(([label, value]) => `${toInput(value)} cm de ${label}`).join(', ');
}

/** Medidas para el listado, siempre en el mismo orden: "210 × – × 82 cm". */
export const sizeLine = ({ width, depth, height }: Item) =>
  [width, depth, height].map((value) => toInput(value) || '–').join('\u2009×\u2009') + ' cm';

export const roomName = (data: Data, item: Item) =>
  data.rooms.find((room) => room.id === item.roomId)?.name ?? 'Sin habitación';

/** Dos votos a favor lo aprueban y dos en contra lo descartan. Si falta un voto o no coincidís, sigue de candidato. */
export function categoryOf(data: Data, item: Item): Category {
  if (item.status === 'comprado') return 'comprado';
  const all = (vote: boolean) => data.users.every(({ id }) => item.votes[id] === vote);
  return all(true) ? 'aprobado' : all(false) ? 'descartado' : 'candidato';
}

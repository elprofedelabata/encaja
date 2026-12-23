import type { Data, Item } from './types';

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

export const roomName = (data: Data, item: Item) =>
  data.rooms.find((room) => room.id === item.roomId)?.name ?? 'Sin habitación';

export const isMatch = (data: Data, item: Item) => data.users.every((user) => item.votes[user.id] === true);

export function voteLabel(data: Data, item: Item): 'Los dos' | 'Falta tu voto' | 'Falta un voto' | 'Sin votos' | 'No convence' {
  const votes = data.users.map((user) => item.votes[user.id]);
  if (votes.includes(false)) return 'No convence';
  if (votes.every((vote) => vote === undefined)) return 'Sin votos';
  if (item.votes[data.me] === undefined) return 'Falta tu voto';
  return votes.includes(undefined as never) ? 'Falta un voto' : 'Los dos';
}

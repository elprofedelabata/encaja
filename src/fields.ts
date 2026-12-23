import type { Fields } from './api';
import { parseDecimal } from './format';

/** Primer enlace que aparece en un texto. */
export const findUrl = (text: string) => text.match(/https?:\/\/\S+/i)?.[0];

/** Lee los datos de un mueble del formulario. Lanza un error con el mensaje para la persona si algo no se entiende. */
export function readFields(form: HTMLFormElement): Fields {
  const fields: Fields = {};
  for (const [key, value] of new FormData(form)) fields[key] = String(value).trim();
  if (!fields.name && !fields.url) throw new Error('Ponle un nombre o un enlace.');
  for (const key of ['price', 'width', 'depth', 'height']) {
    const value = parseDecimal(String(fields[key]));
    if (Number.isNaN(value)) {
      throw new Error(key === 'price' ? 'Escribe el precio solo con números, por ejemplo 649,90.' : 'Escribe las medidas solo con números.');
    }
    fields[key] = value === null ? '' : key === 'price' ? Math.round(value * 100) : value;
  }
  if (fields.url) {
    // Al compartir desde una tienda, el enlace suele venir dentro de un texto.
    const text = String(fields.url);
    const url = findUrl(text) ?? `https://${text}`;
    if (!URL.canParse(url) || !new URL(url).hostname.includes('.')) throw new Error('Ese enlace no parece válido.');
    fields.url = url;
  }
  return fields;
}

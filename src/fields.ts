import type { Fields } from './api';
import { parseDecimal } from './format';

/** Lee los datos de un mueble del formulario. Lanza un error con el mensaje para la persona si algo no se entiende. */
export function readFields(form: HTMLFormElement): Fields {
  const fields: Fields = {};
  for (const [key, value] of new FormData(form)) fields[key] = String(value).trim();
  if (!fields.name) throw new Error('Ponle un nombre al mueble.');
  for (const key of ['price', 'width', 'depth', 'height']) {
    const value = parseDecimal(String(fields[key]));
    if (Number.isNaN(value)) {
      throw new Error(key === 'price' ? 'Escribe el precio solo con números, por ejemplo 649,90.' : 'Escribe las medidas solo con números.');
    }
    fields[key] = value === null ? '' : key === 'price' ? Math.round(value * 100) : value;
  }
  if (fields.url && !/^https?:\/\//i.test(String(fields.url))) fields.url = `https://${fields.url}`;
  return fields;
}

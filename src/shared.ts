import { findUrl } from './fields';

export interface Shared { name: string; url: string }

/**
 * Lo que llega desde el menú Compartir de Android (share_target del manifiesto): ?title=…&text=…&url=…
 * Se lee una vez al arrancar y se limpia la dirección para que recargar no lo repita.
 */
export const received: Shared | null = (() => {
  const params = new URLSearchParams(location.search);
  const get = (key: string) => params.get(key)?.trim() ?? '';
  const [title, text] = [get('title'), get('text')];
  // Casi todas las apps mandan el enlace dentro del texto.
  const url = findUrl(get('url')) ?? findUrl(text) ?? findUrl(title) ?? '';
  const name = findUrl(title) ? '' : title.slice(0, 80);
  if (!url && !name) return null;
  // El listado queda debajo, para que «volver» no salga de la app.
  history.replaceState(null, '', `${location.pathname}#/`);
  history.pushState(null, '', `${location.pathname}#/nuevo`);
  return { name, url };
})();

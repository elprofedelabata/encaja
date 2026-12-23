import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, loadData, send, type Fields } from './api';
import { preparePhoto } from './photo';
import { received } from './shared';
import type { Data, Item, Photo, Status } from './types';
import { AddItem, ErrorNote, Logo } from './ui';
import { Login, Setup } from './screens/Access';
import { Gallery } from './screens/Gallery';
import { ItemEdit } from './screens/ItemEdit';
import { ItemPage } from './screens/ItemPage';
import { Settings } from './screens/Settings';

type Session = 'loading' | 'setup' | 'login' | 'ready';
/** Envía un cambio y actualiza los datos. Lanza un error si falla. */
export type Act = (route: string, fields?: Fields) => Promise<Data & { savedId?: number }>;

/** true = me gusta, false = no me convence, null = retirar el voto. */
export type Vote = (itemId: number, value: boolean | null) => Promise<unknown>;

/** Marca un mueble como comprado o deshace la compra. */
export type Mark = (itemId: number, status: Status) => Promise<unknown>;

export const go = (path: string) => { location.hash = path; };
/** Cambia de pantalla sin dejar la actual en el historial. */
export const replace = (path: string) => location.replace(`#${path}`);

function useRoute(): string[] {
  const read = () => location.hash.replace(/^#\/?/, '').split('/');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const update = () => { setRoute(read()); scrollTo(0, 0); };
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return route;
}

export function App() {
  const [session, setSession] = useState<Session>('loading');
  const [data, setData] = useState<Data | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [shared, setShared] = useState(received);
  const [error, setError] = useState('');
  const [codeFile, setCodeFile] = useState('');
  const changes = useRef(0);
  const pending = useRef(0);
  const saved = useRef<Data | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [page, id] = useRoute();

  const refresh = useCallback(async () => {
    if (pending.current) return; // La respuesta del cambio ya traerá los datos.
    const started = changes.current;
    try {
      const result = await loadData();
      if (started !== changes.current) return; // Ha habido un cambio mientras tanto: esta copia ya es vieja.
      if ('needsSetup' in result) { setCodeFile(result.codeFile); return setSession('setup'); }
      saved.current = result;
      setData(result);
      setSession('ready');
      setError('');
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) setSession('login');
      else setError((reason as Error).message);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // Trae los cambios de la otra persona mientras la app está a la vista.
  useEffect(() => {
    if (session !== 'ready') return;
    const update = () => { if (document.visibilityState === 'visible') refresh(); };
    const timer = setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, [session, refresh]);

  /** Los cambios se envían de uno en uno, para que las respuestas lleguen en orden. */
  const enqueue = useCallback((route: string, fields?: Fields) => {
    pending.current++;
    const id = ++changes.current;
    const job = queue.current.then(async () => {
      try {
        const result = await send<Data & { savedId?: number }>(route, fields);
        saved.current = result;
        // Si ya hay otro cambio en marcha, lo que se ve es más nuevo que esta respuesta.
        if (id === changes.current) setData(result);
        setSession('ready');
        setError('');
        return result;
      } catch (reason) {
        if (id === changes.current && saved.current) setData(saved.current);
        if (reason instanceof ApiError && reason.status === 401) setSession('login');
        throw reason;
      } finally {
        pending.current--;
      }
    });
    queue.current = job.catch(() => {});
    return job;
  }, []);
  const act: Act = enqueue;

  /** El cambio se ve al momento y se guarda por detrás. Si falla, vuelve a como estaba. */
  const instant = useCallback((itemId: number, change: (item: Item, me: number) => Item, route: string, fields: Fields) => {
    setData((current) => current && {
      ...current,
      items: current.items.map((item) => (item.id === itemId ? change(item, current.me) : item)),
    });
    return enqueue(route, { id: itemId, ...fields });
  }, [enqueue]);

  const vote: Vote = useCallback((itemId, value) => instant(itemId, (item, me) => {
    const votes = { ...item.votes };
    if (value === null) delete votes[me];
    else votes[me] = value;
    return { ...item, votes };
  }, 'vote', { value: value === null ? '' : value ? '1' : '0' }), [instant]);

  const mark: Mark = useCallback((itemId, status) =>
    instant(itemId, (item) => ({ ...item, status }), 'status', { status }), [instant]);

  const pick = async (file: File) => {
    try {
      setPhoto(await preparePhoto(file));
      setShared(null);
      setError('');
      if (location.hash !== '#/nuevo') go('/nuevo');
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const logout = async () => {
    await send('logout');
    saved.current = null;
    setData(null);
    setPhoto(null);
    setSession('login');
    replace('/');
  };

  if (session === 'loading') {
    return (
      <main className="center">
        <Logo large />
        <ErrorNote message={error} />
        {error && <button className="button" onClick={refresh}>Reintentar</button>}
      </main>
    );
  }
  if (session === 'setup') return <Setup codeFile={codeFile} onDone={() => setSession('login')} />;
  if (session === 'login' || !data) return <Login act={act} />;

  const item = data.items.find((candidate) => candidate.id === Number(id));
  if (page === 'nuevo') {
    return <ItemEdit data={data} act={act} draft={photo ?? undefined} shared={shared}
      onClose={(savedId) => { setPhoto(null); setShared(null); replace(savedId ? `/mueble/${savedId}` : '/'); }} />;
  }
  if (page === 'editar' && item) {
    return <ItemEdit key={item.id} data={data} act={act} item={item}
      onClose={() => { if (history.length > 1) history.back(); else replace(`/mueble/${item.id}`); }} />;
  }
  if (page === 'mueble') return <ItemPage data={data} item={item} onVote={vote} onMark={mark} />;
  if (page === 'ajustes') return <Settings data={data} act={act} onLogout={logout} />;

  return (
    <>
      <main className="page gallery">
        <ErrorNote message={error} />
        <Gallery data={data} />
      </main>
      <AddItem onPick={pick} onBlank={() => { setPhoto(null); setShared(null); go('/nuevo'); }} />
    </>
  );
}

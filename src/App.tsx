import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, loadData, send, type Fields } from './api';
import { preparePhoto } from './photo';
import type { Data, Photo } from './types';
import { ErrorNote, Icon, Logo, PhotoPicker } from './ui';
import { Login, Setup } from './screens/Access';
import { Gallery } from './screens/Gallery';
import { ItemForm } from './screens/ItemForm';
import { ItemPage } from './screens/ItemPage';
import { Matches } from './screens/Matches';
import { Settings } from './screens/Settings';

type Session = 'loading' | 'setup' | 'login' | 'ready';
/** Envía un cambio y actualiza los datos. Lanza un error si falla. */
export type Act = (route: string, fields?: Fields) => Promise<Data & { savedId?: number }>;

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
  const [error, setError] = useState('');
  const [codeFile, setCodeFile] = useState('');
  const changes = useRef(0);
  const [page, id] = useRoute();

  const refresh = useCallback(async () => {
    const started = changes.current;
    try {
      const result = await loadData();
      if (started !== changes.current) return; // Ha habido un cambio mientras tanto: esta copia ya es vieja.
      if ('needsSetup' in result) { setCodeFile(result.codeFile); return setSession('setup'); }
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

  const act: Act = useCallback(async (route, fields) => {
    changes.current++;
    try {
      const result = await send<Data & { savedId?: number }>(route, fields);
      changes.current++;
      setData(result);
      setSession('ready');
      setError('');
      return result;
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) setSession('login');
      throw reason;
    }
  }, []);

  const pick = async (file: File) => {
    try {
      setPhoto(await preparePhoto(file));
      setError('');
      if (location.hash !== '#/nuevo') go('/nuevo');
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const logout = async () => {
    await send('logout');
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
  if (page === 'nuevo' && photo) {
    return <ItemForm data={data} photo={photo} act={act} onPhoto={pick} photoError={error}
      onDone={(savedId) => { setPhoto(null); replace(savedId ? `/mueble/${savedId}` : '/'); }} />;
  }
  if (page === 'editar' && item) {
    return <ItemForm key={item.id} data={data} item={item} act={act} onDone={() => history.back()} />;
  }
  if (page === 'mueble') return <ItemPage data={data} item={item} act={act} />;
  if (page === 'ajustes') return <Settings data={data} act={act} onLogout={logout} />;

  const both = page === 'los-dos';
  return (
    <>
      <main className="page">
        <ErrorNote message={error} />
        {both ? <Matches data={data} /> : <Gallery data={data} onPick={pick} />}
      </main>
      <nav className="nav">
        <a href="#/" aria-current={both ? undefined : 'page'}>Muebles</a>
        <PhotoPicker camera className="button" onPick={pick}><Icon name="camera" />Hacer foto</PhotoPicker>
        <a href="#/los-dos" aria-current={both ? 'page' : undefined}>Los dos</a>
      </nav>
    </>
  );
}

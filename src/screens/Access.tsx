import { useState, type FormEvent } from 'react';
import type { Act } from '../App';
import { send, type Fields } from '../api';
import { ErrorNote, Field, Logo } from '../ui';

function useSubmit(action: (fields: Fields) => Promise<unknown>) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await action(Object.fromEntries(new FormData(event.currentTarget)) as Fields);
    } catch (reason) {
      setError((reason as Error).message);
    }
    setBusy(false);
  };
  return { error, busy, submit };
}

export function Login({ act }: { act: Act }) {
  const { error, busy, submit } = useSubmit((fields) => act('login', fields));
  return (
    <main className="center">
      <Logo large />
      <form className="form" onSubmit={submit}>
        <Field label="Usuario" name="username" autoComplete="username" autoCapitalize="none" required />
        <Field label="Contraseña" name="password" type="password" autoComplete="current-password" required />
        <ErrorNote message={error} />
        <button className="button" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  );
}

export function Setup({ codeFile, onDone }: { codeFile: string; onDone: () => void }) {
  const { error, busy, submit } = useSubmit(async (fields) => { await send('setup', fields); onDone(); });
  return (
    <main className="center">
      <Logo large />
      <form className="form" onSubmit={submit}>
        <h1>Primera vez</h1>
        <p className="muted">El código está en tu hosting, junto a la carpeta public_html, en <b>{codeFile}</b>.</p>
        <Field label="Código de instalación" name="code" autoComplete="off" autoCapitalize="characters" required />
        {[1, 2].map((n) => (
          <fieldset key={n}>
            <legend>{n === 1 ? 'Tu acceso' : 'El acceso de tu pareja'}</legend>
            <Field label="Nombre" name={`name${n}`} autoComplete="off" maxLength={40} required />
            <Field label="Usuario" name={`username${n}`} autoComplete="off" autoCapitalize="none" maxLength={40} required />
            <Field label="Contraseña (mínimo 8 caracteres)" name={`password${n}`} type="password"
              autoComplete="new-password" minLength={8} required />
          </fieldset>
        ))}
        <ErrorNote message={error} />
        <button className="button" disabled={busy}>{busy ? 'Creando…' : 'Crear los dos accesos'}</button>
      </form>
    </main>
  );
}

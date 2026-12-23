import { useEffect, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import type { Act } from '../App';
import { send, type Fields } from '../api';
import { ErrorNote, Icon, Logo, type IconName } from '../ui';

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

/** Muebles de línea que se repiten de fondo en la cabecera: [trazo, x, y, giro]. */
const FURNITURE: [string, number, number, number][] = [
  ['M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2', 12, 14, -8],
  ['M12 10v10M8 20.5h8M8.5 3h7l3 7h-13z', 92, 6, 8],
  ['M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2.5-5-6-5 0 3 2.5 5 6 5zM8 21h8', 166, 22, -6],
  ['M3 8h18M5.5 8v12M18.5 8v12', 52, 84, 6],
  ['M4 4h16v16H4zM4 10.7h16M4 15.3h16M11 7.3h2M11 13h2M11 17.7h2', 132, 94, -7],
  ['M7 3v18M7 12h10v9M7 16.5h10', 14, 152, 10],
  ['M3 6v14M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-8v6M3 13h7', 92, 164, -5],
  ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 7.5V12l3 2', 172, 158, 0],
];

function Access({ children }: { children: ReactNode }) {
  // La barra de estado del móvil toma el color de la cabecera.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]');
    const before = meta?.content ?? '';
    if (meta) meta.content = '#465a70';
    return () => { if (meta) meta.content = before; };
  }, []);

  return (
    <main className="access">
      <header className="hero">
        <svg className="hero-art" aria-hidden="true">
          <pattern id="furniture" width="232" height="226" patternUnits="userSpaceOnUse">
            {FURNITURE.map(([path, x, y, turn]) => (
              <path key={path} d={path} transform={`translate(${x} ${y}) scale(1.9) rotate(${turn} 12 12)`} />
            ))}
          </pattern>
          <rect width="100%" height="100%" fill="url(#furniture)" />
        </svg>
        <Logo large />
        <p>Los muebles que os gustan, en un solo sitio</p>
      </header>
      <div className="sheet">{children}</div>
    </main>
  );
}

function AccessField({ icon, label, type = 'text', ...input }: { icon: IconName; label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  const secret = type === 'password';
  return (
    <div className="access-field">
      <label>
        <span>{label}</span>
        <Icon name={icon} />
        <input type={secret && visible ? 'text' : type} {...input} />
      </label>
      {secret && (
        <button type="button" aria-label={visible ? 'Ocultar la contraseña' : 'Ver la contraseña'} onClick={() => setVisible(!visible)}>
          <Icon name={visible ? 'eyeOff' : 'eye'} />
        </button>
      )}
    </div>
  );
}

export function Login({ act }: { act: Act }) {
  const { error, busy, submit } = useSubmit((fields) => act('login', fields));
  return (
    <Access>
      <form className="form" onSubmit={submit}>
        <AccessField icon="user" label="Usuario" name="username" autoComplete="username" autoCapitalize="none" required />
        <AccessField icon="lock" label="Contraseña" name="password" type="password" autoComplete="current-password" required />
        <ErrorNote message={error} />
        <button className="button" disabled={busy}><Icon name="enter" />{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </Access>
  );
}

export function Setup({ codeFile, onDone }: { codeFile: string; onDone: () => void }) {
  const { error, busy, submit } = useSubmit(async (fields) => { await send('setup', fields); onDone(); });
  return (
    <Access>
      <form className="form" onSubmit={submit}>
        <h1>Primera vez</h1>
        <p className="muted">El código está en tu hosting, junto a la carpeta public_html, en <b>{codeFile}</b>.</p>
        <AccessField icon="key" label="Código de instalación" name="code" autoComplete="off" autoCapitalize="characters" required />
        {[1, 2].map((n) => (
          <fieldset key={n}>
            <legend>{n === 1 ? 'Tu acceso' : 'El acceso de tu pareja'}</legend>
            <AccessField icon="user" label="Nombre" name={`name${n}`} autoComplete="off" maxLength={40} required />
            <AccessField icon="at" label="Usuario" name={`username${n}`} autoComplete="off" autoCapitalize="none" maxLength={40} required />
            <AccessField icon="lock" label="Contraseña (mínimo 8 caracteres)" name={`password${n}`} type="password"
              autoComplete="new-password" minLength={8} required />
          </fieldset>
        ))}
        <ErrorNote message={error} />
        <button className="button" disabled={busy}><Icon name="check" />{busy ? 'Creando…' : 'Crear los dos accesos'}</button>
      </form>
    </Access>
  );
}

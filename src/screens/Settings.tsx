import { useState, type FormEvent } from 'react';
import type { Act } from '../App';
import type { Data, Room } from '../types';
import { ErrorNote, Field, Icon } from '../ui';

export function Settings({ data, act, onLogout }: { data: Data; act: Act; onLogout: () => Promise<void> }) {
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const attempt = async (action: () => Promise<unknown>, done = '') => {
    setError('');
    setNotice('');
    try { await action(); setNotice(done); return true; } catch (reason) { setError((reason as Error).message); return false; }
  };
  const submit = (route: string, done: string) => async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (await attempt(() => act(route, Object.fromEntries(new FormData(form)) as Record<string, string>), done)) form.reset();
  };
  const rename = (room: Room) => {
    const name = prompt('Nuevo nombre de la habitación', room.name)?.trim();
    if (name && name !== room.name) attempt(() => act('room', { id: room.id, name }));
  };
  const remove = (room: Room) => {
    if (confirm(`¿Eliminar «${room.name}»? Sus muebles se quedarán sin habitación.`)) attempt(() => act('room-delete', { id: room.id }));
  };

  return (
    <main className="page settings">
      <header className="top">
        <a className="round" href="#/" aria-label="Volver"><Icon name="back" /></a>
        <h1 className="title-small">Ajustes</h1>
      </header>
      <ErrorNote message={error} />
      {notice && <p className="notice" role="status">{notice}</p>}

      <h2>Habitaciones</h2>
      <ul className="rooms">
        {data.rooms.map((room) => (
          <li key={room.id}>
            <span>{room.name}</span>
            <button className="link" onClick={() => rename(room)} aria-label={`Cambiar el nombre de ${room.name}`}>Cambiar</button>
            <button className="link danger" onClick={() => remove(room)} aria-label={`Eliminar ${room.name}`}>Eliminar</button>
          </li>
        ))}
      </ul>
      <form className="add-room" onSubmit={submit('room', 'Habitación añadida.')}>
        <Field label="Nueva habitación" name="name" maxLength={30} autoComplete="off" required />
        <button className="button dark">Añadir</button>
      </form>

      <h2>Tu contraseña</h2>
      <form className="form" onSubmit={submit('password', 'Contraseña cambiada.')}>
        <Field label="Contraseña actual" name="current" type="password" autoComplete="current-password" required />
        <Field label="Contraseña nueva (mínimo 8 caracteres)" name="next" type="password" autoComplete="new-password" minLength={8} required />
        <button className="button dark">Cambiar contraseña</button>
      </form>

      <button className="button outline logout" onClick={() => attempt(onLogout)}>Cerrar sesión</button>
    </main>
  );
}

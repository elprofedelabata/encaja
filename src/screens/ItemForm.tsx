import { useState, type FormEvent } from 'react';
import type { Act } from '../App';
import { readFields } from '../fields';
import type { Data, Photo } from '../types';
import { ErrorNote, Field, PhotoPicker } from '../ui';

interface Props {
  data: Data;
  act: Act;
  photo: Photo;
  photoError: string;
  onPhoto: (file: File) => void;
  onDone: (savedId?: number) => void;
}

export function ItemForm({ data, act, photo, photoError, onPhoto, onDone }: Props) {
  const [roomId, setRoomId] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    try {
      const fields = { ...readFields(event.currentTarget), roomId, photo: photo.full, thumb: photo.thumb };
      setBusy(true);
      onDone((await act('item', fields)).savedId);
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className="page">
      <header className="top">
        <h1 className="title-small">Nuevo mueble</h1>
        <button className="link" type="button" onClick={() => onDone()}>Cancelar</button>
      </header>
      <form className="form" onSubmit={save}>
        <div className="form-photo">
          <img src={photo.preview} alt="Foto del mueble" />
          <PhotoPicker className="pill" onPick={onPhoto}>Cambiar foto</PhotoPicker>
        </div>
        <Field label="Nombre" name="name" maxLength={80} autoComplete="off" required />
        <div className="two">
          <Field label="Precio (€)" name="price" inputMode="decimal" autoComplete="off" />
          <Field label="Tienda" name="store" maxLength={80} placeholder="¿Dónde lo viste?" />
        </div>
        <fieldset>
          <legend>Medidas (cm)</legend>
          <div className="three">
            <Field label="Ancho" name="width" inputMode="decimal" autoComplete="off" />
            <Field label="Fondo" name="depth" inputMode="decimal" autoComplete="off" />
            <Field label="Alto" name="height" inputMode="decimal" autoComplete="off" />
          </div>
        </fieldset>
        <fieldset>
          <legend>Habitación</legend>
          <div className="chips">
            {data.rooms.map(({ id, name }) => (
              <button key={id} type="button" className="chip" aria-pressed={roomId === id}
                onClick={() => setRoomId(roomId === id ? 0 : id)}>{name}</button>
            ))}
          </div>
        </fieldset>
        <details>
          <summary>Enlace y notas</summary>
          <div className="form">
            <Field label="Enlace" name="url" inputMode="url" autoCapitalize="none" maxLength={1000} />
            <label className="field"><span>Notas</span><textarea name="notes" rows={3} maxLength={2000} /></label>
          </div>
        </details>
        <ErrorNote message={error || photoError} />
        <button className="button" disabled={busy}>{busy ? 'Guardando…' : 'Guardar mueble'}</button>
      </form>
    </main>
  );
}

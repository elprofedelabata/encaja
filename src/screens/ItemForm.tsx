import { useState, type FormEvent } from 'react';
import type { Act } from '../App';
import { photoUrl, type Fields } from '../api';
import { parseDecimal, toInput } from '../format';
import { preparePhoto } from '../photo';
import type { Data, Item, Photo } from '../types';
import { ErrorNote, Field, PhotoPicker } from '../ui';

interface Props {
  data: Data;
  act: Act;
  item?: Item;
  photo?: Photo;
  photoError?: string;
  onPhoto?: (file: File) => void;
  onDone: (savedId?: number) => void;
}

export function ItemForm({ data, act, item, photo: draft, photoError = '', onPhoto, onDone }: Props) {
  const [replacement, setReplacement] = useState<Photo | null>(null);
  const [roomId, setRoomId] = useState(item?.roomId ?? 0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const photo = draft ?? replacement;

  const change = async (file: File) => {
    if (onPhoto) return onPhoto(file);
    try { setReplacement(await preparePhoto(file)); } catch (reason) { setError((reason as Error).message); }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields: Fields = { roomId };
    for (const [key, value] of new FormData(event.currentTarget)) fields[key] = String(value).trim();
    for (const key of ['price', 'width', 'depth', 'height']) {
      const value = parseDecimal(String(fields[key]));
      if (Number.isNaN(value)) {
        return setError(key === 'price' ? 'Escribe el precio solo con números, por ejemplo 649,90.' : 'Escribe las medidas solo con números.');
      }
      fields[key] = value === null ? '' : key === 'price' ? Math.round(value * 100) : value;
    }
    if (fields.url && !/^https?:\/\//i.test(String(fields.url))) fields.url = `https://${fields.url}`;
    if (item) fields.id = item.id;
    if (photo) Object.assign(fields, { photo: photo.full, thumb: photo.thumb });
    setBusy(true);
    setError('');
    try {
      onDone((await act('item', fields)).savedId);
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!item || !confirm(`¿Eliminar «${item.name}» y su foto? No se puede deshacer.`)) return;
    try { await act('item-delete', { id: item.id }); location.replace('#/'); } catch (reason) { setError((reason as Error).message); }
  };

  return (
    <main className="page">
      <header className="top">
        <h1 className="title-small">{item ? 'Editar mueble' : 'Nuevo mueble'}</h1>
        <button className="link" type="button" onClick={() => onDone()}>Cancelar</button>
      </header>
      <form className="form" onSubmit={save}>
        <div className="form-photo">
          <img src={photo?.preview ?? photoUrl(item!.photo)} alt="Foto del mueble" />
          <PhotoPicker className="pill" onPick={change}>Cambiar foto</PhotoPicker>
        </div>
        <Field label="Nombre" name="name" defaultValue={item?.name} maxLength={80} autoComplete="off" required />
        <div className="two">
          <Field label="Precio (€)" name="price" inputMode="decimal" autoComplete="off"
            defaultValue={toInput(item?.price == null ? null : item.price / 100)} />
          <Field label="Tienda" name="store" defaultValue={item?.store} maxLength={80} placeholder="¿Dónde lo viste?" />
        </div>
        <fieldset>
          <legend>Medidas (cm)</legend>
          <div className="three">
            <Field label="Ancho" name="width" inputMode="decimal" autoComplete="off" defaultValue={toInput(item?.width ?? null)} />
            <Field label="Fondo" name="depth" inputMode="decimal" autoComplete="off" defaultValue={toInput(item?.depth ?? null)} />
            <Field label="Alto" name="height" inputMode="decimal" autoComplete="off" defaultValue={toInput(item?.height ?? null)} />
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
        <details open={!!(item?.url || item?.notes)}>
          <summary>Enlace y notas</summary>
          <div className="form">
            <Field label="Enlace" name="url" inputMode="url" autoCapitalize="none" defaultValue={item?.url} maxLength={1000} />
            <label className="field"><span>Notas</span><textarea name="notes" rows={3} defaultValue={item?.notes} maxLength={2000} /></label>
          </div>
        </details>
        <ErrorNote message={error || photoError} />
        <button className="button" disabled={busy}>{busy ? 'Guardando…' : item ? 'Guardar cambios' : 'Guardar mueble'}</button>
        {item && <button type="button" className="link danger" onClick={remove}>Eliminar mueble</button>}
      </form>
    </main>
  );
}

import { useState, type FormEvent, type MouseEvent } from 'react';
import type { Act } from '../App';
import { photoUrl } from '../api';
import { readFields } from '../fields';
import { nameOf, toInput } from '../format';
import { preparePhoto } from '../photo';
import type { Shared } from '../shared';
import type { Data, Item, Photo } from '../types';
import { ErrorNote, Icon, NoPhoto, PhotoPicker } from '../ui';
import { Row } from './ItemPage';

interface Props {
  data: Data;
  act: Act;
  /** Sin mueble, se está añadiendo uno nuevo, con la foto `draft` o sin imagen. */
  item?: Item;
  draft?: Photo;
  /** Nombre y enlace que llegan desde el menú Compartir. */
  shared?: Shared | null;
  /** Sale de la pantalla. Lleva el id si se ha creado un mueble. */
  onClose: (savedId?: number) => void;
}

/** La ficha con los campos desbloqueados, para editar un mueble o añadir uno. "Guardar" ocupa el sitio de "Editar". */
export function ItemEdit({ data, act, item, draft, shared, onClose }: Props) {
  const [photo, setPhoto] = useState<Photo | null>(draft ?? null);
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async (file: File) => {
    try {
      setPhoto(await preparePhoto(file));
      setChanged(true);
      setError('');
    } catch (reason) {
      setError((reason as Error).message);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (item && !changed) return onClose();
    setError('');
    try {
      const fields = { ...readFields(event.currentTarget), ...(item && { id: item.id }), ...(photo && { photo: photo.full, thumb: photo.thumb }) };
      setBusy(true);
      onClose((await act('item', fields)).savedId);
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  };

  const cancel = (event: MouseEvent) => {
    event.preventDefault();
    if (!changed || confirm(item ? '¿Salir sin guardar los cambios?' : '¿Salir sin guardar el mueble?')) onClose();
  };

  const remove = async () => {
    if (!item || !confirm(`¿Eliminar «${nameOf(item)}»? No se puede deshacer.`)) return;
    try { await act('item-delete', { id: item.id }); location.replace('#/'); } catch (reason) { setError((reason as Error).message); }
  };

  const src = photo?.preview ?? (item?.photo ? photoUrl(item.photo) : '');

  const size = (name: 'width' | 'depth' | 'height', label: string) => (
    <input name={name} aria-label={`${label} en centímetros`} placeholder={label} inputMode="decimal" autoComplete="off"
      defaultValue={toInput(item?.[name] ?? null)} />
  );

  return (
    <main className="item">
      <div className="item-photo">
        {src ? <img src={src} alt="Foto del mueble" /> : <NoPhoto />}
        <button className="round" aria-label="Cancelar" onClick={cancel}><Icon name="close" /></button>
        <button className="pill save" form="edit" disabled={busy}><Icon name="check" />{busy ? 'Guardando…' : 'Guardar'}</button>
        <div className="photo-buttons" role="group" aria-label="Cambiar la foto">
          <PhotoPicker camera className="photo-button" onPick={pick}><Icon name="camera" /><span className="hidden">Hacer otra foto</span></PhotoPicker>
          <PhotoPicker className="photo-button" onPick={pick}><Icon name="image" /><span className="hidden">Elegir de la galería</span></PhotoPicker>
        </div>
      </div>
      <form id="edit" className="item-body editing" onSubmit={save} onInput={() => setChanged(true)} noValidate>
        <div className="item-title">
          <input className="edit-name" name="name" aria-label="Nombre" placeholder="Nombre" defaultValue={item?.name ?? shared?.name} maxLength={80} autoComplete="off" />
          <span className="edit-price">
            <input name="price" aria-label="Precio en euros" placeholder="Precio" inputMode="decimal" autoComplete="off"
              defaultValue={toInput(item?.price == null ? null : item.price / 100)} />€
          </span>
        </div>
        <dl>
          <Row icon="room" label="Habitación">
            <select name="roomId" aria-label="Habitación" defaultValue={item?.roomId ?? 0}>
              <option value={0}>–</option>
              {data.rooms.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </Row>
          <Row icon="shop" label="Tienda"><input name="store" aria-label="Tienda" placeholder="–" defaultValue={item?.store} maxLength={80} /></Row>
          <Row icon="ruler" label="Medidas">
            <span className="edit-size">{size('width', 'Ancho')}×{size('depth', 'Fondo')}×{size('height', 'Alto')}</span>
          </Row>
          <Row icon="link" label="Enlace">
            <input name="url" aria-label="Enlace" placeholder="–" inputMode="url" autoCapitalize="none" autoComplete="off" defaultValue={item?.url ?? shared?.url} maxLength={1000} />
          </Row>
        </dl>
        <textarea name="notes" aria-label="Notas" placeholder="Notas" rows={2} defaultValue={item?.notes} maxLength={2000} />
        <ErrorNote message={error} />
        {item && <button type="button" className="link danger" onClick={remove}><Icon name="trash" />Eliminar mueble</button>}
      </form>
    </main>
  );
}

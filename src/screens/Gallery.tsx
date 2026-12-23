import { useState } from 'react';
import { photoUrl } from '../api';
import { formatPrice, voteLabel } from '../format';
import type { Data, Status } from '../types';
import { Icon, Logo, PhotoPicker } from '../ui';

// Se recuerdan al entrar en una ficha y volver.
let lastStatus: Status = 'candidato';
let lastRoom = 0;

const EMPTY: Record<Status, string> = {
  candidato: 'Haz una foto al primer mueble que os guste.',
  comprado: 'Aquí aparecerán los muebles que compréis.',
  descartado: 'No habéis descartado ninguno.',
};

export function Gallery({ data, onPick }: { data: Data; onPick: (file: File) => void }) {
  const [status, setStatus] = useState(lastStatus);
  const [chosen, setRoom] = useState(lastRoom);
  lastStatus = status;
  lastRoom = chosen;
  const room = data.rooms.some(({ id }) => id === chosen) ? chosen : 0;
  const items = data.items.filter((item) => item.status === status && (!room || item.roomId === room));

  return (
    <>
      <header className="top">
        <h1><Logo /></h1>
        <select aria-label="Qué muebles ver" value={status} onChange={(event) => setStatus(event.target.value as Status)}>
          <option value="candidato">Candidatos</option>
          <option value="comprado">Comprados</option>
          <option value="descartado">Descartados</option>
        </select>
        <a className="round" href="#/ajustes" aria-label="Ajustes"><Icon name="settings" /></a>
      </header>
      <div className="chips scroll" role="group" aria-label="Habitación">
        {[{ id: 0, name: 'Todos' }, ...data.rooms].map(({ id, name }) => (
          <button key={id} className="chip" aria-pressed={room === id} onClick={() => setRoom(id)}>{name}</button>
        ))}
      </div>
      {!items.length && <p className="empty">{room ? 'No hay muebles en esta habitación.' : EMPTY[status]}</p>}
      <div className="grid">
        {items.map((item) => {
          const label = voteLabel(data, item);
          return (
            <a key={item.id} className="card" href={`#/mueble/${item.id}`}>
              <img src={photoUrl(item.photo, true)} alt="" loading="lazy" />
              <b>{item.name}</b>
              <span className="card-foot">
                {formatPrice(item.price)}
                <span className={label === 'Los dos' ? 'tag tag-both' : 'tag'}>{label}</span>
              </span>
            </a>
          );
        })}
        {status === 'candidato' && (
          <PhotoPicker className="upload" onPick={onPick}><Icon name="image" />Subir de la galería</PhotoPicker>
        )}
      </div>
    </>
  );
}

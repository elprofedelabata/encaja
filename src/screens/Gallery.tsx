import { useState } from 'react';
import { photoUrl } from '../api';
import { formatPrice, isMatch, voteLabel } from '../format';
import type { Data, Item, Status } from '../types';
import { Icon, Logo } from '../ui';

type Tab = Status | 'los-dos';

const TABS: { id: Tab; name: string; empty: string }[] = [
  { id: 'candidato', name: 'Candidatos', empty: 'Añade la foto del primer mueble que os guste.' },
  { id: 'los-dos', name: 'Los dos', empty: 'Cuando los dos votéis «Me gusta» en un mueble, aparecerá aquí.' },
  { id: 'comprado', name: 'Comprados', empty: 'Aquí aparecerán los muebles que compréis.' },
  { id: 'descartado', name: 'Descartados', empty: 'No habéis descartado ninguno.' },
];

// Se recuerdan al entrar en una ficha y volver.
let lastTab: Tab = 'candidato';
let lastRoom = 0;

export function Gallery({ data }: { data: Data }) {
  const [tab, setTab] = useState(lastTab);
  const [chosen, setRoom] = useState(lastRoom);
  lastTab = tab;
  lastRoom = chosen;
  const room = data.rooms.some(({ id }) => id === chosen) ? chosen : 0;
  const inTab = data.items.filter((item) =>
    tab === 'los-dos' ? item.status === 'candidato' && isMatch(data, item) : item.status === tab);
  const items = inTab.filter((item) => !room || item.roomId === room);

  return (
    <>
      <header className="top">
        <h1><Logo /></h1>
        <a className="round" href="#/ajustes" aria-label="Ajustes"><Icon name="settings" /></a>
      </header>
      <div className="tabs" role="group" aria-label="Qué muebles ver">
        {TABS.map(({ id, name }) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>
        ))}
      </div>
      <div className="chips scroll" role="group" aria-label="Habitación">
        {[{ id: 0, name: 'Todos' }, ...data.rooms].map(({ id, name }) => (
          <button key={id} className="chip" aria-pressed={room === id} onClick={() => setRoom(id)}>{name}</button>
        ))}
      </div>
      {!items.length && (
        <p className="empty">{inTab.length ? 'No hay muebles en esta habitación.' : TABS.find(({ id }) => id === tab)!.empty}</p>
      )}
      {tab === 'los-dos' && items.length > 0 && <Total items={items} />}
      <div className="grid">
        {items.map((item) => {
          const label = voteLabel(data, item);
          return (
            <a key={item.id} className="card" href={`#/mueble/${item.id}`}>
              <img src={photoUrl(item.photo, true)} alt="" loading="lazy" />
              <b>{item.name}</b>
              <span className="card-foot">
                {formatPrice(item.price)}
                {tab !== 'los-dos' && <span className={label === 'Los dos' ? 'tag tag-both' : 'tag'}>{label}</span>}
              </span>
            </a>
          );
        })}
      </div>
    </>
  );
}

function Total({ items }: { items: Item[] }) {
  const unpriced = items.filter((item) => item.price === null).length;
  return (
    <div className="total">
      <span>
        {items.length === 1 ? 'Si lo compráis' : `Si compráis los ${items.length}`}
        {unpriced > 0 && <small>{unpriced === 1 ? 'Falta 1 precio' : `Faltan ${unpriced} precios`}</small>}
      </span>
      <b>{formatPrice(items.reduce((sum, item) => sum + (item.price ?? 0), 0))}</b>
    </div>
  );
}

import { useState, type CSSProperties } from 'react';
import { photoUrl } from '../api';
import { formatPrice, formatSize, isMatch } from '../format';
import type { Data, Item, Status } from '../types';
import { Icon, Logo, type IconName } from '../ui';

type Tab = Status | 'aprobado';

const TABS: { id: Tab; name: string; icon: IconName; color: string; edge: string; empty: string }[] = [
  { id: 'candidato', name: 'Candidatos', icon: 'armchair', color: '#fffaea', edge: '#e9d59a', empty: 'Añade la foto del primer mueble que os guste.' },
  { id: 'aprobado', name: 'Aprobados', icon: 'star', color: '#fef3ef', edge: '#efc4b6', empty: 'Cuando los dos votéis «Me gusta» en un mueble, aparecerá aquí.' },
  { id: 'comprado', name: 'Comprados', icon: 'bag', color: '#f0f8f4', edge: '#b4d6c5', empty: 'Aquí aparecerán los muebles que compréis.' },
  { id: 'descartado', name: 'Descartados', icon: 'cross', color: '#f2f5f9', edge: '#c2ccd9', empty: 'No habéis descartado ninguno.' },
];

const tint = (color: string, edge: string) => ({ '--tab': color, '--tab-edge': edge }) as CSSProperties;

// Se recuerdan al entrar en una ficha y volver.
let lastTab: Tab = 'candidato';
let lastRoom = 0;

export function Gallery({ data }: { data: Data }) {
  const [tab, setTab] = useState(lastTab);
  const [chosen, setRoom] = useState(lastRoom);
  lastTab = tab;
  lastRoom = chosen;
  const room = data.rooms.some(({ id }) => id === chosen) ? chosen : 0;
  const current = TABS.find(({ id }) => id === tab)!;
  const inTab = data.items.filter((item) =>
    tab === 'aprobado' ? item.status === 'candidato' && isMatch(data, item) : item.status === tab);
  const items = inTab.filter((item) => !room || item.roomId === room);

  return (
    <>
      <header className="top">
        <h1><Logo /></h1>
        <a className="round" href="#/ajustes" aria-label="Ajustes"><Icon name="settings" /></a>
      </header>
      <div className="tabs" role="group" aria-label="Qué muebles ver">
        {TABS.map(({ id, name, icon, color, edge }) => (
          <button key={id} aria-pressed={tab === id} style={tint(color, edge)} onClick={() => setTab(id)}>
            <Icon name={icon} />{name}
          </button>
        ))}
      </div>
      <section className="panel" aria-label={current.name} style={tint(current.color, current.edge)}>
        <div className="chips scroll" role="group" aria-label="Habitación">
          {[{ id: 0, name: 'Todos' }, ...data.rooms].map(({ id, name }) => (
            <button key={id} className="chip" aria-pressed={room === id} onClick={() => setRoom(id)}>{name}</button>
          ))}
        </div>
        {!items.length && (
          <p className="empty">{inTab.length ? 'No hay muebles en esta habitación.' : current.empty}</p>
        )}
        {tab === 'aprobado' && items.length > 0 && <Total items={items} />}
        <div className="cards">
          {items.map((item) => {
            const size = formatSize(item);
            return (
              <a key={item.id} className="card" href={`#/mueble/${item.id}`}>
                <span className="card-photo">
                  <img src={photoUrl(item.photo, true)} alt="" loading="lazy" />
                  {tab === 'candidato' && isMatch(data, item) && (
                    <span className="approved" role="img" aria-label="Aprobado"><Icon name="star" /></span>
                  )}
                  {tab === 'candidato' && item.votes[data.me] === undefined && <span className="to-vote">Falta tu voto</span>}
                </span>
                <span className="card-info">
                  <b>{item.name}</b>
                  <span className="card-price">
                    <span>{formatPrice(item.price)}</span>
                    {item.store && <span className="card-store">{item.store}</span>}
                  </span>
                  {size && <span className="card-size">{size}</span>}
                </span>
              </a>
            );
          })}
        </div>
      </section>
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

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { photoUrl } from '../api';
import { categoryOf, formatPrice, roomName, sizeLine } from '../format';
import { useSwipe } from '../swipe';
import type { Category, Data, Item } from '../types';
import { Icon, Logo, type IconName } from '../ui';

const TABS: { id: Category; name: string; icon: IconName; color: string; edge: string; empty: string }[] = [
  { id: 'candidato', name: 'Candidatos', icon: 'armchair', color: '#fffaea', edge: '#e9d59a', empty: 'Añade la foto del primer mueble que os guste.' },
  { id: 'aprobado', name: 'Aprobados', icon: 'star', color: '#fef3ef', edge: '#efc4b6', empty: 'Cuando los dos votéis «Me gusta» en un mueble, aparecerá aquí.' },
  { id: 'comprado', name: 'Comprados', icon: 'bag', color: '#f0f8f4', edge: '#b4d6c5', empty: 'Aquí aparecerán los muebles que compréis.' },
  { id: 'descartado', name: 'Descartados', icon: 'cross', color: '#f2f5f9', edge: '#c2ccd9', empty: 'Aquí irán los muebles que no os convenzan a ninguno.' },
];

const tint = (color: string, edge: string) => ({ '--tab': color, '--tab-edge': edge }) as CSSProperties;

// Se recuerdan al entrar en una ficha y volver.
let lastTab: Category = 'candidato';
let lastRoom = 0;

export function Gallery({ data }: { data: Data }) {
  const [tab, setTab] = useState(lastTab);
  const [chosen, setRoom] = useState(lastRoom);
  lastTab = tab;
  lastRoom = chosen;
  const room = data.rooms.some(({ id }) => id === chosen) ? chosen : 0;
  const current = TABS.find(({ id }) => id === tab)!;
  const inTab = data.items.filter((item) => categoryOf(data, item) === tab);
  const empty = tab === 'candidato' && data.items.length ? 'No queda ninguno por decidir.' : current.empty;
  const items = inTab.filter((item) => !room || item.roomId === room);

  const rooms = [{ id: 0, name: 'Todos' }, ...data.rooms];
  const position = rooms.findIndex(({ id }) => id === room);
  const { content, handlers } = useSwipe(position, rooms.length, (index) => setRoom(rooms[index].id));
  const chips = useRef<HTMLDivElement>(null);

  // Mantiene a la vista el botón de la habitación elegida.
  useEffect(() => {
    const strip = chips.current!;
    const chip = strip.children[position].getBoundingClientRect();
    const box = strip.getBoundingClientRect();
    strip.scrollTo({ left: strip.scrollLeft + chip.left - box.left - (box.width - chip.width) / 2, behavior: 'smooth' });
  }, [position]);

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
      <section className="panel" aria-label={current.name} style={tint(current.color, current.edge)} {...handlers}>
        <div className="chips scroll" ref={chips} role="group" aria-label="Habitación">
          {rooms.map(({ id, name }) => (
            <button key={id} className="chip" aria-pressed={room === id} onClick={() => setRoom(id)}>{name}</button>
          ))}
        </div>
        <div className="room" ref={content}>
          {!items.length && (
            <p className="empty">{inTab.length ? 'No hay muebles en esta habitación.' : empty}</p>
          )}
          {tab === 'aprobado' && items.length > 0 && <Total items={items} />}
          <div className="cards">
            {items.map((item) => (
              <a key={item.id} className="card" href={`#/mueble/${item.id}`}>
                <img src={photoUrl(item.photo, true)} alt="" loading="lazy" />
                <span className="card-info">
                  <b>{item.name}</b>
                  <span className="card-price">
                    <span><Icon name="euro" />{item.price === null ? '– €' : formatPrice(item.price)}</span>
                    <span className="card-store"><Icon name="shop" />{item.store || '–'}</span>
                  </span>
                  <span className="card-size">
                    <span><Icon name="ruler" />{sizeLine(item)}</span>
                    {item.roomId !== null && <span className="card-room">{roomName(data, item)}</span>}
                  </span>
                </span>
                {tab === 'candidato' && (
                  <span className="card-votes">
                    {data.users.map(({ id, name }) => <VoteStar key={id} name={name} vote={item.votes[id]} />)}
                  </span>
                )}
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

/** Estrella con la inicial de cada persona: vacía sin voto, verde si le gusta y roja si no. */
function VoteStar({ name, vote }: { name: string; vote?: boolean }) {
  const [state, label] = vote === undefined ? ['', 'aún no ha votado'] : vote ? ['star-yes', 'le gusta'] : ['star-no', 'no le convence'];
  return (
    <svg className={`star ${state}`} viewBox="0 0 32 32" role="img" aria-label={`${name}: ${label}`}>
      <path d="M16.0 2.6L20.8 10.0L29.3 12.3L23.8 19.1L24.2 27.9L16.0 24.8L7.8 27.9L8.2 19.1L2.7 12.3L11.2 10.0z" />
      <text x="16" y="20.8" textAnchor="middle">{[...name][0].toUpperCase()}</text>
    </svg>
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

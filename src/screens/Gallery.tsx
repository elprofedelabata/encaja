import { useEffect, useRef, useState } from 'react';
import { photoUrl } from '../api';
import { CATEGORIES, tint } from '../categories';
import { categoryOf, formatPrice, nameOf, roomName, sizeLine } from '../format';
import { useSwipe } from '../swipe';
import type { Category, Data, Item } from '../types';
import { Icon, Logo, NoPhoto, VoteStar } from '../ui';

// Se recuerdan al entrar en una ficha y volver.
let lastTab: Category = 'candidato';
let lastRoom = 0;

export function Gallery({ data }: { data: Data }) {
  const [tab, setTab] = useState(lastTab);
  const [chosen, setRoom] = useState(lastRoom);
  lastTab = tab;
  lastRoom = chosen;
  const room = data.rooms.some(({ id }) => id === chosen) ? chosen : 0;
  const current = CATEGORIES.find(({ id }) => id === tab)!;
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
        {CATEGORIES.map(({ id, name, icon, color, edge }) => (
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
          {tab === 'aprobado' && items.length > 0 && (
            <Total items={items} label={items.length === 1 ? 'Si lo compráis' : `Si compráis los ${items.length}`} />
          )}
          {tab === 'comprado' && items.length > 0 && <Total items={items} label="Lleváis gastado" />}
          <div className="cards">
            {items.map((item) => (
              <a key={item.id} className="card" href={`#/mueble/${item.id}`}>
                {item.photo ? <img src={photoUrl(item.photo, true)} alt="" loading="lazy" /> : <NoPhoto />}
                <span className="card-info">
                  <b>{nameOf(item)}</b>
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

function Total({ items, label }: { items: Item[]; label: string }) {
  const unpriced = items.filter((item) => item.price === null).length;
  return (
    <div className="total">
      <span>
        {label}
        {unpriced > 0 && <small>{unpriced === 1 ? 'Falta 1 precio' : `Faltan ${unpriced} precios`}</small>}
      </span>
      <b>{formatPrice(items.reduce((sum, item) => sum + (item.price ?? 0), 0))}</b>
    </div>
  );
}

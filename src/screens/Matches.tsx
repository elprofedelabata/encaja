import { photoUrl } from '../api';
import { formatPrice, isMatch, roomName } from '../format';
import type { Data, Item } from '../types';

export function Matches({ data }: { data: Data }) {
  const candidates = data.items.filter((item) => item.status === 'candidato');
  const matches = candidates.filter((item) => isMatch(data, item));
  const pending = candidates.filter((item) => item.votes[data.me] === undefined);
  const total = matches.reduce((sum, item) => sum + (item.price ?? 0), 0);
  const unpriced = matches.filter((item) => item.price === null).length;
  const fans = (item: Item) => data.users.filter(({ id }) => item.votes[id]).map(({ name }) => name);

  return (
    <>
      <h1 className="title">Os gustan a los dos</h1>
      {matches.length ? (
        <>
          <div className="total">
            <span>
              {matches.length === 1 ? 'Si lo compráis' : `Si compráis los ${matches.length}`}
              {unpriced > 0 && <small>{unpriced === 1 ? 'Falta 1 precio' : `Faltan ${unpriced} precios`}</small>}
            </span>
            <b>{formatPrice(total)}</b>
          </div>
          <List items={matches} detail={(item) => roomName(data, item)} />
        </>
      ) : <p className="empty">Cuando los dos votéis «Me gusta» en un mueble, aparecerá aquí.</p>}
      {pending.length > 0 && (
        <>
          <h2>Te falta votar</h2>
          <List items={pending} detail={(item) => (fans(item).length ? `A ${fans(item).join(' y ')} le gusta` : roomName(data, item))} />
        </>
      )}
    </>
  );
}

function List({ items, detail }: { items: Item[]; detail: (item: Item) => string }) {
  return (
    <div className="list">
      {items.map((item) => (
        <a key={item.id} className="row" href={`#/mueble/${item.id}`}>
          <img src={photoUrl(item.photo, true)} alt="" loading="lazy" />
          <span><b>{item.name}</b><small>{detail(item)}</small></span>
          <b className="row-price">{formatPrice(item.price)}</b>
        </a>
      ))}
    </div>
  );
}

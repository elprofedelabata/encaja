import { useState, type ReactNode } from 'react';
import type { Act } from '../App';
import { photoUrl } from '../api';
import { categoryOf, formatPrice, roomName, sizeLine } from '../format';
import type { Data, Item } from '../types';
import { ErrorNote, Icon, VoteStar, type IconName } from '../ui';

function outcomeOf(data: Data, item: Item): string {
  const pending = data.users.filter(({ id }) => item.votes[id] === undefined);
  switch (categoryOf(data, item)) {
    case 'comprado': return 'Ya lo habéis comprado';
    case 'aprobado': return 'Aprobado: os gusta a los dos';
    case 'descartado': return 'Descartado: no os convence a ninguno';
    default:
      if (!pending.length) return 'No coincidís: sigue en Candidatos';
      if (pending.length > 1) return 'Faltan los dos votos';
      return pending[0].id === data.me ? 'Falta tu voto' : `Falta el voto de ${pending[0].name}`;
  }
}

export function ItemPage({ data, item, act }: { data: Data; item?: Item; act: Act }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [allNotes, setAllNotes] = useState(false);
  if (!item) {
    return <main className="center"><p>Este mueble ya no existe.</p><a className="button" href="#/">Ver los muebles</a></main>;
  }

  const run = async (route: string, fields: Record<string, string>) => {
    setBusy(true);
    setError('');
    try { await act(route, { id: item.id, ...fields }); } catch (reason) { setError((reason as Error).message); }
    setBusy(false);
  };
  const mine = item.votes[data.me];
  const vote = (value: boolean) => { if (mine !== value) run('vote', { value: value ? '1' : '0' }); };
  const store = item.store || (item.url ? 'Ver en la web' : '–');

  return (
    <main className="item">
      <div className="item-photo">
        <a href={photoUrl(item.photo)} target="_blank" rel="noreferrer" aria-label="Ver la foto entera">
          <img src={photoUrl(item.photo)} alt={item.name} />
        </a>
        <a className="round" href="#/" aria-label="Volver"
          onClick={(event) => { if (history.length > 1) { event.preventDefault(); history.back(); } }}><Icon name="back" /></a>
        <a className="pill" href={`#/editar/${item.id}`}>Editar</a>
      </div>
      <div className="item-body">
        <div className="item-title"><h1>{item.name}</h1><span>{item.price === null ? '– €' : formatPrice(item.price)}</span></div>
        <dl>
          <Row icon="room" label="Habitación">{roomName(data, item)}</Row>
          <Row icon="shop" label="Tienda">
            {item.url ? <a href={item.url} target="_blank" rel="noreferrer">{store}</a> : store}
          </Row>
          <Row icon="ruler" label="Medidas">{sizeLine(item)}</Row>
        </dl>
        {item.notes && (
          <button className={allNotes ? 'notes' : 'notes notes-short'} aria-expanded={allNotes}
            onClick={() => setAllNotes(!allNotes)}>{item.notes}</button>
        )}
        <section className="votes" aria-label="Votos">
          <div className="vote-stars">
            {data.users.map(({ id, name }) => <VoteStar key={id} name={name} vote={item.votes[id]} />)}
          </div>
          <div className="two">
            <button className="vote vote-yes" aria-pressed={mine === true} disabled={busy} onClick={() => vote(true)}>Me gusta</button>
            <button className="vote vote-no" aria-pressed={mine === false} disabled={busy} onClick={() => vote(false)}>No me convence</button>
          </div>
          <p role="status">{outcomeOf(data, item)}</p>
        </section>
        <ErrorNote message={error} />
        {item.status === 'comprado' && (
          <button className="link" disabled={busy} onClick={() => run('status', { status: 'candidato' })}>Deshacer la compra</button>
        )}
      </div>
    </main>
  );
}

function Row({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return <div><dt><Icon name={icon} />{label}</dt><dd>{children}</dd></div>;
}

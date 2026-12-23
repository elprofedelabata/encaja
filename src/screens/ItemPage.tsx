import { useState, type ReactNode } from 'react';
import type { Mark, Vote } from '../App';
import { photoUrl } from '../api';
import { CATEGORIES } from '../categories';
import { categoryOf, formatPrice, nameOf, roomName, sizeLine } from '../format';
import type { Data, Item } from '../types';
import { ErrorNote, Icon, NoPhoto, VoteStar, type IconName } from '../ui';

export function ItemPage({ data, item, onVote, onMark }: { data: Data; item?: Item; onVote: Vote; onMark: Mark }) {
  const [error, setError] = useState('');
  const [allNotes, setAllNotes] = useState(false);
  if (!item) {
    return <main className="center"><p>Este mueble ya no existe.</p><a className="button" href="#/">Ver los muebles</a></main>;
  }

  const attempt = async (change: Promise<unknown>) => {
    setError('');
    try { await change; } catch (reason) { setError((reason as Error).message); }
  };
  const mine = item.votes[data.me];
  // Pulsar el voto actual lo retira.
  const vote = (value: boolean) => attempt(onVote(item.id, mine === value ? null : value));
  const category = categoryOf(data, item);
  const state = CATEGORIES.find(({ id }) => id === category)!.one;

  return (
    <main className="item">
      <div className="item-photo">
        {item.photo ? (
          <a href={photoUrl(item.photo)} target="_blank" rel="noreferrer" aria-label="Ver la foto entera">
            <img src={photoUrl(item.photo)} alt={nameOf(item)} />
          </a>
        ) : <NoPhoto />}
        <a className="round" href="#/" aria-label="Volver"
          onClick={(event) => { if (history.length > 1) { event.preventDefault(); history.back(); } }}><Icon name="back" /></a>
        <a className="pill" href={`#/editar/${item.id}`}><Icon name="pencil" />Editar</a>
        <div className="vote-buttons" role="group" aria-label="Tu voto">
          <button className="vote-yes" aria-label="Me gusta" aria-pressed={mine === true}
            onClick={() => vote(true)}><Icon name="thumbUp" /></button>
          <button className="vote-no" aria-label="No me convence" aria-pressed={mine === false}
            onClick={() => vote(false)}><Icon name="thumbDown" /></button>
        </div>
      </div>
      <div className="item-body">
        <div className="item-title"><h1>{nameOf(item)}</h1><span>{item.price === null ? '– €' : formatPrice(item.price)}</span></div>
        <dl>
          <Row icon="room" label="Habitación">{roomName(data, item)}</Row>
          <Row icon="shop" label="Tienda">
            {item.store || '–'}
            {item.url && (
              <a className="web" href={item.url} target="_blank" rel="noreferrer" aria-label="Abrir la web del mueble"><Icon name="link" /></a>
            )}
          </Row>
          <Row icon="ruler" label="Medidas">{sizeLine(item)}</Row>
        </dl>
        {item.notes && (
          <button className={allNotes ? 'notes' : 'notes notes-short'} aria-expanded={allNotes}
            onClick={() => setAllNotes(!allNotes)}>{item.notes}</button>
        )}
        <section className="votes">
          <h2>Valoración</h2>
          <div className="vote-stars">
            {data.users.map(({ id, name }) => <VoteStar key={id} name={name} vote={item.votes[id]} />)}
          </div>
          <div className="state">
            <p role="status">{state}</p>
            {category === 'aprobado' && (
              <button className="buy" onClick={() => attempt(onMark(item.id, 'comprado'))}><Icon name="bag" />Ya comprado</button>
            )}
            {category === 'comprado' && (
              <button className="buy undo" onClick={() => attempt(onMark(item.id, 'candidato'))}>Deshacer</button>
            )}
          </div>
        </section>
        <ErrorNote message={error} />
      </div>
    </main>
  );
}

export function Row({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return <div><dt><Icon name={icon} />{label}</dt><dd>{children}</dd></div>;
}

import { useState } from 'react';
import type { Act } from '../App';
import { photoUrl } from '../api';
import { categoryOf, formatPrice, formatSize, roomName } from '../format';
import type { Data, Item, Status } from '../types';
import { ErrorNote, Icon } from '../ui';

const voteText = (vote?: boolean) => (vote === undefined ? 'Aún no ha votado' : vote ? 'Le gusta' : 'No le convence');

export function ItemPage({ data, item, act }: { data: Data; item?: Item; act: Act }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!item) {
    return <main className="center"><p>Este mueble ya no existe.</p><a className="button" href="#/">Ver los muebles</a></main>;
  }

  const run = async (route: string, fields: Record<string, string>) => {
    setBusy(true);
    setError('');
    try { await act(route, { id: item.id, ...fields }); } catch (reason) { setError((reason as Error).message); }
    setBusy(false);
  };
  const setStatus = (status: Status) => run('status', { status });
  const mine = item.votes[data.me];
  const vote = (value: boolean) => { if (mine !== value) run('vote', { value: value ? '1' : '0' }); };
  const category = categoryOf(data, item);
  const voted = data.users.every(({ id }) => item.votes[id] !== undefined);
  const outcome = {
    aprobado: 'Aprobado: os gusta a los dos.',
    descartado: 'Descartado: no os convence a ninguno. Si uno cambia su voto, vuelve a Candidatos.',
    candidato: voted ? 'No coincidís. Sigue en Candidatos hasta que uno cambie su voto.' : '',
    comprado: '',
  }[category];
  const size = formatSize(item);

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
        <div className="item-title"><h1>{item.name}</h1><span>{formatPrice(item.price)}</span></div>
        <dl>
          <dt>Habitación</dt><dd>{roomName(data, item)}</dd>
          {size && <><dt>Medidas</dt><dd>{size}</dd></>}
          {item.store && <><dt>Tienda</dt><dd>{item.store}</dd></>}
          {item.url && <><dt>Enlace</dt><dd><a href={item.url} target="_blank" rel="noreferrer">Ver en la web</a></dd></>}
          {item.notes && <><dt>Notas</dt><dd className="notes">{item.notes}</dd></>}
        </dl>
        <section className="votes" aria-label="Votos">
          {data.users.filter(({ id }) => id !== data.me).map(({ id, name }) => (
            <p key={id}><b>{name}</b><span className={item.votes[id] ? 'yes' : ''}>{voteText(item.votes[id])}</span></p>
          ))}
          <b>¿Y a ti?</b>
          <div className="two">
            <button className="vote vote-yes" aria-pressed={mine === true} disabled={busy} onClick={() => vote(true)}>Me gusta</button>
            <button className="vote" aria-pressed={mine === false} disabled={busy} onClick={() => vote(false)}>No me convence</button>
          </div>
          {outcome && <p className="outcome" role="status">{outcome}</p>}
        </section>
        <ErrorNote message={error} />
        {category !== 'descartado' && (
          <div className="item-actions">
            {category === 'comprado' ? (
              <button className="button outline" disabled={busy} onClick={() => setStatus('candidato')}>Comprado · Deshacer</button>
            ) : (
              <button className="button dark" disabled={busy} onClick={() => setStatus('comprado')}>Ya lo compramos</button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { holdUpdates } from './updates';

const RIGHT = 'M256 150H336a40 40 0 0 1 40 40V226H384a32 32 0 0 1 32 32V340a28 28 0 0 1-28 28H382V398H350V368H262V309L312 328V212L262 231V150Z';
const LEFT = 'M250 150H176a40 40 0 0 0-40 40V226H128a32 32 0 0 0-32 32V340a28 28 0 0 0 28 28H130V398H162V368H250V297L300 316V224L250 243Z';

export function Logo({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? 'logo logo-large' : 'logo'}>
      <svg viewBox="86 140 340 268" aria-hidden="true">
        <path d={RIGHT} className="logo-right" /><path d={LEFT} className="logo-left" />
      </svg>
      <span>Encaja</span>
    </span>
  );
}

export type IconName = keyof typeof icons;

const icons = {
  camera: <><path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="3.5" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M4 17l5-5 4 4 3-3 4 4" /><circle cx="15.5" cy="8.5" r="1" /></>,
  imageOff: <path d="M3 3l18 18M8.5 4H19a2 2 0 0 1 2 2v10.5M3.3 5A2 2 0 0 0 3 6v12a2 2 0 0 0 2 2h13.5M4 17l4.5-4.5M14.5 11.5L16 10l4.5 4.5" />,
  settings: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="3" /><circle cx="8" cy="17" r="3" /></>,
  armchair: <><path d="M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4" /><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2" /></>,
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  bag: <path d="M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1M9.3 14l2 2 3.4-4" />,
  cross: <><circle cx="12" cy="12" r="8.5" /><path d="M9 9l6 6M15 9l-6 6" /></>,
  euro: <><circle cx="12" cy="12" r="9.5" /><path d="M15.6 8.6a4.6 4.6 0 1 0 0 6.8M7.2 10.8h5.6M7.2 13.4h5.6" /></>,
  shop: <path d="M4 11v9.5h16V11M2.5 9l2-5.5h15l2 5.5a3.2 3.2 0 0 1-6.3 0 3.2 3.2 0 0 1-6.4 0 3.2 3.2 0 0 1-6.3 0zM9.5 20.5V15h5v5.5" />,
  ruler: <path d="M15.8 2.2l6 6L8.2 21.8l-6-6zM12.6 5.4l2.4 2.4M9.4 8.6l2.4 2.4M6.2 11.8l2.4 2.4" />,
  room: <path d="M4 21V4.5L13 2.5v19zM13 5h5.5v16M2 21h20M9.8 11.8v1.4" />,
  thumbUp: <path d="M7 10.5V21H3.5V10.5zM7 10.5l4-7.5c1.7 0 2.7 1.2 2.4 2.8l-.6 3.7H19a2 2 0 0 1 2 2.4l-1.5 7.4a2.1 2.1 0 0 1-2.1 1.7H7" />,
  thumbDown: <path d="M7 10.5V21H3.5V10.5zM7 10.5l4-7.5c1.7 0 2.7 1.2 2.4 2.8l-.6 3.7H19a2 2 0 0 1 2 2.4l-1.5 7.4a2.1 2.1 0 0 1-2.1 1.7H7" transform="matrix(1 0 0 -1 0 24)" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  link: <path d="M10 14a4.2 4.2 0 0 0 6 0l3.5-3.5a4.2 4.2 0 0 0-6-6L12 6M14 10a4.2 4.2 0 0 0-6 0l-3.5 3.5a4.2 4.2 0 0 0 6 6L12 18" />,
  pencil: <path d="M4 20l1-4.5L16.2 4.3a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19zM14 6.5l3.5 3.5" />,
  check: <path d="M4.5 12.5l5 5L19.5 7" />,
  trash: <path d="M4 6.5h16M9 6.5V4h6v2.5M6 6.5L7 20.5h10l1-14M10 10.5v6M14 10.5v6" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.2" /><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7M12 14.6v2" /></>,
  key: <><circle cx="8" cy="15.5" r="4.5" /><path d="M11.3 12.2L20 3.5M16.5 7l3 3" /></>,
  at: <><circle cx="12" cy="12" r="3.8" /><path d="M15.8 8.2v5.3a2.4 2.4 0 0 0 4.7 0V12a8.5 8.5 0 1 0-3.4 6.8" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></>,
  eyeOff: <path d="M4 4l16 16M9.8 5.8A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.9 3.5M6.2 7.4A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.500a9 9 0 0 0 4.5-1.200M10 10.200a2.8 2.8 0 0 0 3.8 3.9" />,
  enter: <path d="M13.5 4H18a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4.500M3.5 12h11.500M11 7.800L15.2 12 11 16.2" />,
  plus: <path d="M12 5v14M5 12h14" />,
  back: <path d="M15 5l-7 7 7 7" />,
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
  );
}

/** Estrella con la inicial de cada persona: vacía sin voto, verde si le gusta y roja si no. */
export function VoteStar({ name, vote }: { name: string; vote?: boolean }) {
  const [state, label] = vote === undefined ? ['', 'aún no ha votado'] : vote ? ['star-yes', 'le gusta'] : ['star-no', 'no le convence'];
  return (
    <svg className={`star ${state}`} viewBox="0 0 32 32" role="img" aria-label={`${name}: ${label}`}>
      <path d="M16.0 2.6L20.8 10.0L29.3 12.3L23.8 19.1L24.2 27.9L16.0 24.8L7.8 27.9L8.2 19.1L2.7 12.3L11.2 10.0z" />
      <text x="16" y="20.8" textAnchor="middle">{[...name][0].toUpperCase()}</text>
    </svg>
  );
}

export function Field({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return <label className="field"><span>{label}</span><input type="text" {...input} /></label>;
}

/** Botón que abre la cámara o la galería del móvil. */
export function PhotoPicker({ camera = false, className, onPick, children }: {
  camera?: boolean; className: string; onPick: (file: File) => void; children: ReactNode;
}) {
  const id = useId();
  return (
    <span className="picker">
      <input id={id} type="file" accept="image/*" onClick={holdUpdates} {...(camera ? { capture: 'environment' as const } : {})}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onPick(file);
        }} />
      <label htmlFor={id} className={className}>{children}</label>
    </span>
  );
}

/** Botón "Añadir objeto" con sus opciones. Los inputs siguen montados al cerrar para no perder la foto elegida. */
export function AddItem({ onPick, onBlank }: { onPick: (file: File) => void; onBlank: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); button.current?.focus(); }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div className="add-photo" ref={root}>
      <button ref={button} type="button" className="button" aria-expanded={open} aria-controls={menuId}
        onClick={() => setOpen(!open)}><Icon name="plus" />Añadir objeto</button>
      <div id={menuId} className="menu" role="group" aria-label="Añadir objeto" hidden={!open} onClick={() => setOpen(false)}>
        <PhotoPicker camera className="menu-option" onPick={onPick}><Icon name="camera" />Hacer foto</PhotoPicker>
        <PhotoPicker className="menu-option" onPick={onPick}><Icon name="image" />Subir de la galería</PhotoPicker>
        <button type="button" className="menu-option" onClick={onBlank}><Icon name="imageOff" />Sin imagen</button>
      </div>
    </div>
  );
}

/** Hueco para los muebles sin foto. */
export const NoPhoto = () => <span className="no-photo"><Icon name="armchair" /></span>;

export const ErrorNote = ({ message }: { message: string }) =>
  message ? <p className="error" role="alert">{message}</p> : null;

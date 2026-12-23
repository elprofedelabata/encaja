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
  settings: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="3" /><circle cx="8" cy="17" r="3" /></>,
  armchair: <><path d="M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4" /><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2" /></>,
  heart: <path d="M12 20s-8-4.9-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.1 12 20 12 20z" />,
  bag: <path d="M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1M9.3 14l2 2 3.4-4" />,
  cross: <><circle cx="12" cy="12" r="8.5" /><path d="M9 9l6 6M15 9l-6 6" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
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

/** Botón "Añadir foto" con sus dos opciones. Los inputs siguen montados al cerrar para no perder la foto elegida. */
export function AddPhoto({ onPick }: { onPick: (file: File) => void }) {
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
        onClick={() => setOpen(!open)}><Icon name="camera" />Añadir foto</button>
      <div id={menuId} className="menu" role="group" aria-label="Añadir foto" hidden={!open} onClick={() => setOpen(false)}>
        <PhotoPicker camera className="menu-option" onPick={onPick}><Icon name="camera" />Hacer foto</PhotoPicker>
        <PhotoPicker className="menu-option" onPick={onPick}><Icon name="image" />Subir de la galería</PhotoPicker>
      </div>
    </div>
  );
}

export const ErrorNote = ({ message }: { message: string }) =>
  message ? <p className="error" role="alert">{message}</p> : null;

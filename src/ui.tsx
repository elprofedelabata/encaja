import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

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

const icons = {
  camera: <><path d="M3 8h4l2-3h6l2 3h4v11H3z" /><circle cx="12" cy="13" r="3.5" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M4 17l5-5 4 4 3-3 4 4" /><circle cx="15.5" cy="8.5" r="1" /></>,
  settings: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="3" /><circle cx="8" cy="17" r="3" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
};

export function Icon({ name }: { name: keyof typeof icons }) {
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
      <input id={id} type="file" accept="image/*" {...(camera ? { capture: 'environment' as const } : {})}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onPick(file);
        }} />
      <label htmlFor={id} className={className}>{children}</label>
    </span>
  );
}

export const ErrorNote = ({ message }: { message: string }) =>
  message ? <p className="error" role="alert">{message}</p> : null;

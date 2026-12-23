import type { CSSProperties } from 'react';
import type { Category } from './types';
import type { IconName } from './ui';

/** En el orden de las pestañas. */
export const CATEGORIES: { id: Category; name: string; one: string; icon: IconName; color: string; edge: string; empty: string }[] = [
  { id: 'candidato', name: 'Candidatos', one: 'Candidato', icon: 'armchair', color: '#fffaea', edge: '#e9d59a', empty: 'Añade la foto del primer mueble que os guste.' },
  { id: 'aprobado', name: 'Aprobados', one: 'Aprobado', icon: 'star', color: '#fef3ef', edge: '#efc4b6', empty: 'Cuando los dos votéis «Me gusta» en un mueble, aparecerá aquí.' },
  { id: 'comprado', name: 'Comprados', one: 'Comprado', icon: 'bag', color: '#f0f8f4', edge: '#b4d6c5', empty: 'Aquí aparecerán los muebles que compréis.' },
  { id: 'descartado', name: 'Descartados', one: 'Descartado', icon: 'cross', color: '#f2f5f9', edge: '#c2ccd9', empty: 'Aquí irán los muebles que no os convenzan a ninguno.' },
];

export const tint = (color: string, edge: string) => ({ '--tab': color, '--tab-edge': edge }) as CSSProperties;

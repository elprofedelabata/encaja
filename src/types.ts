/** Lo único que se marca a mano es la compra. El resto lo deciden los votos (ver categoryOf). */
export type Status = 'candidato' | 'comprado';
export type Category = Status | 'aprobado' | 'descartado';

export interface Person { id: number; name: string }
export interface Room { id: number; name: string }

export interface Item {
  id: number;
  /** Puede estar vacío si hay enlace (ver nameOf). */
  name: string;
  /** En céntimos. */
  price: number | null;
  store: string;
  url: string;
  width: number | null;
  depth: number | null;
  height: number | null;
  notes: string;
  roomId: number | null;
  status: Status;
  /** Vacío si no tiene foto. */
  photo: string;
  createdBy: number;
  /** Voto por id de persona: true = me gusta, false = no me convence. */
  votes: Record<string, boolean>;
}

export interface Data {
  me: number;
  users: Person[];
  rooms: Room[];
  items: Item[];
}

export interface Photo { full: Blob; thumb: Blob; preview: string }

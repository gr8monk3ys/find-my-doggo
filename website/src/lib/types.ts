export type Kind = 'lost' | 'found';
export type Size = 'small' | 'medium' | 'large';
export type Approach = 'friendly' | 'shy';

export interface Point {
  lat: number;
  lng: number;
}

/** A post as anyone may see it. The email and the held-back detail are not here. */
export interface PublicPost {
  id: string;
  kind: Kind;
  /** Null when nobody knows it, which is normal for a found dog. */
  name: string | null;
  looks: string;
  size: Size | null;
  wearing: string | null;
  details: string | null;
  approach: Approach | null;
  place: string;
  at: Point | null;
  seenAt: Date;
  /** Minutes the poster's clock was ahead of UTC, so times read as they were there. */
  utcOffset: number;
  photoUrl: string | null;
  sample: boolean;
  createdAt: Date;
  home: boolean;
}

/** Everything about a post. Server only, for its owner and for our own mail. */
export interface OwnedPost extends PublicPost {
  email: string;
  secret: string | null;
  confirmed: boolean;
  hidden: boolean;
  expiresAt: Date;
  homeAt: Date | null;
}

export interface NearbyPost extends PublicPost {
  /** Null when no place was searched for. */
  miles: number | null;
}

export interface Sighting {
  id: string;
  place: string;
  at: Point | null;
  seenAt: Date;
  note: string | null;
}

export interface Message {
  id: string;
  fromOwner: boolean;
  body: string;
  createdAt: Date;
}

export interface Thread {
  id: string;
  postId: string;
  visitorName: string;
  visitorEmail: string | null;
  closed: boolean;
}

export interface ThreadSummary extends Thread {
  lastBody: string;
  lastAt: Date;
  unread: boolean;
}

/** Problems with a form, by field name. */
export type FieldErrors = Record<string, string>;

export type Failed = { ok: false; message: string; errors?: FieldErrors };

/** What a form shows after it is sent: nothing yet, a problem, or `done`. */
export type FormState = Failed | { ok: true; done: string } | null;

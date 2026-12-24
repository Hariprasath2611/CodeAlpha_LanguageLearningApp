export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';

export type Result<T, E = Error> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: E };

export type Nullable<T> = T | null;

export type IsoDateString = string;

export interface Identifiable {
  readonly id: string;
}

export interface Timestamped {
  readonly createdAt: IsoDateString;
  readonly updatedAt: IsoDateString;
}

export interface AppStateSlice<T> {
  readonly status: AsyncStatus;
  readonly data: T;
  readonly error: string | null;
}

export const ok = <T>(data: T): Result<T, never> => ({ ok: true, data });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

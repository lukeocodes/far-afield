import type { Proof } from '@far-afield/game/proof'
import type { Photo, Save } from '@far-afield/game/save'
import type * as spec from './generated/types.gen.ts'

/**
 * What the page and the server say to each other, generated from `openapi/openapi.yaml`. The spec
 * leaves what's inside a game to the game's own code, so that's put in here.
 */
export type {
  BackedUp,
  Board,
  CloudGame,
  Credentials,
  DataRelease,
  Line,
  Person,
  Problem,
  SignedIn,
} from './generated/types.gen.ts'

type Inside = { save: Save; photos: Photo[] }
export type Backup = Omit<spec.Backup, keyof Inside | 'proofs'> & Inside & { proofs: Proof[] }
export type Restored = Omit<spec.Restored, keyof Inside> & Inside

/** What the page can ask for, and what it gets. Each name is the end of its address. */
export type Asked = {
  session: { body: spec.Credentials; answer: spec.SignedIn }
  backup: { body: Backup; answer: spec.BackedUp }
  restore: { body: spec.RestoreRequest; answer: Restored }
  delete: { body: spec.DeleteRequest; answer: object }
  board: { body: spec.BoardRequest; answer: spec.Board }
}

import {
  zBackup,
  zBoardRequest,
  zDeleteRequest,
  zDirectCredentials,
  zLifeCredentials,
  zRestoreRequest,
} from '@far-afield/api-spec/generated/zod.gen'
import { Refusal } from '@far-afield/game/refusal'
import * as z from 'zod'

/**
 * What the server takes: what the spec says, but forgiving wherever one bad part shouldn't cost
 * someone the rest. Whatever's `any` here is looked at later, and left out if it's no good.
 */
const any = z.unknown().optional()
/** One bad photo or proof never loses a whole backup */
const some = z.array(z.unknown()).max(500)

export const ASKED = {
  session: z.discriminatedUnion('provider', [
    zDirectCredentials.extend({ platform: any, key: any }),
    zLifeCredentials.extend({ platform: any }),
  ]),
  backup: zBackup.extend({ name: any, base: any, build: any, photos: some, proofs: some }),
  restore: zRestoreRequest,
  delete: zDeleteRequest,
  board: zBoardRequest.extend({ name: any }),
}

/**
 * Refuse it unless it fits. This gives back just what was sent, and not what Zod makes of it,
 * because Zod drops anything that the spec doesn't mention, which is nearly all of a save.
 */
export function fitting<T extends z.ZodType>(schema: T, sent: unknown): z.input<T> {
  if (!schema.safeParse(sent).success) throw new Refusal(400, 'bad_request')
  return sent as z.input<T>
}

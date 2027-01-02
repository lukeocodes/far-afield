import { contract } from '@far-afield/api-spec/generated/orpc.gen'
import {
  zBackup,
  zBoardRequest,
  zDirectCredentials,
  zGetLatestDataQuery,
  zLifeCredentials,
} from '@far-afield/api-spec/generated/zod.gen'
import { type AnyContractProcedure, oc } from '@orpc/contract'
import * as z from 'zod'

/**
 * What the server answers, and what it takes. It's all from the spec, but it's more forgiving
 * wherever one bad part shouldn't cost someone the rest. Whatever's `any` here is looked at later,
 * and left out if it's no good.
 */
const any = z.unknown().optional()
/** One bad photo or proof never loses a whole backup */
const some = z.array(z.unknown()).max(500)

/** The same as it is in the spec, apart from what it takes */
const taking = <Of extends AnyContractProcedure, Takes extends z.ZodType>(of: Of, input: Takes) =>
  oc
    .route(of['~orpc'].route)
    .input(input)
    .output(of['~orpc'].outputSchema as NonNullable<Of['~orpc']['outputSchema']>)

const body = <Body extends z.ZodType>(of: Body) => z.object({ body: of })

/** Files of world data are sent just as they are, so `app.ts` does that without any of this */
const { getDataFile: _, ...rest } = contract

export const asked = {
  ...rest,
  signIn: taking(
    contract.signIn,
    body(
      z.discriminatedUnion('provider', [
        zDirectCredentials.extend({ platform: any, key: any }),
        zLifeCredentials.extend({ platform: any }),
      ]),
    ),
  ),
  backUp: taking(
    contract.backUp,
    body(zBackup.extend({ name: any, base: any, build: any, photos: some, proofs: some })),
  ),
  getBoard: taking(contract.getBoard, body(zBoardRequest.extend({ name: any }))),
  // Everything in an address is text
  getLatestData: taking(
    contract.getLatestData,
    z.object({ query: zGetLatestDataQuery.extend({ format: z.coerce.number().catch(0) }) }),
  ),
}

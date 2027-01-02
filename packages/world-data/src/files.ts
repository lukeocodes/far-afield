/** The files that one release of the base data is made of, by name. */
export type Files = Record<string, string>

export const PLACE = 'place-'
export const placeFileName = (id: string) => `${PLACE}${id}`
/** The finished drawing of one animal, and of whoever keeps it company */
export const DRAWING = 'drawing-'
export const drawingFileName = (animal: string) => `${DRAWING}${animal}`
/** A little of every open country, for anyone who hasn't been there */
export const GLIMPSES = 'glimpses'

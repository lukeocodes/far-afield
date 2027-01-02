/** The files that one release of the base data is made of, by name. */
export type Files = Record<string, string>

export const PLACE = 'place-'
export const placeFileName = (id: string) => `${PLACE}${id}`
/** The finished drawings of a place's animals */
export const DRAWINGS = 'drawings-'
export const drawingsFileName = (id: string) => `${DRAWINGS}${id}`

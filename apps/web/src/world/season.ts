export type Season = 'dry' | 'rains' | 'spring' | 'summer' | 'autumn' | 'winter' | 'snow'

/** The season from the day of the year and how far north the place is. */
export function seasonOf(day: number, latitude: number): Season {
  if (Math.abs(latitude) < 15) return (day > 74 && day < 152) || day > 287 ? 'rains' : 'dry'
  const turned = (day + (latitude < 0 ? 182 : 0)) % 365
  if (turned >= 335 || turned < 60) return Math.abs(latitude) > 56.5 ? 'snow' : 'winter'
  return turned < 152 ? 'spring' : turned < 244 ? 'summer' : 'autumn'
}

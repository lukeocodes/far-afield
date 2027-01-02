/** Somewhere they've been in the guidebook */
export type Spot = {
  country: string
  /** What they'd typed to look up, if it's a page of what that found */
  looking: string
  /** The spread, and which side of it on a phone */
  id: string
  side: number
}

/** More than anyone goes back through, so that an evening's reading doesn't pile up */
const MOST = 200

/** The pages they've been to since they opened the book, so that they can go back through them. */
export class Trail<At extends Spot> {
  private been: At[] = []
  /** The page that's open */
  here: At | undefined

  clear() {
    this.been = []
    this.here = undefined
  }

  get isEmpty(): boolean {
    return !this.been.length
  }

  /** They've gone to another page. */
  goTo(next: At) {
    const { here } = this
    this.here = next
    if (!here || isSame(here, next)) return
    // Each letter they type finds something else, and that's all one look
    if (here.looking && next.looking && here.looking !== next.looking) return
    // Rubbing it out again puts them back where they were
    const last = this.been.at(-1)
    if (here.looking && !next.looking && last && isSame(last, next)) this.been.pop()
    else this.been.push(here)
    if (this.been.length > MOST) this.been.shift()
  }

  /** Go back one, and say where that is. */
  back(): At | undefined {
    const last = this.been.pop()
    if (last) this.here = last
    return last
  }
}

const isSame = (one: Spot, other: Spot) =>
  one.country === other.country &&
  one.looking === other.looking &&
  one.id === other.id &&
  one.side === other.side

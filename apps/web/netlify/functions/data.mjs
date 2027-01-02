import handler from '../handler.mjs'

/** The files of world data. A zone can need over a hundred at once, and Netlify keeps each one */
export default handler

export const config = {
  path: '/api/base/*',
  rateLimit: { windowLimit: 2000, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}

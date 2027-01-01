import { MADE_WITH_AI, PROMISE, SOURCES, type Source } from './sources.ts'
import { UNICODE_NOTICE } from './unicode.ts'

const plain = (words: string) => words.replaceAll('’', "'")

const section = ({ name, url, licence, licenceUrl, use, more }: Source) =>
  [
    `### [${name}](${url})`,
    `Licence: ${licenceUrl ? `[${licence}](${licenceUrl})` : licence}`,
    use,
    ...more,
  ].join('\n\n')

/** CREDITS.md, made from the same list as the game's Credits page */
export const creditsFile = () =>
  `${plain(`<!-- Made by \`pnpm credits\` from apps/web/src/credits. Change it there. -->

# Credits

${PROMISE}

You don’t have to credit us, but we’d love it if you did. Please link to https://github.com/lukeocodes/far-afield.

## Whose work we use

${SOURCES.map(section).join('\n\n')}

Codes for countries and their parts are from ISO 3166. We read United Nations maps and resolutions to decide how to draw borders, and travel companies’ own pages to see which routes run. We only read those.

## Where the animals came from

Luke put the animal list together with AI, from free data. The sources we can name are the AI’s general knowledge, GBIF, and Wikipedia’s lists of national animals. No other list was written down. What we keep is names, countries and habitats, with no article text.

These are from general knowledge, and nobody has checked each one against a source yet:

- Animals’ habitats, habits and lengths
- When plants flower and how common they are

If you find a mistake, [tell us](https://github.com/lukeocodes/far-afield/issues/new/choose), with a source if you can.

## Made with AI

${MADE_WITH_AI} The factory is the co-author on its commits, as [thefactoryoliff](https://github.com/thefactoryoliff).

## Unicode’s notice`)}

\`\`\`text
${UNICODE_NOTICE}
\`\`\`
`

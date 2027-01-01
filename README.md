<a href="https://life-far-afield.netlify.app"><img src="apps/web/public/link-preview.png" alt="Far Afield. Someone photographing a giraffe at dawn, with a fox behind them"></a>

Far Afield is a fun game and a data exercise. You walk around real places, find the animals that live there and photograph them. Everything you see is drawn from data.

**[▶ Play it in your browser](https://life-far-afield.netlify.app)**. It's free and you don't need an account. The UK and Kenya are open, and it's still being built.

<img src="apps/web/public/screenshots/wide-1920x1080-2-exploring.png" alt="Walking past two lions in the Masai Mara, with birds singing by the water">

## This is a leopard

```
lioness pattern=rosettes pattern-colour=#3a2a26
```

There's no picture of one in the game. That line says to take a lioness and give her a coat of rosettes, and the game draws it. Swap a few words and you get something else.

<table><tr>
<td align="center" width="33%"><img src="apps/graphics-maker/animals/leopard.svg" height="110" alt="A leopard"><br><code>lioness pattern=rosettes</code></td>
<td align="center" width="33%"><img src="apps/graphics-maker/animals/plains-zebra.svg" height="110" alt="A zebra"><br><code>pony pattern=stripes</code></td>
<td align="center" width="33%"><img src="apps/graphics-maker/animals/northern-giraffe.svg" height="110" alt="A giraffe"><br><code>giraffe</code></td>
</tr></table>

The rest of the world works the same way:

| What you see          | What it's made from                                                              | Why                                                                 |
| --------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| The Masai Mara        | One line of text. The same trees grow in the same spots every time               | [Record 7](docs/decisions/0007-grow-each-map-from-one-line.md)      |
| A photo in your album | Where, when and which animals, in about 35 bytes. It's drawn again when you look | [Record 9](docs/decisions/0009-save-photos-as-numbers.md)           |
| A lion's roar         | A row of numbers. There are no sound files                                       | [Record 27](docs/decisions/0027-make-every-sound-in-the-browser.md) |
| The weather           | The place, the day and the hour. Everyone there gets the same rain               | [Record 8](docs/decisions/0008-work-out-time-and-weather.md)        |

There are 42 of these records in [docs/decisions](docs/decisions), and they say what we chose and what we turned down.

## Run it

You need [Node 24](https://nodejs.org) and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev
```

Then open <http://localhost:5182>. You don't need a database or any accounts.

## Help out

Found an animal in the wrong place? Send a PR with a source. For anything bigger, [open an issue](https://github.com/lukeocodes/far-afield/issues/new/choose) first. We'd love help from people who know a country well. [CONTRIBUTING.md](CONTRIBUTING.md) has the rest.

You can also [draw your own animals](apps/graphics-maker) with the game's graphics maker, and use them for anything.

## Made with AI

I'm [Luke](https://lukeocodes.dev), and I build this with AI. Much of the code, the drawings and the world data is made by my software factory, which is the co-author on its commits as [thefactoryoliff](https://github.com/thefactoryoliff). I decide what gets built, and I approve and merge every change.

## Free, and it always will be

There's nothing to buy, no adverts and no tracking. Sponsoring it helps pay for hosting, and never changes the game.

That's our promise about our game. The code is open source, so other people can use it for anything, and that includes selling what they make.

## Credits and licence

The world comes from Natural Earth, Ecoregions2017, GBIF, Wikipedia and others. [CREDITS.md](CREDITS.md) lists them all.

The code is [MIT](LICENSE) and the graphics maker's pictures are [CC0](apps/graphics-maker/LICENSE). You don't have to credit us, but we'd love it if you did. Please link to https://github.com/lukeocodes/far-afield. The name and icon are ours.

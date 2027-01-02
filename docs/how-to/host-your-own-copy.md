# Host your own copy

The code is free to use and change, and so is the world data we made ourselves. You need a free [Netlify](https://www.netlify.com) account. A database is optional.

## Make it yours

1. [Fork the repository](https://github.com/lukeocodes/far-afield/fork).
2. **Replace the name and the pictures of it.** The drawn name, the icon and the link preview aren't free to publish. They're listed in [`public/LICENSE`](../../apps/web/public/LICENSE) and [`services/api/src/invite/LICENSE`](../../services/api/src/invite/LICENSE).
3. Keep the Credits page, because some of the data's licences ask for it. Change its source code link to your fork.

You don't have to credit us, but we'd love it if you did. Please link to https://github.com/lukeocodes/far-afield.

## Put it on Netlify

1. Make a project from your fork. Set the **package directory** to `apps/web`, and leave the base directory empty. [`netlify.toml`](../../apps/web/netlify.toml) has the rest.
2. Add these environment variables:

   | Name                 | Value                                                                        |
   | -------------------- | ---------------------------------------------------------------------------- |
   | `LIFE_ORIGIN`        | `https://lifespace.social`                                                   |
   | `LIFE_API`           | `https://lifespace.social`                                                   |
   | `LIFE_CLIENT_ID`     | Any word                                                                     |
   | `LIFE_CLIENT_SECRET` | Any word                                                                     |
   | `SESSION_SECRET`     | At least 32 random characters, such as what `openssl rand -hex 32` gives you |
   | `SAVES`              | `blobs`                                                                      |

   The ones that start with `LIFE` are for playing inside [Life](https://lifespace.social). Your copy won't be, but the server won't start without them.

3. Deploy it, and open `/api/health` on your site. It says `{"ok":true}` when saves are working.

`SAVES` puts them in Netlify's own storage, which needs no setting up. With that, people only see their own score.

## Add a leaderboard

The leaderboard for everyone needs Postgres. Ours is on [Neon](https://neon.com).

1. Make an empty database. The server makes its own tables.
2. Add its connection string to Netlify as a secret called `DATABASE_URL`.
3. Take `SAVES` away, and deploy again.

Games already in Netlify's storage stay there, so do this before people start playing.

Previews for PRs keep their saves apart from real games by themselves. If you turn them on, give your secrets no value for **Deploy Previews**, because a preview runs whatever code is in the PR.

## Somewhere other than Netlify

The server is one function that takes a web `Request` and gives back a `Response`, in [`app.ts`](../../services/api/src/app.ts). To keep saves somewhere else, write another `Store` like those in [`services/api/src`](../../services/api/src).

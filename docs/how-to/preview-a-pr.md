# Preview a PR

Only Luke can do this. It puts a PR's code on an address of its own, with its own saves, so that you can play it before it's merged.

1. **Read the code**, all of it if it's from someone else. A preview runs whatever is in there.
2. **Add the label `preview`.** It builds the commit that's there at that moment. Later pushes change nothing.
3. **Wait for a comment** with the address. It takes a few minutes.
4. **To build it again**, take the label off and add it again. Games in the preview are kept.

When the PR closes, the preview and its games are deleted. Nobody can sign in with Life there, and the leaderboard only shows your own score.

## Set it up

1. In GitHub's settings, under Actions and then Policies, allow `pull_request_target` for `pull-request.yml`, `preview.yml` and `clear-previews.yml` only.
2. Add a variable called `NETLIFY_SITE`, with the project's `netlify.app` address and no `https://`.
3. Add an environment called `preview` that only `main` can use, with a secret called `NETLIFY_AUTH_TOKEN`. It's a token from Netlify's user settings.
4. In Netlify, check that no secret has a value for deploy previews, and that `main` is the only branch besides `production` that deploys.

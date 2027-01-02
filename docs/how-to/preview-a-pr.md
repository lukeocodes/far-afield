# Preview a PR

Netlify puts each PR's code on an address of its own, with its own saves, so that you can play it before it's merged.

1. **Open the PR.** If it's from a fork, Luke reads the code and approves the preview in Netlify first, because a preview runs whatever is in there.
2. **Wait for Netlify's comment** with the address. It's `https://deploy-preview-<number>--life-far-afield.netlify.app`, and takes a few minutes.
3. **Push again** to build it again. Nothing is built if the game hasn't changed.

Your game stays on your device between builds, but each build starts with no copies in the cloud. Nobody can sign in with Life there, and the leaderboard only shows your own score. Netlify deletes old previews and their saves.

## Set it up

In Netlify's project configuration:

1. Under **Developer settings**, then **Branches and deploy contexts**, let Deploy Previews run for any pull request. Keep `main` as the only branch that deploys besides `production`.
2. Keep the **Untrusted deploys policy** at **Require approval**.
3. Under **Environment variables**, check that no secret has a value for **Deploy Previews**.

/**
 * Gives the release pull request a signed commit, because main only takes signed ones and
 * release-please can't sign. GitHub signs a commit that it makes itself, so this asks it to make
 * the same one again. Run it after release-please, with `GITHUB_TOKEN` and `GITHUB_REPOSITORY`.
 */
const RELEASE = 'release-please--branches--main'
/** The new commit is made here first. Without any changes, GitHub would close the pull request */
const MAKING = 'sign-release'

type Changed = { filename: string; status: string; previous_filename?: string }
type Made = { additions: { path: string; contents: string }[]; deletions: { path: string }[] }
type Commit = {
  sha: string
  files?: Changed[]
  parents: { sha: string }[]
  commit: { message: string; tree: { sha: string }; verification: { verified: boolean } }
}

/** What to ask GitHub to change, where `read` gives a file as base64 */
export async function changesIn(
  files: Changed[],
  read: (path: string) => Promise<string>,
): Promise<Made> {
  const gone = files.flatMap(({ filename, status, previous_filename }) =>
    status === 'removed' ? [filename] : status === 'renamed' ? [previous_filename ?? ''] : [],
  )
  const kept = files.filter(({ status }) => status !== 'removed')
  return {
    additions: await Promise.all(
      kept.map(async ({ filename }) => ({ path: filename, contents: await read(filename) })),
    ),
    deletions: gone.map((path) => ({ path })),
  }
}

if (import.meta.main) {
  const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repository } = process.env
  if (!token || !repository) throw new Error('Set GITHUB_TOKEN and GITHUB_REPOSITORY')
  const send = (path: string, method: string, body?: unknown) =>
    fetch(`https://api.github.com/${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  const call = async <T>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    const answer = await send(path, method, body)
    if (!answer.ok) throw new Error(`${method} ${path} gave ${answer.status}`)
    return (answer.status === 204 ? undefined : await answer.json()) as T
  }
  const repo = `repos/${repository}`
  const commitOf = (name: string) => call<Commit>(`${repo}/commits/${name}`)

  const there = await send(`${repo}/git/ref/heads/${RELEASE}`, 'GET')
  if (there.status === 404) {
    console.log('There’s no release to sign')
    process.exit()
  }
  const old = await commitOf(RELEASE)
  const [parent, ...others] = old.parents
  if (old.commit.verification.verified) {
    console.log('It’s signed already')
    process.exit()
  }
  if (!parent || others.length || !old.files?.length)
    throw new Error('That isn’t one release commit')

  const changes = await changesIn(old.files, async (path) => {
    const { content } = await call<{ content: string }>(
      `${repo}/contents/${encodeURI(path)}?ref=${old.sha}`,
    )
    return content.replaceAll('\n', '')
  })
  // One could be left from a run that failed
  await send(`${repo}/git/refs/heads/${MAKING}`, 'DELETE')
  await call(`${repo}/git/refs`, 'POST', { ref: `refs/heads/${MAKING}`, sha: parent.sha })
  try {
    const [headline = '', , ...body] = old.commit.message.split('\n')
    const { data, errors } = await call<{
      data?: { createCommitOnBranch?: { commit: { oid: string } } }
      errors?: { message: string }[]
    }>('graphql', 'POST', {
      query: `mutation ($input: CreateCommitOnBranchInput!) {
        createCommitOnBranch(input: $input) { commit { oid } }
      }`,
      variables: {
        input: {
          branch: { repositoryNameWithOwner: repository, branchName: MAKING },
          expectedHeadOid: parent.sha,
          message: { headline, body: body.join('\n') },
          fileChanges: changes,
        },
      },
    })
    const made = data?.createCommitOnBranch?.commit.oid
    if (!made)
      throw new Error(errors?.map(({ message }) => message).join(', ') ?? 'Nothing was made')
    const signed = await commitOf(made)
    if (!signed.commit.verification.verified) throw new Error('GitHub didn’t sign it')
    if (signed.commit.tree.sha !== old.commit.tree.sha)
      throw new Error('The files came out different')
    await call(`${repo}/git/refs/heads/${RELEASE}`, 'PATCH', { sha: made, force: true })
    console.log(`Signed, as ${made}`)
  } finally {
    await send(`${repo}/git/refs/heads/${MAKING}`, 'DELETE')
  }
}

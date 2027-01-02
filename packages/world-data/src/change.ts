import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { parseCsv, writeCsv } from './csv.ts'
import type { Row } from './database.ts'
import { BASE, readDatabase, readMigrations } from './read.ts'

const EDIT = `${import.meta.dirname}/../edit`
const fileOf = (table: string) => `${table.replaceAll('_', '-')}.csv`
/** Files keep plain apostrophes, which are easier to type */
const plain = (row: Row): Row =>
  Object.fromEntries(Object.entries(row).map(([name, text]) => [name, text.replaceAll('’', "'")]))

/** Writes out every table as it is now, migrations and all, to be changed by hand or by a tool. */
export function startEdit(base = BASE, edit = EDIT) {
  if (existsSync(edit)) throw new Error('There are changes in edit already. Save or delete them')
  const database = readDatabase(base)
  mkdirSync(`${edit}/.before`, { recursive: true })
  for (const table of database.tables)
    writeFileSync(
      `${edit}/.before/${fileOf(table)}`,
      writeCsv(
        database.columnsOf(table).map(({ name }) => name),
        database.all(table).map(plain),
      ),
    )
  for (const file of readdirSync(`${edit}/.before`))
    cpSync(`${edit}/.before/${file}`, `${edit}/${file}`)
}

/** Makes a migration out of what changed in the edit, and checks that it works. */
export function saveEdit(name: string, base = BASE, edit = EDIT): string {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name))
    throw new Error('Give it a short name, such as add-otters')
  if (!existsSync(edit)) throw new Error('Run `pnpm world-data edit` first')
  const database = readDatabase(base)
  const removed: string[] = []
  const changed: string[] = []
  for (const table of database.tables) {
    const path = `${edit}/.before/${fileOf(table)}`
    // A table that someone else added since
    if (!existsSync(path)) continue
    const before = parseCsv(readFileSync(path, 'utf8'))
    const after = parseCsv(readFileSync(`${edit}/${fileOf(table)}`, 'utf8'))
    const columns = database.columnsOf(table)
    const keys = columns.some(({ key }) => key) ? columns.filter(({ key }) => key) : columns
    const sql = ({ name, type }: { name: string; type: string }, row: Row) => {
      const text = (row[name] ?? '').replaceAll("'", '’')
      if (!text) return 'NULL'
      return type !== 'TEXT' && /^-?\d+(\.\d+)?$/.test(text) ? text : `'${text}'`
    }
    const keyOf = (row: Row) => JSON.stringify(keys.map((column) => sql(column, row)))
    const where = (row: Row) =>
      keys
        .map((column) => [column.name, sql(column, row)])
        .map(([name, value]) => `"${name}" ${value === 'NULL' ? 'IS' : '='} ${value}`)
        .join(' AND ')
    const old = new Map(before.map((row) => [keyOf(row), row]))
    const now = new Set(after.map(keyOf))
    if (now.size < after.length) throw new Error(`${fileOf(table)} has the same row twice`)

    const unknown = Object.keys(after[0] ?? {}).filter((name) =>
      columns.every((column) => column.name !== name),
    )
    if (unknown.length)
      throw new Error(`${fileOf(table)} has a new column, ${unknown}. Write that migration by hand`)
    for (const row of before)
      if (!now.has(keyOf(row))) removed.unshift(`DELETE FROM ${table} WHERE ${where(row)};`)
    for (const row of after) {
      const was = old.get(keyOf(row))
      if (!was) {
        const filled = columns.filter(({ name }) => row[name])
        changed.push(
          `INSERT INTO ${table} (${filled.map(({ name }) => `"${name}"`).join(', ')})
VALUES (${filled.map((column) => sql(column, row)).join(', ')});`,
        )
        continue
      }
      const different = columns.filter((column) => sql(column, was) !== sql(column, row))
      if (different.length)
        changed.push(
          `UPDATE ${table}
SET ${different.map((column) => `"${column.name}" = ${sql(column, row)}`).join(', ')}
WHERE ${where(row)};`,
        )
    }
  }
  if (!removed.length && !changed.length) throw new Error('Nothing in edit has changed')

  const migrations = readMigrations(base)
  const number = Number(migrations.at(-1)?.name.slice(0, 4) ?? 0) + 1
  const migration = {
    name: `${String(number).padStart(4, '0')}-${name}.sql`,
    sql: `${[...removed, ...changed].join('\n\n')}\n`,
  }
  readDatabase(base, [...migrations, migration])
  mkdirSync(`${base}/migrations`, { recursive: true })
  writeFileSync(`${base}/migrations/${migration.name}`, migration.sql)
  rmSync(edit, { recursive: true })
  return migration.name
}

/** Puts every migration into the seeds. New tables and columns go in `schema.sql` by hand first. */
export function flatten(base = BASE) {
  const was = readDatabase(base, [])
  const now = readDatabase(base)
  const shape = (database: typeof now) =>
    JSON.stringify(database.tables.map((table) => [table, database.columnsOf(table)]))
  if (shape(was) !== shape(now))
    throw new Error('Migrations changed the tables. Flatten those into schema.sql by hand')
  for (const table of now.tables) {
    const rows = now.all(table)
    if (JSON.stringify(rows) === JSON.stringify(was.all(table))) continue
    const columns = now.columnsOf(table).map(({ name }) => name)
    writeFileSync(`${base}/${fileOf(table)}`, writeCsv(columns, rows.map(plain)))
  }
  rmSync(`${base}/migrations`, { recursive: true, force: true })
}

/**
 * What's wrong with the seeds and migrations here, next to the ones on `main`. Seeds can only
 * change if the data stays the same, and migrations can't change at all.
 */
export function wrongSince(main: string, base = BASE): string[] {
  const old = readMigrations(main)
  const now = new Map(readMigrations(base).map((migration) => [migration.name, migration]))
  const changed = old.filter(({ name, sql }) => now.has(name) && now.get(name)?.sql !== sql)
  if (changed.length)
    return changed.map(({ name }) => `${name} is on main, so correct it with another migration`)
  const before = readDatabase(main)
  const after = readDatabase(
    base,
    old.filter(({ name }) => now.has(name)),
  )
  return before.tables
    .filter(
      (table) =>
        !after.tables.includes(table) ||
        JSON.stringify(before.all(table)) !== JSON.stringify(after.all(table)),
    )
    .map((table) => `${fileOf(table)} has changed. Put the seed back, and add a migration`)
}

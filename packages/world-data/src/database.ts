import { DatabaseSync } from 'node:sqlite'

/** One line of a seed file. A value that isn't there is empty */
export type Row = Record<string, string>
/** A change to the world data, in SQL */
export type Migration = { name: string; sql: string }

/**
 * The world data in real tables, made in memory from the seeds and then every migration. It
 * refuses an id that isn't there, a value a column can't have, and the same thing twice.
 */
export function createDatabase(
  schema: string,
  rowsOf: (table: string) => Row[],
  migrations: Migration[] = [],
) {
  const database = new DatabaseSync(':memory:')
  database.exec(schema)
  const tablesNow = () =>
    database
      .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY rowid")
      .all()
      .map(({ name }) => String(name))
  const columnsOf = (table: string) =>
    database
      .prepare(`SELECT name, type, pk FROM pragma_table_info('${table}')`)
      .all()
      .map(({ name, type, pk }) => ({ name: String(name), type: String(type), key: pk !== 0 }))

  database.exec('BEGIN')
  for (const table of tablesNow()) {
    const rows = rowsOf(table)
    const columns = Object.keys(rows[0] ?? {})
    if (!columns.length) continue
    const add = database.prepare(
      `INSERT INTO ${table} (${columns.map((name) => `"${name}"`).join()})
       VALUES (${columns.map(() => '?').join()})`,
    )
    for (const row of rows) {
      const values = columns.map((name) => row[name] || null)
      try {
        add.run(...values)
      } catch (error) {
        throw new Error(`${table} can't have ${values.join()}: ${(error as Error).message}`)
      }
    }
  }
  database.exec('COMMIT')

  /** Ids that photos and saves could point at. A call or an article only borrows its animal's id */
  const ids = () =>
    tablesNow().flatMap((table) => {
      const keys = columnsOf(table).filter(({ key }) => key)
      const borrowed = database
        .prepare(`SELECT 1 FROM pragma_foreign_key_list('${table}') WHERE "from" = 'id'`)
        .get()
      if (keys.length !== 1 || keys[0]?.name !== 'id' || borrowed) return []
      return database
        .prepare(`SELECT id FROM ${table}`)
        .all()
        .map(({ id }) => `${table} ${id}`)
    })
  // Goes up with every change to a row or a table
  const changes = () =>
    JSON.stringify(
      database.prepare('SELECT total_changes(), schema_version FROM pragma_schema_version').get(),
    )
  let before = migrations.length ? ids() : []
  for (const { name, sql } of migrations) {
    const start = changes()
    try {
      // So that the order of the lines in a migration doesn't matter
      database.exec(`BEGIN; PRAGMA defer_foreign_keys = ON; ${sql}\n; COMMIT`)
    } catch (error) {
      throw new Error(`${name} doesn't work: ${(error as Error).message}`)
    }
    if (changes() === start) throw new Error(`${name} doesn't change anything`)
    const after = ids()
    const kept = new Set(after)
    const lost = before.filter((id) => !kept.has(id))
    if (lost.length) throw new Error(`${name} can't take away ${lost.join(', ')}: ids are for good`)
    before = after
  }

  return {
    tables: tablesNow(),
    columnsOf,
    /** Every row, in the order of its file, as text */
    all: (table: string): Row[] =>
      database
        .prepare(`SELECT * FROM ${table} ORDER BY rowid`)
        .all()
        .map((row) =>
          Object.fromEntries(
            Object.entries(row).map(([name, value]) => [
              name,
              // People see curly apostrophes
              String(value ?? '').replaceAll("'", '’'),
            ]),
          ),
        ),
  }
}

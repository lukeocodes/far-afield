import { DatabaseSync } from 'node:sqlite'

/** One line of a seed file. A value that isn't there is empty */
type Row = Record<string, string>

/**
 * The world data in real tables, made in memory from the seeds. It refuses an id that isn't
 * there, a value a column can't have, and the same thing twice.
 */
export function createDatabase(schema: string, rowsOf: (table: string) => Row[]) {
  const database = new DatabaseSync(':memory:')
  database.exec(schema)
  const tables = database
    .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY rowid")
    .all()
    .map(({ name }) => String(name))

  database.exec('BEGIN')
  for (const table of tables) {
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

  return {
    tables,
    /** Every row, in the order of its file, as text */
    all: (table: string): Row[] =>
      database
        .prepare(`SELECT * FROM ${table} ORDER BY rowid`)
        .all()
        .map((row) =>
          Object.fromEntries(
            Object.entries(row).map(([name, value]) => [name, value === null ? '' : String(value)]),
          ),
        ),
  }
}

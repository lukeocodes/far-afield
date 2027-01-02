/**
 * Changes the world data. See "Change something" in the README.
 *
 *     pnpm world-data edit
 *     pnpm world-data save add-otters
 *     pnpm world-data flatten
 */
import { flatten, saveEdit, startEdit } from '../src/change.ts'

const [command, name = ''] = process.argv.slice(2)
try {
  if (command === 'edit') {
    startEdit()
    console.log('Every table is in packages/world-data/edit. Change them, then save')
  } else if (command === 'save') console.log(`Made base/migrations/${saveEdit(name)}`)
  else if (command === 'flatten') flatten()
  else throw new Error('Use edit, save <name> or flatten')
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}

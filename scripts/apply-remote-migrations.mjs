import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)))
const config = JSON.parse(readFileSync(join(projectRoot, 'wrangler.jsonc'), 'utf8'))
const database = config.d1_databases?.find((binding) => binding.database_name === 'personal-budget')

if (!database?.database_id || database.database_id.startsWith('00000000-0000-0000-0000-')) {
  console.error('Create the D1 database and set its database_id in wrangler.jsonc first.')
  process.exit(1)
}

const cli = join(projectRoot, 'node_modules', 'cf', 'bin', 'cf')
const result = spawnSync(process.execPath, [
  cli,
  'd1',
  'migrations',
  'apply',
  database.database_id,
  '--dir',
  './migrations',
], { cwd: projectRoot, stdio: 'inherit' })

if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}
process.exit(result.status ?? 1)

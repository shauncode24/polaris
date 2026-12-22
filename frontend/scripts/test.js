// `npm test`. Windows shells, such as an editor's, may start in `c:\…`, which
// Vitest takes for another place than `C:\…`: it is given the real path.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'

const root = realpathSync.native('.')
const { status } = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' })
process.exit(status ?? 1)

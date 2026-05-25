#!/usr/bin/env node
import { program } from 'commander'
import { runScout } from './scout.js'
import { runSelfTest } from './selftest.js'

program
  .name('cairn')
  .description(
    'Score files by decentralized replication; surface candidates for safe local garbage collection',
  )
  .version('0.1.0')
  .argument('[paths...]', 'files or directories to scan')
  .option(
    '--routing-endpoint <url>',
    'IPFS routing v1 endpoint (delegated routing)',
    'https://delegated-ipfs.dev',
  )
  .option(
    '--provider-cap <n>',
    'max providers to enumerate per CID',
    (v) => parseInt(v, 10),
    20,
  )
  .option(
    '--safe-threshold <n>',
    'total provider count at or above which a file is release-safe',
    (v) => parseInt(v, 10),
    5,
  )
  .option(
    '--filecoin-min <n>',
    'minimum Filecoin storage providers required for release-safe (0 = informational only)',
    (v) => parseInt(v, 10),
    0,
  )
  .option(
    '--timeout <secs>',
    'per-CID lookup timeout, seconds',
    (v) => parseInt(v, 10),
    30,
  )
  .option(
    '--min-size <bytes>',
    'skip files smaller than this',
    (v) => parseInt(v, 10),
    4096,
  )
  .option('--json', 'emit JSON instead of human-readable')
  .option('--selftest', 'run built-in self-test against routing endpoint and known content')
  .parse(process.argv)

const opts = program.opts()
const paths = program.args

try {
  if (opts.selftest) {
    await runSelfTest(opts)
  } else {
    if (!paths || paths.length === 0) {
      console.error('Error: provide one or more paths to scan, or use --selftest')
      process.exit(2)
    }
    await runScout(paths, opts)
  }
} catch (e) {
  console.error(`Error: ${e.message}`)
  process.exit(1)
}

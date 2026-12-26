// Packs the library, installs the tarball into a clean project and loads it as both CJS and ESM.
import { execSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'donatex-package-'));
const run = (command, cwd) => execSync(command, { cwd, stdio: 'inherit' });

try {
    run(`pnpm pack --pack-destination "${dir}"`);
    const tarball = readdirSync(dir).find((file) => file.endsWith('.tgz'));

    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'check', private: true }));
    writeFileSync(join(dir, 'check.cjs'), `const { Client } = require('@hitomihiumi/donatex.js'); new Client();`);
    writeFileSync(join(dir, 'check.mjs'), `import { Client } from '@hitomihiumi/donatex.js'; new Client();`);

    run(`pnpm add "./${tarball}"`, dir);
    run('node check.cjs', dir);
    run('node check.mjs', dir);
    console.log('The package installs and loads.');
} finally {
    rmSync(dir, { recursive: true, force: true });
}

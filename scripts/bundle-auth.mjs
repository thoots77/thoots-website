import {build} from 'esbuild';
import {copyFile} from 'node:fs/promises';
await build({stdin:{contents:"export {createRemoteJWKSet,jwtVerify} from 'jose';",resolveDir:process.cwd(),sourcefile:'jose-entry.js'},bundle:true,platform:'neutral',format:'esm',target:'es2022',outfile:'lib/vendor/jose.js',banner:{js:'// Generated from jose 6.1.3. Run npm run bundle:auth to update. MIT license: jose.LICENSE.md.'}});
await copyFile('node_modules/jose/LICENSE.md','lib/vendor/jose.LICENSE.md');

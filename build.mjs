import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const here=path.dirname(fileURLToPath(import.meta.url));
const source=path.join(here,'web'),dist=path.join(here,'dist');
if(!fs.existsSync(path.join(source,'index.html')))throw new Error('Missing web/index.html');
fs.rmSync(dist,{recursive:true,force:true});
fs.cpSync(source,dist,{recursive:true});
console.log('Build complete: dist/ ready');

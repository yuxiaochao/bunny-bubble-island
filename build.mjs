import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const here=path.dirname(fileURLToPath(import.meta.url));
const source=path.join(here,'web'),dist=path.join(here,'dist');
if(!fs.existsSync(path.join(source,'index.html')))throw new Error('Missing web/index.html');
fs.rmSync(dist,{recursive:true,force:true});
fs.cpSync(source,dist,{recursive:true});
// Keep vendor code out of the tracked source; npm ci pins the authorized
// runtime to the tested version, and the deployed product includes its license.
const vendor=path.join(dist,'vendor');fs.mkdirSync(vendor,{recursive:true});
fs.copyFileSync(path.join(here,'node_modules/@esotericsoftware/spine-phaser-v3/dist/iife/spine-phaser-v3.min.js'),path.join(vendor,'spine-phaser-v3.min.js'));
for(const name of fs.readdirSync(dist))if(/\.(mjs|html|css)$/.test(name)){
 const file=path.join(dist,name),content=fs.readFileSync(file,'utf8');
 fs.writeFileSync(file,content.replaceAll(/\?v=(542|550)(?![0-9])/g,'?v=720'));
}
console.log('Build complete: dist/ ready');

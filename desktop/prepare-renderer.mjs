import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.resolve(process.argv[2]||path.join(root,'desktop/publish/win-x64'));
if(!fs.existsSync(path.join(output,'KeyComunicater.Host.exe')))throw Error('Publish host first');
const source=path.join(root,'build'),dest=path.join(output,'renderer');
const html=fs.readFileSync(path.join(source,'index.html'),'utf8');
const assets=[...html.matchAll(/(?:src|href)="(\/assets\/[^"?]+)"/g)].map(m=>m[1].slice(1));
if(assets.length!==2||!assets.some(p=>p.endsWith('.js'))||!assets.some(p=>p.endsWith('.css')))throw Error('Review changed web build assets before packaging');
const manifest=[];
for(const rel of ['index.html',...assets]){
 if(rel.includes('..')||path.isAbsolute(rel))throw Error('Invalid asset path');
 const bytes=fs.readFileSync(path.join(source,rel));
 const target=path.join(dest,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
 manifest.push({path:'renderer/'+rel,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
fs.writeFileSync(path.join(output,'renderer-manifest.json'),JSON.stringify({packagedAt:new Date().toISOString(),files:manifest},null,2));
console.log(JSON.stringify(manifest));

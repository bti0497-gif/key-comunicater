import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const paths=['package.json','package-lock.json','tsconfig.json','vite.config.ts','index.html','website/scripts/stage-hosting.mjs'];
function collect(dir){for(const entry of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){if(entry.name==='__pycache__'||entry.name.endsWith('.pyc'))continue;const p=dir+'/'+entry.name;if(entry.isDirectory())collect(p);else if(p!=='src/research/build-identity.json')paths.push(p);}}
for(const dir of ['src','server','scripts','public'])collect(dir);
const sources=Object.fromEntries(paths.map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')]));
const content={schema:1,head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sources};
const identity={...content,id:`m2-1-${createHash('sha256').update(JSON.stringify(content)).digest('hex')}`};
mkdirSync('src/research',{recursive:true});writeFileSync('src/research/build-identity.json',JSON.stringify(identity,null,2)+'\n');
console.log(identity.id);

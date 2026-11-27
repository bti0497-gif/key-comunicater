// Desktop launcher only. Does not rebuild, clear data, or change input/storage rules.
import {readFile,writeFile,mkdir,open,unlink,stat} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const url='http://127.0.0.1:3091/';
const runtime=path.join(project,'scratch','artifacts','desktop-launcher');
const lock=path.join(runtime,'server-start.lock');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function probe(asset){
  let response;
  try{response=await fetch(url,{signal:AbortSignal.timeout(1200),cache:'no-store'});}catch{return false;}
  const html=await response.text();
  if(response.ok&&html.includes(asset)&&html.includes('<title>Key Comunicater</title>'))return true;
  throw Error('Port 3091 is occupied by another or an older app. No existing process was stopped.');
}
async function launch(){
  await mkdir(runtime,{recursive:true});
  const html=await readFile(path.join(project,'build','index.html'),'utf8');
  const asset=html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
  if(!asset)throw Error('Existing web build not found. Build the app before launching.');
  const bundle=await readFile(path.join(project,'build',asset.replace(/^\//,'')),'utf8');
  if(!bundle.includes('ja-min-pilot-4')||!bundle.includes('key-communicator-manual-journal-1'))throw Error('This build does not contain pilot-4 with input autosave. No automatic rebuild was performed.');
  let ownsLock=false;
  try{
    if(!await probe(asset)){
      for(let n=0;n<80;n++){
        try{const handle=await open(lock,'wx');await handle.close();ownsLock=true;break;}
        catch(e){if(e.code!=='EEXIST')throw e;const info=await stat(lock).catch(()=>null);if(info&&Date.now()-info.mtimeMs>120000)await unlink(lock).catch(()=>{});if(await probe(asset))break;await delay(150);}
      }
      if(!await probe(asset)){
        if(!ownsLock)throw Error('Another launcher is still starting. Please retry shortly.');
        const stdout=await open(path.join(runtime,'web.stdout.log'),'a');
        const stderr=await open(path.join(runtime,'web.stderr.log'),'a');
        let child;
        try{child=spawn(process.execPath,[path.join(project,'node_modules','vite','bin','vite.js'),'preview','--host','127.0.0.1','--port','3091','--strictPort','--outDir','build'],{cwd:project,detached:true,windowsHide:true,stdio:['ignore',stdout.fd,stderr.fd]});await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});child.unref();}
        finally{await stdout.close();await stderr.close();}
        await writeFile(path.join(runtime,'server.json'),JSON.stringify({pid:child.pid,url,asset,project,startedAt:new Date().toISOString()},null,2));
        let ready=false;
        const deadline=Date.now()+60000;
        while(Date.now()<deadline){if(await probe(asset)){ready=true;break;}await delay(250);}
        if(!ready)throw Error('Web server did not become ready. See scratch/artifacts/desktop-launcher logs.');
      }
    }
  }finally{if(ownsLock)await unlink(lock).catch(()=>{});}
  await writeFile(path.join(runtime,'last-launch.json'),JSON.stringify({url,asset,ready:true,at:new Date().toISOString(),storageMode:'Input-attempt journal autosaves to IndexedDB. Research SQLite receipts remain separate; no power-loss guarantee.'},null,2));
  if(!process.argv.includes('--no-open')){
    const browser=spawn('cmd.exe',['/d','/c','start','',url],{detached:true,windowsHide:true,stdio:'ignore'});
    await new Promise((resolve,reject)=>{browser.once('spawn',resolve);browser.once('error',reject);});browser.unref();
  }
}
launch().catch(async error=>{
  const message=String(error?.message||error);
  await mkdir(runtime,{recursive:true}).catch(()=>{});
  await writeFile(path.join(runtime,'last-error.txt'),new Date().toISOString()+'\n'+message).catch(()=>{});
  console.error(message);
  if(!process.argv.includes('--no-open')){
    const escaped=message.replace(/'/g,"''");
    const dialog=spawn('powershell.exe',['-NoProfile','-NonInteractive','-WindowStyle','Hidden','-Command',`Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.MessageBox]::Show('${escaped}','Key Comunicater launcher') | Out-Null`],{detached:true,windowsHide:true,stdio:'ignore'});dialog.on('error',()=>{});dialog.unref();
  }
  process.exitCode=1;
});

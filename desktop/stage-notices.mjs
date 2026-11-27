import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.resolve(process.argv[2]||path.join(root,'desktop/publish/win-x64'));
if(!fs.existsSync(path.join(output,'KeyComunicater.Host.exe')))throw Error('Publish host first');
const nuget=process.env.NUGET_PACKAGES||path.join(os.homedir(),'.nuget','packages');
const sources=[
 ['dotnet-runtime',path.join(nuget,'microsoft.netcore.app.runtime.win-x64','9.0.22')],
 ['dotnet-windowsdesktop',path.join(nuget,'microsoft.windowsdesktop.app.runtime.win-x64','9.0.22')],
 ['webview2-sdk',path.join(nuget,'microsoft.web.webview2','1.0.4314.35')],
 ...['react','react-dom','scheduler','motion','framer-motion','motion-dom','motion-utils','lucide-react','canvas-confetti','tailwindcss'].map(name=>['web-'+name,path.join(root,'node_modules',name)])
];
const included=[];
for(const [name,dir] of sources){
 if(!fs.existsSync(dir))continue;
 const names=fs.readdirSync(dir).filter(n=>/^(licen[cs]e|notice|third.?party)/i.test(n)&&fs.statSync(path.join(dir,n)).isFile());
 if(!names.length)throw Error('Review missing component notice: '+name);
 const target=path.join(output,'licenses',name);fs.mkdirSync(target,{recursive:true});
 for(const file of names){fs.copyFileSync(path.join(dir,file),path.join(target,file));included.push({component:name,file:'licenses/'+name+'/'+file});}
}
fs.writeFileSync(path.join(output,'licenses','README.txt'),'Third-party component license/notice files for the packaged runtime and web UI.\nThe Microsoft Edge WebView2 browser runtime is a separate prerequisite, not bundled.\nSee each component license for its terms.\n');
fs.copyFileSync(path.join(root,'desktop','README.md'),path.join(output,'INSTALL_NOTES.ko.md'));
console.log(JSON.stringify({included}));

// Build-only tool. It never installs the product, changes user records, or invokes git.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=Object.fromEntries(process.argv.slice(2).reduce((a,v,i,all)=>v.startsWith('--')?[...a,[v.slice(2),all[i+1]]]:a,[]));
const publish=path.resolve(root,args.publish||'desktop/publish/win-x64');
const output=path.resolve(root,args.output||'desktop/release');
const version=args.version||'0.2.1';
if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Use a three-part installer version');
const wix=args.wix||'C:\\Program Files (x86)\\WiX Toolset v3.14\\bin';
const exeName=args.exe||'KeyComunicater.Host.exe';
const appExe=path.join(publish,exeName);
if(!fs.existsSync(appExe)||!fs.existsSync(path.join(publish,'renderer','index.html')))throw Error('Publish native host and stage renderer first');
fs.mkdirSync(output,{recursive:true});
const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const digest=s=>createHash('sha256').update(s).digest('hex');
const id=(prefix,s)=>prefix+digest(s).slice(0,24);
const guid=s=>{const h=digest('KeyComunicater.Desktop/'+s);return `${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;};
const files=[];
function visit(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const full=path.join(dir,item.name);if(item.isSymbolicLink())throw Error('Symlinks are not allowed in the package');if(item.isDirectory())visit(full);else if(!item.name.endsWith('.pdb'))files.push({full,rel:path.relative(publish,full).replaceAll('\\','/'),size:fs.statSync(full).size,sha256:digest(fs.readFileSync(full))});}}
visit(publish);
if(files.some(f=>/connection\.key|\.sqlite|\.env|research-pack|input-journal|^user.?data\//i.test(f.rel)))throw Error('Private/research data must not be included in installer');
const directories=new Map([['',[]]]);
for(const f of files){let d=path.posix.dirname(f.rel);if(d==='.')d='';if(!directories.has(d))directories.set(d,[]);directories.get(d).push(f);let parent=d;while(parent){parent=path.posix.dirname(parent);if(parent==='.')parent='';if(!directories.has(parent))directories.set(parent,[]);}}
const directoryId=d=>d?id('DIR_',d):'INSTALLFOLDER';
function directoryTree(d){const children=[...directories.keys()].filter(c=>c&&((path.posix.dirname(c)==='.'?'':path.posix.dirname(c))===d));return children.sort().map(c=>`<Directory Id="${directoryId(c)}" Name="${xml(path.posix.basename(c))}">${directoryTree(c)}</Directory>`).join('\n');}
const components=[];
for(const [d,items] of directories){if(!items.length)continue;const component=id('CMP_',d||'root');components.push({id:component,xml:`<DirectoryRef Id="${directoryId(d)}"><Component Id="${component}" Guid="${guid(d||'root')}" Win64="yes"><RegistryValue Root="HKCU" Key="Software\\KeyComunicater\\Desktop\\Components" Name="${component}" Type="string" Value="${version}" KeyPath="yes"/>${items.map(f=>`<File Id="${id('FILE_',f.rel)}" Name="${xml(path.posix.basename(f.rel))}" Source="${xml(f.full)}"/>`).join('\n')}<RemoveFolder Id="${id('EMPTY_',d||'root')}" On="uninstall"/></Component></DirectoryRef>`});}
const source=`<?xml version="1.0" encoding="utf-8"?>
<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi">
<Product Id="*" Name="Key Comunicater PC 시험판" Language="1042" Codepage="949" Version="${version}" Manufacturer="Key Comunicater" UpgradeCode="${guid('upgrade-code')}">
<Package InstallerVersion="500" SummaryCodepage="949" Compressed="yes" InstallScope="perUser" InstallPrivileges="limited" Platform="x64" Description="Key Comunicater Windows 연구용 시험판"/>
<MajorUpgrade DowngradeErrorMessage="같거나 더 높은 버전이 설치돼 있습니다. 업데이트는 새 버전 번호로 배포합니다."/>
<MediaTemplate EmbedCab="yes" CompressionLevel="high"/>
<Condition Message="64비트 Windows가 필요합니다.">Installed OR VersionNT64</Condition>
<Property Id="ARPCOMMENTS" Value="개인 연구용 시험판. 앱 데이터는 제거 시에도 별도 사용자 폴더에 보존됩니다."/>
<Directory Id="TARGETDIR" Name="SourceDir"><Directory Id="LocalAppDataFolder"><Directory Id="LocalProgramsFolder" Name="Programs"><Directory Id="INSTALLFOLDER" Name="KeyComunicater">${directoryTree('')}</Directory></Directory></Directory><Directory Id="DesktopFolder"/><Directory Id="ProgramMenuFolder"><Directory Id="AppMenuFolder" Name="Key Comunicater"/></Directory></Directory>
${components.map(c=>c.xml).join('\n')}
<DirectoryRef Id="AppMenuFolder"><Component Id="Shortcuts" Guid="${guid('shortcuts')}" Win64="yes">
<RegistryValue Root="HKCU" Key="Software\\KeyComunicater\\Desktop" Name="InstallDir" Value="[INSTALLFOLDER]" Type="string" KeyPath="yes"/>
<RegistryValue Root="HKCU" Key="Software\\KeyComunicater\\Desktop" Name="Version" Value="${version}" Type="string"/>
<Shortcut Id="MenuShortcut" Name="Key Comunicater PC" Target="[INSTALLFOLDER]${xml(exeName)}" WorkingDirectory="INSTALLFOLDER"/>
<Shortcut Id="DesktopShortcut" Directory="DesktopFolder" Name="Key Comunicater PC" Target="[INSTALLFOLDER]${xml(exeName)}" WorkingDirectory="INSTALLFOLDER"/>
<RemoveFolder Id="RemoveAppMenu" On="uninstall"/>
<RemoveFolder Id="RemoveEmptyLocalPrograms" Directory="LocalProgramsFolder" On="uninstall"/>
</Component></DirectoryRef>
<Feature Id="Complete" Title="Key Comunicater" Level="1">${components.map(c=>`<ComponentRef Id="${c.id}"/>`).join('')}<ComponentRef Id="Shortcuts"/></Feature>
<Property Id="WIXUI_INSTALLDIR" Value="INSTALLFOLDER"/>
<UIRef Id="WixUI_InstallDir"/>
<UI><Publish Dialog="WelcomeDlg" Control="Next" Event="NewDialog" Value="InstallDirDlg" Order="2">NOT Installed</Publish><Publish Dialog="InstallDirDlg" Control="Back" Event="NewDialog" Value="WelcomeDlg" Order="2">1</Publish></UI>
</Product></Wix>`;
const wxs=path.join(output,'KeyComunicater.wxs'),obj=path.join(output,'KeyComunicater.wixobj');
const msi=path.join(output,`KeyComunicater-${version}-win-x64.msi`);
fs.writeFileSync(wxs,source);
function run(tool,argv){const result=spawnSync(path.join(wix,tool),argv,{encoding:'utf8'});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');if(result.error||result.status!==0)throw result.error||Error(`${tool}: ${result.status}`);}
run('candle.exe',['-nologo','-arch','x64','-out',obj,wxs]);
// ICE91 warns about all-users installs; this package explicitly supports per-user only.
run('light.exe',['-nologo','-sice:ICE91','-ext',path.join(wix,'WixUIExtension.dll'),'-cultures:ko-kr','-out',msi,obj]);
const manifest={name:'Key Comunicater PC 시험판',version,architecture:'win-x64',installer:msi,installerBytes:fs.statSync(msi).size,sha256:digest(fs.readFileSync(msi)),createdAt:new Date().toISOString(),scope:'per-user installer; data profile is not part of installer; no installation performed by build tool',files:files.map(({full,...f})=>f)};
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2));
console.log(JSON.stringify({installer:msi,bytes:manifest.installerBytes,sha256:manifest.sha256,packagedFiles:files.length}));

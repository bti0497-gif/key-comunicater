// Build-only tool for standalone Korean 2-Set Multilingual IME MSI (per-user WiX 3.14).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(
  process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? [...a, [v.slice(2), all[i + 1]]] : a), [])
);
const publish = path.resolve(root, args.publish || 'ime-win/publish/win-x64');
const output = path.resolve(root, args.output || 'ime-win/release');
const version = args.version || '0.1.1';
const wix = args.wix || 'C:\\Program Files (x86)\\WiX Toolset v3.14\\bin';
const exeName = 'Hangeul2SetIME.exe';

if (!fs.existsSync(path.join(publish, exeName))) {
  throw new Error(`Publish ${exeName} first at ${publish}`);
}

fs.mkdirSync(output, { recursive: true });
const xml = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const digest = (s) => createHash('sha256').update(s).digest('hex');
const id = (prefix, s) => prefix + digest(s).slice(0, 24);
const guid = (s) => {
  const h = digest('Hangeul2SetIME.Desktop/' + s);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

const files = [];
for (const item of fs.readdirSync(publish, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
  if (item.isFile() && !item.name.endsWith('.pdb')) {
    const full = path.join(publish, item.name);
    files.push({ full, rel: item.name, size: fs.statSync(full).size, sha256: digest(fs.readFileSync(full)) });
  }
}

const source = `<?xml version="1.0" encoding="utf-8"?>
<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi">
<Product Id="*" Name="한글 2벌식 다국어 IME (일·중·몽)" Language="1042" Codepage="949" Version="${version}" Manufacturer="Key Comunicater" UpgradeCode="${guid('upgrade-code')}">
<Package InstallerVersion="500" SummaryCodepage="949" Compressed="yes" InstallScope="perUser" InstallPrivileges="limited" Platform="x64" Description="한글 2벌식 기반 일본어·중국어·몽골어 입력기 시험판"/>
<MajorUpgrade DowngradeErrorMessage="같거나 더 높은 버전이 설치돼 있습니다."/>
<MediaTemplate EmbedCab="yes" CompressionLevel="high"/>
<Condition Message="64비트 Windows가 필요합니다.">Installed OR VersionNT64</Condition>
<Directory Id="TARGETDIR" Name="SourceDir">
  <Directory Id="LocalAppDataFolder">
    <Directory Id="LocalProgramsFolder" Name="Programs">
      <Directory Id="INSTALLFOLDER" Name="Hangeul2SetIME"/>
    </Directory>
  </Directory>
  <Directory Id="DesktopFolder"/>
  <Directory Id="ProgramMenuFolder"><Directory Id="AppMenuFolder" Name="Hangeul 2-Set IME"/></Directory>
</Directory>
<DirectoryRef Id="INSTALLFOLDER">
  <Component Id="MainFiles" Guid="${guid('main-files')}" Win64="yes">
    <RegistryValue Root="HKCU" Key="Software\\KeyComunicater\\Hangeul2SetIME" Name="Version" Type="string" Value="${version}" KeyPath="yes"/>
    ${files.map((f) => `<File Id="${id('FILE_', f.rel)}" Name="${xml(f.rel)}" Source="${xml(f.full)}"/>`).join('\n    ')}
    <RemoveFolder Id="RemoveInstallDir" On="uninstall"/>
  </Component>
</DirectoryRef>
<DirectoryRef Id="AppMenuFolder">
  <Component Id="Shortcuts" Guid="${guid('shortcuts')}" Win64="yes">
    <RegistryValue Root="HKCU" Key="Software\\KeyComunicater\\Hangeul2SetIME" Name="InstallDir" Value="[INSTALLFOLDER]" Type="string" KeyPath="yes"/>
    <Shortcut Id="MenuShortcut" Name="한글 2벌식 다국어 IME" Target="[INSTALLFOLDER]${exeName}" WorkingDirectory="INSTALLFOLDER"/>
    <Shortcut Id="DesktopShortcut" Directory="DesktopFolder" Name="한글 2벌식 다국어 IME" Target="[INSTALLFOLDER]${exeName}" WorkingDirectory="INSTALLFOLDER"/>
    <RemoveFolder Id="RemoveMenuFolder" On="uninstall"/>
    <RemoveFolder Id="RemoveEmptyPrograms" Directory="LocalProgramsFolder" On="uninstall"/>
  </Component>
</DirectoryRef>
<Feature Id="Complete" Title="Hangeul2SetIME" Level="1">
  <ComponentRef Id="MainFiles"/>
  <ComponentRef Id="Shortcuts"/>
</Feature>
<Property Id="WIXUI_INSTALLDIR" Value="INSTALLFOLDER"/>
<UIRef Id="WixUI_InstallDir"/>
<UI>
  <Publish Dialog="WelcomeDlg" Control="Next" Event="NewDialog" Value="InstallDirDlg" Order="2">NOT Installed</Publish>
  <Publish Dialog="InstallDirDlg" Control="Back" Event="NewDialog" Value="WelcomeDlg" Order="2">1</Publish>
</UI>
</Product>
</Wix>`;

const wxs = path.join(output, 'Hangeul2SetIME.wxs');
const obj = path.join(output, 'Hangeul2SetIME.wixobj');
const msi = path.join(output, `Hangeul2SetIME-${version}-win-x64.msi`);
fs.writeFileSync(wxs, source, 'utf8');

function run(tool, argv) {
  const res = spawnSync(path.join(wix, tool), argv, { encoding: 'utf8' });
  process.stdout.write(res.stdout || '');
  process.stderr.write(res.stderr || '');
  if (res.error || res.status !== 0) throw res.error || new Error(`${tool}: ${res.status}`);
}

run('candle.exe', ['-nologo', '-arch', 'x64', '-out', obj, wxs]);
run('light.exe', ['-nologo', '-sice:ICE91', '-ext', path.join(wix, 'WixUIExtension.dll'), '-cultures:ko-kr', '-out', msi, obj]);

const manifest = {
  name: '한글 2벌식 다국어 IME (일·중·몽)',
  version,
  architecture: 'win-x64',
  installer: msi,
  installerBytes: fs.statSync(msi).size,
  sha256: digest(fs.readFileSync(msi)),
  createdAt: new Date().toISOString(),
  scope: 'per-user unsigned research release; no msiexec invoked by build tool',
  files: files.map(({ full, ...f }) => f),
};
fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ installer: msi, bytes: manifest.installerBytes, sha256: manifest.sha256 }));

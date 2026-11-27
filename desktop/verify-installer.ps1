param(
 [string]$ReleaseDir = (Join-Path $PSScriptRoot 'release'),
 [string]$EvidenceDir = (Join-Path $PSScriptRoot '..\docs\verification\windows-installer-20261027'),
 [string]$ExtractDir = (Join-Path $PSScriptRoot 'qa\msi-image-01')
)
$ErrorActionPreference='Stop'
$ReleaseDir=[IO.Path]::GetFullPath($ReleaseDir);$EvidenceDir=[IO.Path]::GetFullPath($EvidenceDir);$ExtractDir=[IO.Path]::GetFullPath($ExtractDir)
if(Test-Path $ExtractDir){throw 'Extraction directory already exists; preserve prior evidence'}
$manifest=Get-Content (Join-Path $ReleaseDir 'manifest.json') -Raw|ConvertFrom-Json
$msi=$manifest.installer
if((Get-FileHash $msi -Algorithm SHA256).Hash.ToLowerInvariant() -ne $manifest.sha256){throw 'MSI manifest hash mismatch'}
$installer=New-Object -ComObject WindowsInstaller.Installer
$db=$installer.OpenDatabase($msi,0)
function Read-Rows([string]$Sql,[string[]]$Columns){
 $view=$db.OpenView($Sql);$null=$view.Execute()
 while($record=$view.Fetch()){$row=[ordered]@{};for($i=0;$i -lt $Columns.Count;$i++){$row[$Columns[$i]]=$record.StringData($i+1)};[pscustomobject]$row}
 $null=$view.Close()
}
$properties=@(Read-Rows 'SELECT `Property`,`Value` FROM `Property`' @('name','value'))
$props=@{};foreach($item in $properties){$props[$item.name]=$item.value}
$files=@(Read-Rows 'SELECT `File`,`FileName`,`FileSize`,`Component_` FROM `File`' @('id','name','bytes','component'))
$components=@(Read-Rows 'SELECT `Component`,`Directory_` FROM `Component`' @('id','directory'))
$directories=@(Read-Rows 'SELECT `Directory`,`Directory_Parent`,`DefaultDir` FROM `Directory`' @('id','parent','name'))
$componentMap=@{};foreach($item in $components){$componentMap[$item.id]=$item.directory}
$directoryMap=@{};foreach($item in $directories){$directoryMap[$item.id]=$item}
function Relative-FilePath($FileRow){
 $parts=[Collections.Generic.List[string]]::new();$parts.Add(($FileRow.name -split '\|')[-1]);$dir=$componentMap[$FileRow.component]
 for($n=0;$dir -ne 'INSTALLFOLDER';$n++){
  if($n -gt 30 -or !$directoryMap.ContainsKey($dir)){throw 'File does not descend from INSTALLFOLDER'}
  $item=$directoryMap[$dir];$name=(($item.name -split ':')[0] -split '\|')[-1]
  if($name -ne '.'){$parts.Insert(0,$name)};$dir=$item.parent
 }
 return ($parts -join '/')
}
$fileMap=@{};foreach($item in $files){$fileMap[(Relative-FilePath $item)]=$item}
$registry=@(Read-Rows 'SELECT `Root`,`Key`,`Name`,`Value` FROM `Registry`' @('root','key','name','value'))
$shortcuts=@(Read-Rows 'SELECT `Shortcut`,`Directory_`,`Name`,`Target`,`Arguments` FROM `Shortcut`' @('id','directory','name','target','arguments'))
$remove=@(Read-Rows 'SELECT `FileName`,`DirProperty`,`InstallMode` FROM `RemoveFile`' @('name','directory','mode'))
$adminSequence=@(Read-Rows 'SELECT `Action`,`Sequence` FROM `AdminExecuteSequence`' @('action','sequence'))
$summary=$db.SummaryInformation(0)
$architecture=$summary.Property(7);$wordCount=[int]$summary.Property(15)
if($props['ALLUSERS']){throw 'Expected per-user package without ALLUSERS'}
if($architecture -notlike 'x64;*' -or ($wordCount -band 8) -ne 8){throw 'Incorrect platform or elevation requirement'}
if($files.Count -ne $manifest.files.Count -or $shortcuts.Count -ne 2){throw 'Package file/shortcut count mismatch'}
if(@($registry|Where-Object {$_.root -ne '1' -or $_.key -notlike 'Software\KeyComunicater\Desktop*'}).Count){throw 'Unexpected registry destination'}
if(@($remove|Where-Object {$_.name -or $_.mode -ne '2'}).Count){throw 'Only empty-directory removal on uninstall is permitted'}
if(@($shortcuts|Where-Object {$_.arguments -or $_.target -ne '[INSTALLFOLDER]KeyComunicater.Host.exe'}).Count){throw 'Unexpected shortcut command'}
$productStateBefore=$installer.ProductState($props['ProductCode'])
if($productStateBefore -ne -1){throw 'This package is already registered; stop to avoid affecting it'}
New-Item -ItemType Directory -Path $ExtractDir|Out-Null
$raw=Join-Path $ExtractDir 'raw';$wxs=Join-Path $ExtractDir 'decompiled.wxs'
# Pure WiX archive extraction. Never execute msiexec or install/register this product.
& 'C:\Program Files (x86)\WiX Toolset v3.14\bin\dark.exe' -nologo -x $raw $msi $wxs 2>&1|Set-Content (Join-Path $EvidenceDir 'msi-archive-extraction.log') -Encoding utf8
if($LASTEXITCODE -ne 0){throw 'MSI archive extraction failed'}
[xml]$decompiled=Get-Content $wxs -Raw
$packageRoot=Join-Path $ExtractDir 'app';New-Item -ItemType Directory $packageRoot|Out-Null
$checks=foreach($file in $manifest.files){
 if(!$fileMap.ContainsKey($file.rel)){throw "Installer path differs from manifest: $($file.rel)"}
 $id=$fileMap[$file.rel].id
 $node=$decompiled.SelectSingleNode("//*[local-name()='File' and @Id='$id']")
 if(!$node){throw "Missing decompressed MSI member: $id"}
 $source=[IO.Path]::GetFullPath($node.GetAttribute('Source'))
 if(!$source.StartsWith($raw+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Extracted source is outside QA raw directory'}
 $full=Join-Path $packageRoot $file.rel;[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($full))|Out-Null
 [IO.File]::Copy($source,$full,$false)
 $actual=(Get-FileHash $full -Algorithm SHA256).Hash.ToLowerInvariant()
 if($actual -ne $file.sha256 -or (Get-Item $full).Length -ne $file.size){throw "Extracted file differs: $($file.rel)"}
 [pscustomobject]@{file=$file.rel;sha256=$actual;matched=$true}
}
$productStateAfter=$installer.ProductState($props['ProductCode'])
if($productStateAfter -ne -1){throw 'Unexpected product registration after extraction'}
$report=[ordered]@{passed=$true;operation='WiX dark archive extraction only; no msiexec execution or product installation';installer=$msi;installerSha256=$manifest.sha256;productCode=$props['ProductCode'];version=$props['ProductVersion'];architecture=$architecture;summaryWordCount=$wordCount;allUsers=$props['ALLUSERS'];productStateBefore=$productStateBefore;productStateAfter=$productStateAfter;fileCount=$files.Count;shortcuts=$shortcuts;registry=$registry;removeFile=$remove;adminExecuteSequence=$adminSequence;extractedRoot=$packageRoot;fileChecks=@($checks)}
[IO.File]::WriteAllText((Join-Path $EvidenceDir 'msi-verification.json'),($report|ConvertTo-Json -Depth 20),[Text.UTF8Encoding]::new($false))
[pscustomobject]@{passed=$true;files=$files.Count;extractedRoot=$packageRoot;registered=$false;msiSha256=$manifest.sha256}|ConvertTo-Json

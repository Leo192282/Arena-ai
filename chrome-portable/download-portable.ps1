<#
.SYNOPSIS
  Download the latest ungoogled-chromium (portable zip, Windows) from GitHub
  and unpack it into .\app\ next to Chrome.exe, so the launcher runs fully
  portable (profile in .\User Data\).

  Why ungoogled-chromium and not Google Chrome? Google only ships Chrome as
  an installer (no official portable zip). ungoogled-chromium is Chromium
  without Google services/trackers; if you don't install Google Chrome and
  don't run this script, the launcher also works with an installed Chrome.
#>
$ErrorActionPreference = 'Stop'
$root    = $PSScriptRoot
$appDir  = Join-Path $root 'app'
$staging = Join-Path $root 'app-staging'
$zip     = Join-Path $root 'app.zip'

$arch = switch ($env:PROCESSOR_ARCHITECTURE) {
    'ARM64' { 'arm64' }
    'AMD64' { 'x64' }
    default { 'x86' }
}
Write-Host "Architecture: $arch - fetching latest portable Chromium..."

$release = Invoke-RestMethod 'https://api.github.com/repos/ungoogled-software/ungoogled-chromium-windows/releases/latest' `
    -Headers @{ 'User-Agent' = 'chrome-portable-launcher' }
$asset = $release.assets | Where-Object { $_.name -like "*_windows_$arch.zip" } | Select-Object -First 1
if (-not $asset) { throw "Asset *_windows_$arch.zip tidak ditemukan di release $($release.tag_name)." }

Write-Host "Downloading $($asset.name) ($([math]::Round($asset.size/1MB)) MB)..."
Invoke-WebRequest $asset.browser_download_url -OutFile $zip

if (Test-Path $staging) { Remove-Item $staging -Recurse -Force }
Expand-Archive $zip -DestinationPath $staging -Force

# chrome.exe may sit in a nested folder inside the zip; copy its whole
# directory (chrome.exe + DLLs + locales) flat into .\app\
$chrome = Get-ChildItem $staging -Recurse -Filter chrome.exe | Select-Object -First 1
if (-not $chrome) { throw 'chrome.exe tidak ditemukan di dalam zip.' }

if (Test-Path $appDir) { Remove-Item $appDir -Recurse -Force }
New-Item -ItemType Directory $appDir | Out-Null
Copy-Item (Join-Path $chrome.Directory.FullName '*') $appDir -Recurse -Force

Remove-Item $zip -Force
Remove-Item $staging -Recurse -Force

Write-Host ''
Write-Host 'Selesai. Chromium portable sudah di .\app\'
Write-Host 'Jalankan .\Chrome.exe - profil akan disimpan di .\User Data\ (ikut terbawa kalau folder dipindah).'

@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $node=(Get-Command node.exe -ErrorAction SilentlyContinue).Source; if (!$node){$pkg=Get-AppxPackage 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending | Select-Object -First 1; if ($pkg){$node=Join-Path $pkg.InstallLocation 'dependencies\node\bin\node.exe'}}; if (!$node -or !(Test-Path -LiteralPath $node)){throw 'Node.js 24 required. https://nodejs.org/'}; $file=Get-ChildItem -Path '.\03_*\server.cjs' | Select-Object -First 1; if(!$file){throw 'Missing server.cjs'}; if(!$env:DEEPSEEK_API_KEY){$sec=Read-Host 'DeepSeek API Key (hidden, Enter for offline)' -AsSecureString; if($sec.Length){$env:DEEPSEEK_API_KEY=[System.Net.NetworkCredential]::new('', $sec).Password.Trim()}}; Write-Host 'Open http://127.0.0.1:8765 in your browser. Ctrl+C to stop.'; & $node $file.FullName"
pause

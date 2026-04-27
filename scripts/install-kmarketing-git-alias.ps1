$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$ProfileDir = Split-Path -Parent $PROFILE

if (-not (Test-Path -LiteralPath $ProfileDir)) {
  New-Item -ItemType Directory -Path $ProfileDir | Out-Null
}

$BlockStart = "# KExport K-marketing git alias BEGIN"
$BlockEnd = "# KExport K-marketing git alias END"
$AliasBlock = @"
$BlockStart
function kgit {
  git --git-dir="$ProjectRoot\.git-kmarketing" --work-tree="$ProjectRoot" @args
}
function kstatus { kgit status @args }
function kadd { kgit add @args }
function kcommit { kgit commit @args }
function kpush { kgit push @args }
$BlockEnd
"@

$Current = if (Test-Path -LiteralPath $PROFILE) {
  Get-Content -LiteralPath $PROFILE -Raw
} else {
  ""
}

$Pattern = "(?s)\Q$BlockStart\E.*?\Q$BlockEnd\E"
$Next = if ($Current -match $Pattern) {
  $Current -replace $Pattern, [System.Text.RegularExpressions.MatchEvaluator]{ param($m) $AliasBlock }
} else {
  ($Current.TrimEnd() + [Environment]::NewLine + [Environment]::NewLine + $AliasBlock + [Environment]::NewLine)
}

Set-Content -LiteralPath $PROFILE -Value $Next -Encoding UTF8
Write-Host "Installed KExport git aliases into $PROFILE"
Write-Host "Open a new PowerShell window, then use: kgit status, kadd ., kcommit -m ""message"", kpush origin main"

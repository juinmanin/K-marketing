param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]] $GitArgs
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$GitDir = Join-Path $Root ".git-kmarketing"

if (-not (Test-Path -LiteralPath $GitDir)) {
  Write-Error "Cannot find .git-kmarketing at $GitDir"
  exit 1
}

& git --git-dir=$GitDir --work-tree=$Root @GitArgs
exit $LASTEXITCODE

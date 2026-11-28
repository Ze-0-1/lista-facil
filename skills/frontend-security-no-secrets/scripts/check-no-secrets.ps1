param(
  [string]$TargetDir = "frontend"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $TargetDir)) {
  Write-Output "OK: Directory '$TargetDir' does not exist yet."
  exit 0
}

$forbiddenFiles = @(".env", ".env.local", "cypress.env.json")
$patterns = @(
  @{ Name = "OpenAI / Stripe style secret key"; Regex = "\b(?:sk|rk)_(?:live|test|proj)?[A-Za-z0-9_-]{16,}\b" },
  @{ Name = "Google API Key"; Regex = "\bAIza[0-9A-Za-z_-]{35}\b" },
  @{ Name = "GitHub Token"; Regex = "\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b" },
  @{ Name = "AWS Access Key ID"; Regex = "\bAKIA[0-9A-Z]{16}\b" },
  @{ Name = "Hardcoded Bearer JWT"; Regex = "Bearer\s+eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+" },
  @{ Name = "Private Key Block"; Regex = "-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----" },
  @{ Name = "Hardcoded apiKey/secret/token assignment"; Regex = "(?i)\b(?:api[_-]?key|api[_-]?secret|client[_-]?secret|auth[_-]?token|access[_-]?token)\s*[:=]\s*['""`"][A-Za-z0-9_.-]{12,}['""`"]" }
)

$findings = @()
$files = Get-ChildItem -Path $TargetDir -Recurse -File -Force | Where-Object {
  $_.FullName -notmatch "\\(node_modules|\.git|dist|build|coverage)\\"
}

foreach ($file in $files) {
  if ($forbiddenFiles -contains $file.Name) {
    $findings += "$($file.FullName): Forbidden secret file present ($($file.Name))"
    continue
  }
  if ($file.Name -notmatch "\.(js|jsx|ts|tsx|mjs|cjs|json|html|css|env\.example)$") {
    continue
  }
  $content = Get-Content -Path $file.FullName -Raw -ErrorAction SilentlyContinue
  if (-not $content) { continue }
  foreach ($p in $patterns) {
    if ($content -match $p.Regex) {
      $findings += "$($file.FullName): $($p.Name)"
    }
  }
}

if ($findings.Count -gt 0) {
  Write-Error ("Potential secrets or forbidden files detected:`n" + ($findings -join "`n"))
  exit 1
}

Write-Output "OK: No hardcoded tokens or API keys found in $TargetDir"

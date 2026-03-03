param(
  [string]$BaseUrl = "https://otoden.co.jp"
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$publicRoot = Join-Path $projectRoot "public"
$otodenRoot = Join-Path $publicRoot "otoden"

New-Item -ItemType Directory -Path $publicRoot -Force | Out-Null
New-Item -ItemType Directory -Path $otodenRoot -Force | Out-Null

$pages = [ordered]@{
  home = "/"
  company = "/company/"
  work = "/work/"
  people = "/people/"
  contact = "/contact/"
  spotlight = "/spotlight/"
}

$assetRegex = [regex]"/assets/[A-Za-z0-9_\-\./%]+(?:\?[A-Za-z0-9_\-\.=:&%]+)?"
$relativeRegex = [regex]"(?:\.\./|\./)[A-Za-z0-9_\-\./%]+(?:\?[A-Za-z0-9_\-\.=:&%]+)?"

function Normalize-AssetPath {
  param([string]$Path)

  if ([string]::IsNullOrWhiteSpace($Path)) {
    return $null
  }

  $clean = $Path.Trim().Trim("'", '"')
  $clean = $clean -replace "^https?://[^/]+", ""
  if (-not $clean.StartsWith("/assets/")) {
    return $null
  }

  $q = $clean.IndexOf("?")
  if ($q -ge 0) {
    $clean = $clean.Substring(0, $q)
  }
  return $clean
}

function Extract-Assets {
  param(
    [string]$Text,
    [string]$SourcePath
  )

  $results = New-Object System.Collections.Generic.List[string]

  foreach ($m in $assetRegex.Matches($Text)) {
    $normalized = Normalize-AssetPath $m.Value
    if ($normalized) {
      [void]$results.Add($normalized)
    }
  }

  if ($SourcePath -and $SourcePath.EndsWith(".css")) {
    $baseUri = [Uri]("$BaseUrl$SourcePath")
    foreach ($m in $relativeRegex.Matches($Text)) {
      $rel = $m.Value.Trim().Trim("'", '"')
      try {
        $resolved = [Uri]::new($baseUri, $rel)
        $normalized = Normalize-AssetPath $resolved.AbsolutePath
        if ($normalized) {
          [void]$results.Add($normalized)
        }
      }
      catch {
      }
    }
  }

  return $results
}

$queue = New-Object System.Collections.Generic.Queue[string]
$queued = New-Object "System.Collections.Generic.HashSet[string]"
$visited = New-Object "System.Collections.Generic.HashSet[string]"

foreach ($name in $pages.Keys) {
  $path = $pages[$name]
  $url = "$BaseUrl$path"
  $out = Join-Path $otodenRoot "$name.html"
  $html = (Invoke-WebRequest -Uri $url -UseBasicParsing).Content
  Set-Content -Path $out -Value $html -Encoding UTF8

  foreach ($asset in (Extract-Assets -Text $html -SourcePath $path)) {
    if ($queued.Add($asset)) {
      $queue.Enqueue($asset)
    }
  }
}

while ($queue.Count -gt 0) {
  $assetPath = $queue.Dequeue()
  if (-not $visited.Add($assetPath)) {
    continue
  }

  $url = "$BaseUrl$assetPath"
  $dest = Join-Path $publicRoot ($assetPath.TrimStart("/") -replace "/", [IO.Path]::DirectorySeparatorChar)
  $destDir = Split-Path -Parent $dest
  New-Item -ItemType Directory -Path $destDir -Force | Out-Null

  Invoke-WebRequest -Uri $url -UseBasicParsing -OutFile $dest

  if ($assetPath.EndsWith(".css") -or $assetPath.EndsWith(".js")) {
    try {
      $text = Get-Content -Path $dest -Raw
      foreach ($nextAsset in (Extract-Assets -Text $text -SourcePath $assetPath)) {
        if ($queued.Add($nextAsset)) {
          $queue.Enqueue($nextAsset)
        }
      }
    }
    catch {
    }
  }
}

Write-Output ("Saved pages: {0}" -f $pages.Count)
Write-Output ("Saved assets: {0}" -f $visited.Count)

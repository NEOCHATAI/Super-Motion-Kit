<#
Fetches the third-party skills listed in skills.lock.json from their own repositories, at pinned commits,
and links them (and this kit's own skills) into <Dir>\.claude\skills. Safe to run again.

  powershell -ExecutionPolicy Bypass -File .\install-skills.ps1 -Dir D:\super-motion
Options:  -Global              also link into your user skills folder (never replaces an existing entry)
          -SkipNonCommercial   leave out repositories that have non-commercial parts
          -SkipExtras          leave out the optional style and craft libraries (group "extras" in skills.lock.json, about 600 MB)
#>
param(
    [Parameter(Mandatory = $true)][string]$Dir,
    [switch]$Global,
    [switch]$SkipNonCommercial,
    [switch]$SkipExtras
)
$ErrorActionPreference = 'Continue'
$Dir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Dir)
$lock = Get-Content -Raw -Path (Join-Path $PSScriptRoot 'skills.lock.json') | ConvertFrom-Json
$third = Join-Path $Dir 'third_party'
$skillDir = Join-Path $Dir '.claude\skills'
New-Item -ItemType Directory -Force -Path $third, $skillDir | Out-Null
$failed = @()

function Get-Head($path) {
    $h = & git -C $path rev-parse HEAD
    if ($LASTEXITCODE -ne 0) { return '' }
    return "$h".Trim()
}

function Sync-Repo($repo) {
    $path = Join-Path $third $repo.name
    if (Test-Path (Join-Path $path '.git')) {
        if ((Get-Head $path) -eq $repo.commit) { Write-Host "  ok       $($repo.name)"; return $true }
        $dirty = & git -C $path status --porcelain --untracked-files=no
        if ($dirty -and (Get-Head $path)) { Write-Warning "$($repo.name) has local changes; left as it is."; return $true }
    }
    elseif (Test-Path $path) {
        Write-Warning "$path exists but is not a git clone; left as it is."
        return $false
    }
    else {
        & git init -q $path
        & git -C $path config core.longpaths true
        & git -C $path remote add origin $repo.url
    }
    if ($repo.sparse) { & git -C $path sparse-checkout set $repo.sparse }
    Write-Host "  fetching $($repo.name) @ $($repo.commit.Substring(0,8))"
    & git -C $path fetch -q --depth 1 origin $repo.commit
    if ($LASTEXITCODE -ne 0) { return $false }
    & git -C $path checkout -q --detach FETCH_HEAD
    return ($LASTEXITCODE -eq 0)
}

function Add-Link($root, $name, $target) {
    $link = Join-Path $root $name
    if (Test-Path $link) {
        $item = Get-Item -LiteralPath $link -Force
        $current = @($item.Target)[0]
        if ($current -and ($current.TrimEnd('\') -ieq $target.TrimEnd('\'))) { return }
        Write-Warning "$link already exists; not replaced."
        return
    }
    New-Item -ItemType Junction -Path $link -Target $target | Out-Null
}

$roots = @($skillDir)
if ($Global) {
    $userSkills = Join-Path $HOME '.claude\skills'
    New-Item -ItemType Directory -Force -Path $userSkills | Out-Null
    $roots += $userSkills
}

Write-Host "Third-party skills (each keeps its own licence):"
foreach ($repo in $lock.repos) {
    if ($SkipExtras -and $repo.group -eq 'extras') { Write-Host "  skipped  $($repo.name) (optional extra)"; continue }
    if ($SkipNonCommercial -and $repo.nc) { Write-Host "  skipped  $($repo.name) (has non-commercial parts)"; continue }
    if (-not (Sync-Repo $repo)) { $failed += $repo.name; continue }
    $flag = ''
    if ($repo.nc) { $flag = '   <-- HAS NON-COMMERCIAL PARTS' }
    Write-Host "           licence: $($repo.licence)$flag"
    foreach ($skill in $repo.skills.PSObject.Properties) {
        $target = Join-Path (Join-Path $third $repo.name) ($skill.Value -replace '/', '\')
        if ($skill.Value -eq '.') { $target = Join-Path $third $repo.name }
        if (-not (Test-Path $target)) { Write-Warning "missing folder for skill $($skill.Name)"; $failed += $skill.Name; continue }
        foreach ($root in $roots) { Add-Link $root $skill.Name $target }
    }
}

Write-Host "This kit's own skills:"
$ownSkills = Join-Path $Dir 'skills'
if (-not (Test-Path $ownSkills)) { Write-Warning "No skills folder in $Dir. Run install.ps1 first (it copies the kit into the workspace)."; $ownSkills = Join-Path $PSScriptRoot 'skills' }
foreach ($own in Get-ChildItem -Directory -Path $ownSkills) {
    foreach ($root in $roots) { Add-Link $root $own.Name $own.FullName }
    Write-Host "  linked   $($own.Name)"
}

if ($failed.Count) { Write-Warning "Not installed: $($failed -join ', '). Check your connection and run this again."; exit 1 }
exit 0

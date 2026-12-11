<#
Super-Motion-Kit installer. Safe to run again. It never signs in anywhere and never accepts a licence for you.

  powershell -ExecutionPolicy Bypass -File .\install.ps1 -Dir D:\super-motion

It copies the kit into -Dir (your workspace), fetches the third-party skills at pinned commits, links all
skills into <Dir>\.claude\skills, creates a Python environment, installs the Node packages and a headless
browser, then prints what is still manual. If git, Node, ffmpeg or Python is missing it offers to run winget,
which shows each package's own agreements for YOU to accept.

Options:
  -Global              also link the skills into your user skills folder
  -SkipNonCommercial   leave out repositories that have non-commercial parts
  -SkipExtras          leave out the optional style and craft libraries (cloned read-only; about 600 MB)
  -WithProductFilm     also install the Remotion packages for styles\product-film (read Remotion's licence first)
  -SkipDeps            copy files and fetch skills only
  -SkipSkills          do not fetch third-party skills
#>
param(
    [string]$Dir,
    [switch]$Global,
    [switch]$SkipNonCommercial,
    [switch]$SkipExtras,
    [switch]$WithProductFilm,
    [switch]$SkipDeps,
    [switch]$SkipSkills
)
$ErrorActionPreference = 'Continue'
$source = $PSScriptRoot
if (-not $Dir) {
    try { $Dir = Read-Host "Install into which folder? (needs several GB free; example D:\super-motion)" } catch { $Dir = '' }
    if (-not $Dir) { Write-Host "Run again with:  -Dir <folder>"; exit 2 }
}
$Dir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Dir).TrimEnd('\')
$same = $Dir -ieq $source.TrimEnd('\')
if (-not $same -and $Dir.StartsWith($source.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) {
    Write-Host "Choose a folder outside the downloaded kit."; exit 2
}
New-Item -ItemType Directory -Force -Path $Dir | Out-Null
$todo = New-Object System.Collections.Generic.List[string]
$problems = New-Object System.Collections.Generic.List[string]

function Step($text) { Write-Host ""; Write-Host "== $text" -ForegroundColor Cyan }

# ---------------------------------------------------------------- 1. copy the kit
Step "Copying the kit into $Dir"
if ($same) { Write-Host "  installing in place" }
else {
    $skip = @('.git', '.venv', 'node_modules', 'third_party', '.cache', '.claude', 'projects', 'FINAL VIDEOS')
    $manifestPath = Join-Path $Dir '.kit-manifest.json'
    $old = @{}
    if (Test-Path $manifestPath) { (Get-Content -Raw $manifestPath | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $old[$_.Name] = $_.Value } }
    $new = @{}
    $kept = @()
    $files = Get-ChildItem -LiteralPath $source -Recurse -File -Force | Where-Object {
        $rel = $_.FullName.Substring($source.TrimEnd('\').Length + 1)
        $parts = $rel -split '\\'
        -not ($parts | Where-Object { $skip -contains $_ }) -and $rel -ne 'kit.config.json'
    }
    foreach ($f in $files) {
        $rel = $f.FullName.Substring($source.TrimEnd('\').Length + 1)
        $dest = Join-Path $Dir $rel
        $hash = (Get-FileHash -LiteralPath $f.FullName).Hash
        if (Test-Path -LiteralPath $dest) {
            $have = (Get-FileHash -LiteralPath $dest).Hash
            if ($have -ne $hash -and $have -ne $old[$rel]) { $kept += $rel; $new[$rel] = $old[$rel]; continue }
        }
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dest) | Out-Null
        Copy-Item -LiteralPath $f.FullName -Destination $dest -Force
        $new[$rel] = $hash
    }
    $new | ConvertTo-Json | Set-Content -Path $manifestPath -Encoding UTF8
    Write-Host "  $($files.Count) files"
    if ($kept.Count) { Write-Host "  kept your edited versions of: $($kept -join ', ')" }
}
New-Item -ItemType Directory -Force -Path (Join-Path $Dir 'projects'), (Join-Path $Dir 'sound\packs') | Out-Null
$config = Join-Path $Dir 'kit.config.json'
if (-not (Test-Path $config)) { Copy-Item (Join-Path $Dir 'kit.config.example.json') $config }

# ---------------------------------------------------------------- 2. system tools
Step "Checking system tools"
function Test-Tool($cmd) { return [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Offer-Winget($label, $id) {
    if (-not (Test-Tool 'winget')) { return }
    try { $answer = Read-Host "  $label is missing. Install it with winget now? (y/N)" } catch { return }
    if ($answer -match '^(y|yes)$') {
        & winget install --exact --id $id
        $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
    }
}
function Find-Python {
    if (Test-Tool 'py') {
        foreach ($v in '3.12', '3.11', '3.13') {
            $p = & py "-$v" -c "import sys; print(sys.executable)"
            if ($LASTEXITCODE -eq 0) { return "$p".Trim() }
        }
    }
    if (Test-Tool 'python') {
        $p = & python -c "import sys; print(sys.executable if (3, 10) <= sys.version_info[:2] <= (3, 13) else '')"
        if ($LASTEXITCODE -eq 0 -and $p) { return "$p".Trim() }
    }
    return ''
}

if (-not (Test-Tool 'git')) { Offer-Winget 'Git' 'Git.Git' }
if (-not (Test-Tool 'node')) { Offer-Winget 'Node.js' 'OpenJS.NodeJS.LTS' }
if (-not (Test-Tool 'ffmpeg')) { Offer-Winget 'ffmpeg' 'Gyan.FFmpeg' }
if (-not (Test-Tool 'uv') -and -not (Find-Python)) { Offer-Winget 'Python 3.12' 'Python.Python.3.12' }

$haveGit = Test-Tool 'git'
$haveNode = $false
if (Test-Tool 'node') {
    $major = [int]((& node -v) -replace '^v(\d+).*', '$1')
    $haveNode = $major -ge 22
    if (-not $haveNode) { $problems.Add("Node $major found; HyperFrames needs Node 22 or newer.") }
}
else { $problems.Add('Node.js 22+ is not on PATH (winget install OpenJS.NodeJS.LTS).') }
if (-not $haveGit) { $problems.Add('Git is not on PATH (winget install Git.Git).') }
if (-not (Test-Tool 'ffmpeg') -or -not (Test-Tool 'ffprobe')) { $problems.Add('ffmpeg and ffprobe are not on PATH (winget install Gyan.FFmpeg).') }

# ---------------------------------------------------------------- 3. skills
if (-not $SkipSkills) {
    Step "Fetching third-party skills"
    if ($haveGit) {
        $skillArgs = @{ Dir = $Dir }
        if ($Global) { $skillArgs.Global = $true }
        if ($SkipNonCommercial) { $skillArgs.SkipNonCommercial = $true }
        if ($SkipExtras) { $skillArgs.SkipExtras = $true }
        & (Join-Path $Dir 'install-skills.ps1') @skillArgs
        if ($LASTEXITCODE -ne 0) { $problems.Add('Some skills did not install. Run install.ps1 again.') }
    }
    else { $problems.Add('Skills skipped because Git is missing.') }

    # two Apache-2.0 helper files the product film needs, copied from the video-shotcraft clone
    $fixtures = Join-Path $Dir 'third_party\video-shotcraft\demos\_fixtures'
    if (Test-Path $fixtures) {
        foreach ($f in 'Motion.tsx', 'Polish.tsx') { Copy-Item (Join-Path $fixtures $f) (Join-Path $Dir "styles\product-film\src\fx\$f") -Force }
    }
    # lemo-opuscar finds its library through this variable; written only if the workspace has no settings yet
    $lemo = Join-Path $Dir 'third_party\lemo-opuscar'
    $settings = Join-Path $Dir '.claude\settings.json'
    if ((Test-Path $lemo) -and -not (Test-Path $settings)) {
        [IO.File]::WriteAllText($settings, (@{ env = @{ LEMO_OPUSCAR_HOME = ($lemo -replace '\\', '/') } } | ConvertTo-Json))
        Write-Host "  wrote .claude\settings.json (sets LEMO_OPUSCAR_HOME for this workspace)"
    }
}

# ---------------------------------------------------------------- 4. dependencies
if (-not $SkipDeps) {
    Step "Python environment"
    $venvPy = Join-Path $Dir '.venv\Scripts\python.exe'
    if (-not (Test-Path $venvPy)) {
        if (Test-Tool 'uv') { & uv venv --python 3.12 (Join-Path $Dir '.venv') }
        else {
            $py = Find-Python
            if ($py) { & $py -m venv (Join-Path $Dir '.venv') }
        }
    }
    if (Test-Path $venvPy) {
        if (Test-Tool 'uv') { & uv pip install --python $venvPy -r (Join-Path $Dir 'requirements.txt') }
        else { & $venvPy -m pip install -q -r (Join-Path $Dir 'requirements.txt') }
        if ($LASTEXITCODE -ne 0) { $problems.Add('Python packages failed to install.') }
    }
    else { $problems.Add('No usable Python (3.10 to 3.13) found.') }

    Step "Node packages and headless browser"
    if ($haveNode) {
        Push-Location $Dir
        & npm install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { $problems.Add('npm install failed.') }
        else {
            & npx playwright install chromium
            if ($LASTEXITCODE -ne 0) { $problems.Add('The headless browser did not install: npx playwright install chromium') }
            & node tools\vendor_libs.mjs
            foreach ($v in 'retro-web-desktop', 'split-flap-board', 'iso-data-map') {
                & node (Join-Path 'styles' (Join-Path $v 'vendor.mjs'))
                if ($LASTEXITCODE -ne 0) { $problems.Add("styles/$v/vendor.mjs failed (it copies GSAP or three.js into the style).") }
            }
        }
        Pop-Location
        if ($WithProductFilm) {
            Push-Location (Join-Path $Dir 'styles\product-film')
            & npm install --no-audit --no-fund
            if ($LASTEXITCODE -ne 0) { $problems.Add('Remotion packages failed to install.') }
            Pop-Location
        }
    }
    else { $problems.Add('Node packages skipped because Node 22+ is missing.') }
}

# ---------------------------------------------------------------- 5. what is left
$todo.Add('Claude Code: install it and sign in with your own account (https://claude.com/claude-code). Open it in the workspace folder.')
$todo.Add('ElevenLabs (narration): create your own account, add the ElevenLabs plugin in Claude Code (/plugin), sign in yourself. A PAID plan is needed before you publish anything: see ELEVENLABS.md.')
$todo.Add('Sound effects: download the free packs listed in sound\SOURCES.md and unzip them into sound\packs. Read each licence.')
$todo.Add('Music (optional, NVIDIA GPU with 8 GB): cd third_party\ACE-Step-1.5 ; uv sync ; uv run acestep-download ; uv run acestep-download --model acestep-5Hz-lm-0.6B --skip-main   (more than 10 GB)')
$todo.Add('Exact word timing (optional, recommended for launch and brand films): uv venv .venv-whisperx --python 3.12 ; uv pip install --python .venv-whisperx\Scripts\python.exe whisperx   (about 3 GB with PyTorch; used by skills\launch-craft).')
$todo.Add('First use also downloads: the Whisper speech model (word timings) and a cut-out model (photo styles). HyperFrames is fetched by npx the first time you render.')
$todo.Add('Local narrator (the free voice): install VoiceStudio yourself (tested: v0.5.10, https://github.com/VoiceStudio-Labs/VoiceStudio/releases/tag/v0.5.10), open its Model Catalogue and accept the model licences YOURSELF, then follow narrator\README.md (it ranks the 10 voices closest to ours for you). Some models are non-commercial: see LICENSES.md.')
if (-not $WithProductFilm) { $todo.Add('Product film (optional): read https://www.remotion.dev/license then run install.ps1 again with -WithProductFilm.') }
$todo.Add('Licences: read LICENSES.md. Some skills and models are non-commercial.')

Step "Still manual"
$i = 1
foreach ($t in $todo) { Write-Host "  [ ] $i. $t"; $i++ }
if ($problems.Count) {
    Step "Problems to fix, then run install.ps1 again"
    foreach ($p in $problems) { Write-Host "  !  $p" -ForegroundColor Yellow }
    Write-Host ""; Write-Host "Workspace: $Dir (incomplete)"
    exit 1
}
Write-Host ""; Write-Host "Done. Workspace: $Dir" -ForegroundColor Green
Write-Host "Open Claude Code in that folder and say: make my first video."
exit 0

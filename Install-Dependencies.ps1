param([switch]$Check)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$portableCandidates = @(
    (Join-Path $projectRoot '.tools\node-v24.22.3-win-x64'),
    (Join-Path $projectRoot '..\TUGAS 9\.tools\node-v24.22.3-win-x64')
)
$nodeDirectory = $portableCandidates | Where-Object { Test-Path -LiteralPath (Join-Path $_ 'node.exe') } | Select-Object -First 1

if ($nodeDirectory) {
    $nodeExecutable = Join-Path $nodeDirectory 'node.exe'
    $npmExecutable = Join-Path $nodeDirectory 'npm.cmd'
    $npxExecutable = Join-Path $nodeDirectory 'npx.cmd'
    $env:PATH = "$nodeDirectory;$env:PATH"
}
else {
    $node = Get-Command node.exe -ErrorAction SilentlyContinue
    $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    $npx = Get-Command npx.cmd -ErrorAction SilentlyContinue
    if (!$node -or !$npm -or !$npx) {
        throw 'Node.js tidak ditemukan. Pasang Node.js 22.13 atau lebih baru, lalu jalankan kembali.'
    }
    $nodeExecutable = $node.Source
    $npmExecutable = $npm.Source
    $npxExecutable = $npx.Source
}

Push-Location $projectRoot
try {
    & $nodeExecutable --version
    if (Test-Path -LiteralPath (Join-Path $projectRoot 'package-lock.json')) {
        & $npmExecutable ci
    }
    else {
        & $npmExecutable install
    }
    if ($LASTEXITCODE -ne 0) { throw "Instalasi paket gagal (kode $LASTEXITCODE)." }

    if ($Check) {
        & $npxExecutable expo install --check
        if ($LASTEXITCODE -ne 0) { throw "Pemeriksaan versi Expo gagal (kode $LASTEXITCODE)." }
        & $npmExecutable run typecheck
        if ($LASTEXITCODE -ne 0) { throw "Pemeriksaan TypeScript gagal (kode $LASTEXITCODE)." }
    }
}
finally {
    Pop-Location
}

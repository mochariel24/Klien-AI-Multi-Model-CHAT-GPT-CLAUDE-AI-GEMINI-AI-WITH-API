param(
    [switch]$Tunnel,
    [switch]$Check,
    [switch]$Login
)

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
    if (!(Test-Path -LiteralPath (Join-Path $projectRoot 'node_modules\expo'))) {
        Write-Host 'Dependensi belum tersedia. Memasang paket proyek...'
        if (Test-Path -LiteralPath (Join-Path $projectRoot 'package-lock.json')) {
            & $npmExecutable ci
        }
        else {
            & $npmExecutable install
        }
        if ($LASTEXITCODE -ne 0) { throw "Instalasi paket gagal (kode $LASTEXITCODE)." }
    }

    if ($Login) {
        & $npxExecutable expo login
        if ($LASTEXITCODE -ne 0) { throw "Login Expo gagal (kode $LASTEXITCODE)." }
        & $npxExecutable expo whoami
        if ($LASTEXITCODE -ne 0) { throw "Tidak dapat memverifikasi akun Expo (kode $LASTEXITCODE)." }
        return
    }

    if ($Check) {
        & $npxExecutable expo install --check
        if ($LASTEXITCODE -ne 0) { throw "Pemeriksaan versi Expo gagal (kode $LASTEXITCODE)." }
        & $npmExecutable run typecheck
        if ($LASTEXITCODE -ne 0) { throw "Pemeriksaan TypeScript gagal (kode $LASTEXITCODE)." }
        $git = Get-Command git.exe -ErrorAction SilentlyContinue
        if ($git) {
            & $npxExecutable expo-doctor
            if ($LASTEXITCODE -ne 0) { throw "Expo Doctor menemukan masalah (kode $LASTEXITCODE)." }
        }
        else {
            Write-Warning 'Pemeriksaan Expo Doctor dilewati karena Git CLI tidak terpasang. Aturan .expo/ sudah ada di .gitignore.'
        }
        & $npxExecutable expo export --platform android
        if ($LASTEXITCODE -ne 0) { throw "Bundling Android gagal (kode $LASTEXITCODE)." }
        return
    }

    if ($Tunnel) {
        & $npxExecutable expo start --tunnel
    }
    else {
        & $npxExecutable expo start
    }
    if ($LASTEXITCODE -ne 0) { throw "Expo gagal dijalankan (kode $LASTEXITCODE)." }
}
finally {
    Pop-Location
}

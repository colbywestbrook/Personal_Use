# Requires: PowerShell 5.1+
# Requires: rclone installed and configured with a Google Drive remote named `gdrive`
#
# How to set it up once:
# 1) Install rclone from https://rclone.org/downloads/
# 2) Run `rclone config` and create a remote named `gdrive`
# 3) Export your fitness tracker CSV from the web app once and save it as `fitness-tracker.csv`
# 4) Put this script in a folder you can schedule weekly with Windows Task Scheduler
#
# Example:
#   .\weekly-google-drive-backup.ps1 -CsvFolder "C:\Users\YourName\Downloads" -DriveRemote "gdrive:" -DriveFolder "FitnessTracker"

param(
    [string]$CsvFolder = "$env:USERPROFILE\Downloads",
    [string]$DriveRemote = "gdrive:",
    [string]$DriveFolder = "FitnessTracker",
    [switch]$InstallRclone
)

function Ensure-Rclone {
    $rclonePath = Get-Command rclone -ErrorAction SilentlyContinue
    if ($null -ne $rclonePath) {
        return
    }

    if ($InstallRclone) {
        Write-Host "Installing rclone with winget..."
        winget install --id Rclone.Rclone -e
        return
    }

    throw "rclone is not installed or not on PATH. Install it from https://rclone.org/downloads/ or rerun with -InstallRclone."
}

Ensure-Rclone

$csvFile = Get-ChildItem -Path $CsvFolder -Filter "fitness-tracker.csv" -File |
    Sort-Object LastWriteTimeUtc -Descending |
    Select-Object -First 1

if (-not $csvFile) {
    throw "No fitness-tracker.csv file was found in '$CsvFolder'. Export the file from the tracker app, then rerun this script."
}

$stagingDir = Join-Path $env:TEMP "fitness-tracker-backup"
New-Item -ItemType Directory -Force -Path $stagingDir | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$stagedFile = Join-Path $stagingDir "fitness-tracker-$timestamp.csv"
Copy-Item -Path $csvFile.FullName -Destination $stagedFile -Force

$rcloneTarget = "$DriveRemote/$DriveFolder"
Write-Host "Uploading '$stagedFile' to '$rcloneTarget'"

rclone copy "$stagedFile" "$rcloneTarget" --create-empty-src-dirs

if ($LASTEXITCODE -ne 0) {
    throw "The upload step failed. Confirm that the `gdrive` remote is configured correctly."
}

Write-Host "Backup complete. Latest copy is now in Google Drive under '$DriveFolder'."

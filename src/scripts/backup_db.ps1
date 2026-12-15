# Script sao lưu tự động CSDL MySQL DB Learning (Mục 37)
# Cách chạy: powershell -ExecutionPolicy Bypass -File scripts/backup_db.ps1
$ErrorActionPreference = "Stop"

$BackupDir = Join-Path $PSScriptRoot "..\backups"
if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir | Out-Null
}

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$OutFile = Join-Path $BackupDir "dblearning_mysql_$Timestamp.sql"

Write-Host "Dang sao luu CSDL dblearning tu container dblearning-mysql..."
docker exec dblearning-mysql mysqldump -u root -prootpassword --single-transaction --routines --triggers dblearning | Out-File -FilePath $OutFile -Encoding utf8

Write-Host "Sao luu thanh cong: $OutFile"

# Giữ tối đa 14 bản sao lưu gần nhất để tiết kiệm dung lượng ổ đĩa
Get-ChildItem -Path $BackupDir -Filter "dblearning_mysql_*.sql" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -Skip 14 |
    Remove-Item -Force

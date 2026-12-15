# Script khôi phục CSDL MySQL DB Learning từ bản sao lưu (Mục 37)
# Cách chạy: powershell -ExecutionPolicy Bypass -File scripts/restore_db.ps1 -BackupFile backups\dblearning_mysql_xxx.sql
param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile
)

$ErrorActionPreference = "Stop"
if (!(Test-Path $BackupFile)) {
    Write-Error "Khong tim thay file sao luu: $BackupFile"
    exit 1
}

Write-Host "Dang khoi phuc CSDL dblearning tu $BackupFile ..."
Get-Content -Path $BackupFile -Raw | docker exec -i dblearning-mysql mysql -u root -prootpassword dblearning
Write-Host "Khoi phuc CSDL thanh cong!"

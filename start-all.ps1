# The Fanus Restaurant — Run Backend + Frontend
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Starting The Fanus Restaurant Full-Stack System" -ForegroundColor Cyan
Write-Host " Backend:  http://localhost:8001  (FastAPI)" -ForegroundColor White
Write-Host " Frontend: http://localhost:4200  (Angular 21)" -ForegroundColor White
Write-Host " Mobile:   Open http://<your-ip>:4200 on your phone Wi-Fi" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

Set-Location "$PSScriptRoot\backend"
$python = if (Test-Path ".venv\Scripts\python.exe") { "$PWD\.venv\Scripts\python.exe" } else { "python" }
# Seeding resets the admin password, so only do it for a brand-new database.
if (-not (Test-Path "restaurant.db")) {
    $env:ADMIN_INIT_PASSWORD = Read-Host "Choose a CMS admin password (12+ characters: upper, lower, number and special character)"
    & $python seed.py
    Remove-Item Env:ADMIN_INIT_PASSWORD
}
Set-Location "$PSScriptRoot"
$backend = Start-Process -FilePath $python -ArgumentList "-m uvicorn app.main:app --host 0.0.0.0 --port 8001" -WorkingDirectory "$PSScriptRoot\backend" -PassThru
Write-Host "Backend started with Process ID $($backend.Id)" -ForegroundColor Green

Set-Location "$PSScriptRoot\frontend"
npm start

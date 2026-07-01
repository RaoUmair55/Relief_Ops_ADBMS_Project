# ============================================================
#  ReliefOps — One-click Database Setup Script (PowerShell)
#  Run this ONCE after filling in your DB_PASSWORD in backend\.env
#
#  Prerequisites:
#    * PostgreSQL 18 installed and running
#    * psql.exe in PATH  OR  the script finds it automatically
#
#  Usage:
#    cd "d:\ADBMS Project"
#    .\setup_db.ps1
# ============================================================

param(
    [string]$PgUser     = "postgres",
    [string]$PgHost     = "localhost",
    [string]$PgPort     = "5432",
    [string]$DbName     = "reliefops"
)

$psql = "C:\Program Files\PostgreSQL\18\bin\psql.exe"
if (-not (Test-Path $psql)) {
    $psql = (Get-Command psql -ErrorAction SilentlyContinue)?.Source
    if (-not $psql) { Write-Error "psql.exe not found. Add PostgreSQL bin to PATH."; exit 1 }
}

Write-Host ""
Write-Host "╔══════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   ReliefOps Database Setup           ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Host "Using psql: $psql" -ForegroundColor DarkGray
Write-Host "Connecting: $PgUser@$PgHost:$PgPort" -ForegroundColor DarkGray
Write-Host ""

# 1. Create database (ignore error if it already exists)
Write-Host "[1/4] Creating database '$DbName'..." -ForegroundColor Yellow
& $psql -U $PgUser -h $PgHost -p $PgPort -c "CREATE DATABASE $DbName;" 2>&1 | Out-Null
Write-Host "      Done." -ForegroundColor Green

# 2. Apply schema
Write-Host "[2/4] Applying schema.sql..." -ForegroundColor Yellow
& $psql -U $PgUser -h $PgHost -p $PgPort -d $DbName -f ".\database\schema.sql"
if ($LASTEXITCODE -ne 0) { Write-Error "schema.sql failed"; exit 1 }
Write-Host "      Done." -ForegroundColor Green

# 3. Apply functions, triggers, views
Write-Host "[3/4] Applying functions.sql (procedures, triggers, views)..." -ForegroundColor Yellow
& $psql -U $PgUser -h $PgHost -p $PgPort -d $DbName -f ".\database\functions.sql"
if ($LASTEXITCODE -ne 0) { Write-Error "functions.sql failed"; exit 1 }
Write-Host "      Done." -ForegroundColor Green

# 4. Seed data
Write-Host "[4/4] Loading seed data..." -ForegroundColor Yellow
& $psql -U $PgUser -h $PgHost -p $PgPort -d $DbName -f ".\database\seed.sql"
if ($LASTEXITCODE -ne 0) { Write-Error "seed.sql failed"; exit 1 }
Write-Host "      Done." -ForegroundColor Green

Write-Host ""
Write-Host "✅ Database '$DbName' is ready!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Edit backend\.env  →  set DB_PASSWORD=<your postgres password>"
Write-Host "  2. cd backend         →  npm run dev"
Write-Host "  3. cd frontend        →  npm run dev"
Write-Host "  4. Open http://localhost:5173"
Write-Host ""

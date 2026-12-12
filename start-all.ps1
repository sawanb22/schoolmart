# SchoolMart — Start All Services (dynamic free ports; safe alongside other local apps)
# Run this from the schoolmart-app root folder

$rootDir = $PSScriptRoot
Set-Location $rootDir

Write-Host "`n🚀 Starting SchoolMart Frontend + Backend on dynamic free ports..." -ForegroundColor Cyan
node scripts/dev.mjs

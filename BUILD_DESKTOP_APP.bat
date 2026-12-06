@echo off
setlocal
rem Builds the MosaLive release into dist\desktop: installer, Chrome extension zip,
rem SHA256SUMS.txt and RELEASE_NOTES.md (upload these to a GitHub release).
rem Needs Node.js 22+ and internet access the first time (Electron and electron-builder).
cd /d "%~dp0desktop"
where npm >nul 2>nul || (echo Install Node.js 22+ first: https://nodejs.org/ & pause & exit /b 1)
call npm install --no-audit --no-fund || (echo npm install failed. & pause & exit /b 1)
call npm test || (echo Tests failed; installer not built. & pause & exit /b 1)
call npm run dist || (echo Build failed. & pause & exit /b 1)
node scripts\release.js || (echo Release files failed. & pause & exit /b 1)
echo.
echo Done. Upload the files in %~dp0dist\desktop to a GitHub release.
explorer "%~dp0dist\desktop"
pause

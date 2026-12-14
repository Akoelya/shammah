@echo off
setlocal
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "%~dp0source\build.ps1"
if errorlevel 1 (
    echo.
    echo Couldn't finish the letter. Please check the message above.
    pause
    exit /b 1
)
echo.
echo Your letter is ready. Open "index.html" in this folder to try it.
pause


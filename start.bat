@echo off
setlocal

set "ROOT=%~dp0"
set "BACKEND_DIR=%ROOT%Backend"
set "FRONTEND_DIR=%ROOT%Frontend"
set "VENV_PYTHON=%BACKEND_DIR%\.venv\Scripts\python.exe"

if not exist "%VENV_PYTHON%" (
    echo [ERROR] Python virtual environment not found at:
    echo         "%VENV_PYTHON%"
    echo.
    echo Please create it inside "%BACKEND_DIR%" first:
    echo   python -m venv .venv
    echo   .venv\Scripts\pip install -r requirements.txt
    pause
    exit /b 1
)

if not exist "%FRONTEND_DIR%\package.json" (
    echo [ERROR] Frontend package.json not found at "%FRONTEND_DIR%".
    pause
    exit /b 1
)

echo Starting Portfolio AI Twin Backend on http://localhost:8000 ...
start "Portfolio AI Twin Backend" /D "%BACKEND_DIR%" cmd /k ""%VENV_PYTHON%" -m uvicorn app.main:app --reload --port 8000"

echo Starting Portfolio 3D Frontend on http://localhost:8443 ...
start "Portfolio 3D Frontend" /D "%FRONTEND_DIR%" cmd /k npm run dev

echo Waiting for servers to initialize...
timeout /t 3 /nobreak >nul

echo Opening http://localhost:8443/ in your default browser...
start "" "http://localhost:8443/"

endlocal

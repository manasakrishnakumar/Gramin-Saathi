@echo off
rem Starts Gramin Saathi: backend on port 8001 and frontend on port 8080.
rem The first start takes a minute or two while the models load.

set ROOT=%~dp0

start "Gramin Saathi backend" cmd /k "cd /d %ROOT%backend && C:\gsv\Scripts\python.exe -m uvicorn app.main:app --port 8001"
start "Gramin Saathi frontend" cmd /k "cd /d %ROOT%frontend && npm run dev"

echo.
echo Open http://localhost:8080 in your browser once both windows show they are running.
echo Backend API docs: http://127.0.0.1:8001/docs
pause

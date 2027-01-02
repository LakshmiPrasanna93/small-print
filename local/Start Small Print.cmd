@echo off
title Small Print
where node >nul 2>nul || (echo Small Print needs Node.js. Get it from https://nodejs.org & pause & exit /b 1)
node "%~dp0server.js"
pause

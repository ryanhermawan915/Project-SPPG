@echo off
rem ============================================================
rem  Menjalankan 3 server sekaligus (masing-masing di jendela sendiri):
rem    1. API Wajah (Flask, app.py)   port 5000
rem    2. API Laravel                 port 8000
rem    3. Aplikasi admin              port 5173
rem
rem  Cara pakai:
rem    - Taruh file ini di folder Project-SPPG-main
rem    - Nyalakan MySQL di XAMPP dulu
rem    - Klik dua kali file ini
rem ============================================================

set BASE=%~dp0
set PYENV=env312
set PATH=%PATH%;C:\xampp\php

start "1 - API Wajah (5000)" cmd /k "cd /d %BASE%sppg-face-recognition && call %PYENV%\Scripts\activate.bat && python app.py"

start "2 - Laravel (8000)" cmd /k "cd /d %BASE%sppg-api && php artisan serve --port=8000"

start "3 - Admin (5173)" cmd /k "cd /d %BASE%sppg-admin && npm run dev"

echo.
echo Tiga jendela sudah dibuka. Tunggu sampai semuanya siap.
echo API Wajah butuh waktu lebih lama (memuat model).
echo Setelah itu jalankan aplikasi Flutter dari terminal VS Code.
pause

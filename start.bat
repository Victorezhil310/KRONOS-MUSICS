@echo off
title KRONOS SOUND - Signature Montage Studio
cd /d "%~dp0"
echo Starting KRONOS SOUND backend on http://127.0.0.1:8000 ...
start "" http://127.0.0.1:8000
python run.py
pause

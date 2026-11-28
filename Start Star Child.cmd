@echo off
rem Starts the local server (needed for microphone and webcam, and saves the feedback log) and opens the visualiser.
cd /d "%~dp0"
start "" http://localhost:8765/
python serve.py 8765

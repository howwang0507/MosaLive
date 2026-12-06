@echo off
setlocal
rem For 4 GB GPUs (for example RTX 3050 Laptop): the translation model is not loaded at startup,
rem so speech recognition has room. Use "original only" captions; translation would spill to the CPU and time out.
set "MOSA_NMT_WARMUP=0"
call "%~dp0START_WINDOWS.bat"

@echo off
rem Runs the Instagram scheduler once. Invoked hourly by Task Scheduler.
"D:\DevTools\nodejs\node.exe" "C:\Users\rrchb\PycharmProjects\Instagram-Space\src\schedule.js" --once >> "C:\Users\rrchb\PycharmProjects\Instagram-Space\scheduler.log" 2>&1

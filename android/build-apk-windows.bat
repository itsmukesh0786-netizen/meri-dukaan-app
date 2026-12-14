@echo off
title Meri Dukaan - APK Builder
color 0A
cls
echo ======================================================================
echo          मेरी दुकान (Meri Dukaan) - Android APK Builder
echo          Package: com.meridukaan.app
echo ======================================================================
echo.
echo [1/3] Checking Gradle environment...
where gradlew.bat >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] gradlew.bat nahi mila. Please run this script from the android folder.
    pause
    exit /b 1
)

echo [2/3] Building Debug APK (assembleDebug)...
echo Please wait, this might take 1-2 minutes on first run...
echo.
call gradlew.bat assembleDebug

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ======================================================================
    echo  [सफल] APK सफलतापूर्वक बन गया है! (Build Successful)
    echo ======================================================================
    echo.
    echo APK File Path:
    echo app\build\outputs\apk\debug\app-debug.apk
    echo.
    echo Is APK ko apne Android phone me install karein!
    echo Folder khol rahe hain...
    explorer app\build\outputs\apk\debug
) else (
    echo.
    echo ======================================================================
    echo  [सूचना] Gradle Build ke liye JDK 17+ ya Android Studio zaroori hai.
    echo ======================================================================
    echo 1. Android Studio kholein (https://developer.android.com/studio)
    echo 2. "Open" par click karke yeh 'android' folder select karein.
    echo 3. Menu: Build -> Build Bundle(s) / APK(s) -> Build APK(s) par click karein.
    echo 4. Turant app-debug.apk taiyar ho jayega!
)
echo.
pause

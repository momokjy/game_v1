@echo off
rem Builds the test Android app (debug APK). Tools are expected under C:\dev\tools.
rem Set JAVA_HOME, ANDROID_HOME, GRADLE_USER_HOME or ANDROID_USER_HOME first to use other locations.
setlocal
if "%JAVA_HOME%"=="" set "JAVA_HOME=C:\dev\tools\jdk-21"
if "%ANDROID_HOME%"=="" set "ANDROID_HOME=C:\dev\tools\android-sdk"
if "%GRADLE_USER_HOME%"=="" set "GRADLE_USER_HOME=C:\dev\tools\gradle-home"
if "%ANDROID_USER_HOME%"=="" set "ANDROID_USER_HOME=C:\dev\tools\android-user"
cd /d "%~dp0"
call "%~dp0gradlew.bat" assembleDebug --no-daemon
if errorlevel 1 exit /b 1
echo.
echo APK: %~dp0app\build\outputs\apk\debug\app-debug.apk
endlocal

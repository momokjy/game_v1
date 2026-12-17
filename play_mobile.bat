@echo off
chcp 65001 >nul
echo 《홍연의 성흔: 에스텔리아 연대기》 모바일 Wi-Fi 서버를 시작합니다...
echo 같은 Wi-Fi에 연결된 스마트폰 브라우저에서 아래 '모바일 Wi-Fi 접속 주소'로 접속하세요.
echo (종료하려면 Ctrl+C를 누르세요)
echo.
node "%~dp0server.mjs"
pause

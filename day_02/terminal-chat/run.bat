@echo off
REM Скрипт запуска терминального чата с императором Палпатином (Windows)

echo 👑 Запуск терминального чата с императором Палпатином
echo ==================================================

REM Проверяем наличие Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js не найден. Установите Node.js 20+ и попробуйте снова.
    pause
    exit /b 1
)

echo ✅ Node.js найден

REM Проверяем наличие .env файла
if not exist ".env" (
    echo ⚠️  Файл .env не найден
    if exist "env.example" (
        echo 📋 Копирую env.example в .env
        copy env.example .env
        echo 📝 Отредактируйте .env файл и добавьте ваш PERPLEXITY_API_KEY
        echo    Затем запустите скрипт снова
        pause
        exit /b 1
    ) else (
        echo ❌ Файл env.example не найден
        pause
        exit /b 1
    )
)

echo ✅ Конфигурация найдена

REM Проверяем зависимости
if not exist "node_modules" (
    echo 📦 Устанавливаю зависимости...
    npm install
)

echo ✅ Зависимости установлены

REM Собираем проект
echo 🔨 Собираю проект...
npm run build

if %errorlevel% neq 0 (
    echo ❌ Ошибка сборки проекта
    pause
    exit /b 1
)

echo ✅ Проект собран

REM Запускаем приложение
echo 🚀 Запускаю приложение...
echo.

npm start

pause

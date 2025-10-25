#!/bin/bash

# Скрипт запуска терминального чата с императором Палпатином

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}👑 Запуск терминального чата с императором Палпатином${NC}"
echo "=================================================="

# Проверяем наличие Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js не найден. Установите Node.js 20+ и попробуйте снова.${NC}"
    exit 1
fi

# Проверяем версию Node.js
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    echo -e "${RED}❌ Требуется Node.js 20+. Текущая версия: $(node -v)${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js $(node -v) найден${NC}"

# Проверяем наличие .env файла
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  Файл .env не найден${NC}"
    if [ -f "env.example" ]; then
        echo -e "${YELLOW}📋 Копирую env.example в .env${NC}"
        cp env.example .env
        echo -e "${YELLOW}📝 Отредактируйте .env файл и добавьте ваш PERPLEXITY_API_KEY${NC}"
        echo -e "${YELLOW}   Затем запустите скрипт снова${NC}"
        exit 1
    else
        echo -e "${RED}❌ Файл env.example не найден${NC}"
        exit 1
    fi
fi

# Проверяем наличие PERPLEXITY_API_KEY
if ! grep -q "PERPLEXITY_API_KEY=pplx-" .env; then
    echo -e "${RED}❌ PERPLEXITY_API_KEY не настроен в .env файле${NC}"
    echo -e "${YELLOW}📝 Отредактируйте .env файл и добавьте ваш API ключ${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Конфигурация найдена${NC}"

# Проверяем зависимости
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 Устанавливаю зависимости...${NC}"
    npm install
fi

echo -e "${GREEN}✅ Зависимости установлены${NC}"

# Собираем проект
echo -e "${YELLOW}🔨 Собираю проект...${NC}"
npm run build

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Ошибка сборки проекта${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Проект собран${NC}"

# Запускаем приложение
echo -e "${BLUE}🚀 Запускаю приложение...${NC}"
echo ""

# Обработка Ctrl+C
trap 'echo -e "\n${YELLOW}👑 Император: Уходи, но помни - темная сторона силы всегда с тобой...${NC}"; exit 0' INT

# Запуск приложения
npm start

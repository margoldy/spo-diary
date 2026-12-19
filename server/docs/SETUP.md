# Запуск проекта

## Подготовка

Локальный запуск: создание базы PostgreSQL

```sql
CREATE DATABASE spo_diary_db;
```

Файл `.env` из тг размещается в `server/app/.env`. Значения `DB_*` должны соответствовать локальной БД. Для Docker ручное создание базы не требуется.

Окружение для запуска без Docker. Команды из `server`:

```powershell
py -3.12 -m venv app/.venv
app/.venv/Scripts/python.exe -m pip install -r app/requirements.txt
```

## Обновление существующей базы

После обновления `master` оставьте текущие настройки `DB_*` в `server/app/.env`. Миграция добавляет таблицы прогресса и подборок. Аккаунты, библиотека, оценки и отзывы сохраняются. Для чистой установки создайте базу по инструкции выше.

- **Локальный запуск**. Перезапустите `dev.py` из терминала. Он применит миграцию перед запуском API.
- **Отдельный запуск через Uvicorn**. Остановите API и обработчик отзывов, выполните из папки `server` команду ниже, затем запустите оба процесса снова.
- **Docker**. Выполните `docker compose --env-file app/.env up -d --build --renew-anon-volumes` из `server`. Команда обновит том зависимостей фронтенда и сохранит именованные тома PostgreSQL и обложек.

```powershell
app/.venv/Scripts/python.exe -m alembic upgrade head
```

## 1. Запуск из терминала

Бэкенд из папки `server`:

```powershell
app/.venv/Scripts/python.exe dev.py
```

`dev.py` применяет миграции, загружает каталог и запускает API с обработчиком отзывов.

Фронтенд во втором терминале из папки `client`:

```powershell
npm ci
npm run dev
```

`npm ci` нужен при первом запуске и после изменения `package-lock.json`. Сайт открывается по адресу `http://localhost:5173`. Остановка: `Ctrl+C` в каждом терминале.

## 2. Запуск через PyCharm

- Корень проекта: `проект`.
- Интерпретатор: `server/app/.venv/Scripts/python.exe`.
- Зависимости фронтенда устанавливаются так же, как при запуске из терминала.
- **Фронтенд + бэкенд** запускает оба процесса. Сайт открывается по адресу `http://localhost:5173`.
- **Бэкенд без Docker** запускает API и обработчик отзывов отдельно.

## 3. Терминал: раздельный запуск

Импорт `data/works.json` в БД, из `server`:

```powershell
app/.venv/Scripts/python.exe data/load.py
```

Скрипт применяет миграции и загружает каталог. Повторный импорт не создаёт дубли. Обложки остаются в `app/covers/catalog`.

Запуск API в том же терминале:

```powershell
app/.venv/Scripts/python.exe -m uvicorn app.main:app --reload
```

Второй терминал, директория `server`:

```powershell
app/.venv/Scripts/python.exe -m app.worker
```

Остановка: `Ctrl+C` в каждом терминале.

## 4. Docker

Docker Desktop. Команды из `server`:

```powershell
docker compose --env-file app/.env up -d --build
```

Compose создаёт отдельную БД, применяет миграции и импортирует `data/works.json`. После импорта запускаются API и обработчик отзывов.

Логи:

```powershell
docker compose --env-file app/.env logs -f api worker
```

Остановка с сохранением данных:

```powershell
docker compose --env-file app/.env down
```

## Подключение фронтенда

API: `http://127.0.0.1:8000/api/v1`. Прокси: `/api` → `http://127.0.0.1:8000`

[Контракт API](API.md).

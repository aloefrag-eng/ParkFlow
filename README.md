# ParkFlow 3.3 — REST API системы управления парковкой

Курсовой проект ПМ4, тема №30. Node.js (ES Modules), Express, PostgreSQL, Prisma ORM. Русскоязычный адаптивный интерфейс обслуживается тем же сервером. Восемь моделей: User, Vehicle, ParkingSpace, Booking, ParkingHistory, Review, SupportTicket, SupportMessage.

## Запуск Windows

1. Установить Node.js 22 LTS (https://nodejs.org/) и PostgreSQL 16 для Windows. Docker Desktop необязателен. Для локального PostgreSQL создать пользователя `parkflow`, пароль `parkflow_local` и БД `parkflow` либо изменить DATABASE_URL в `.env`.
2. Распаковать архив. Запустить `setup.bat`. Скрипт создаёт `.env`, генерирует случайный JWT_SECRET, проверяет доступность PostgreSQL, устанавливает зависимости, применяет миграции и seed, стартует сервер. Вручную смените локальный пароль администратора в `.env` **до первого seed**. Повторный seed не меняет существующий пароль.
3. Открыть http://localhost:3000. Войти как `admin@parkflow.local`, пароль из `.env` (пример `AdminLocal2026!`). Обычный пользователь создаётся через регистрацию. Для следующего запуска после запуска БД — `start.bat` (генерация клиента Prisma и применение ожидающих миграций). При обновлении из 3.0 остановите старый сервер, перенесите действующий `.env` и запустите `update.bat`: он обновит зависимости и схему без сброса базы.

Ручной запуск в PowerShell:
```powershell
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
# Вставить полученный секрет вместо заглушки JWT_SECRET в .env
# PostgreSQL должен быть запущен; Docker не требуется.
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm start
```
Для обычного PostgreSQL вместо Docker создать БД через pgAdmin / psql. Для завершения сервера Ctrl+C. `docker compose down` останавливает контейнер без удаления данных. Не выполнять `down -v`, если данные нужны.

## Запуск на Arch Linux без Docker

Инструкция для чистой установки. Если PostgreSQL уже настроен, не инициализируйте кластер повторно и не удаляйте каталог данных.

```bash
sudo pacman -Syu --needed nodejs-lts-jod npm postgresql git openssl
sudo -iu postgres initdb -D /var/lib/postgres/data --locale=C.UTF-8 -E UTF8
sudo systemctl enable --now postgresql
sudo -iu postgres psql
```

В psql (один раз; для локального компьютера):

```sql
CREATE USER parkflow WITH PASSWORD 'parkflow_local';
CREATE DATABASE parkflow OWNER parkflow;
\q
```

В каталоге проекта `bash setup.sh` создаёт `.env` со случайными JWT_SECRET и ADMIN_PASSWORD, устанавливает зависимости, применяет миграции, создаёт администратора и места, запускает тесты и сервер. Старый `.env` сохраняется. В браузере открыть http://localhost:3000. Для входа администратора посмотреть `grep '^ADMIN_EMAIL=\|^ADMIN_PASSWORD=' .env` **локально**, не публиковать. Если администратор уже создан, seed не меняет его пароль. Повторный запуск: `bash start.sh`. В отдельном терминале `npm run test:api` (на тестовой БД; создаёт записи). При смене major-версии PostgreSQL обновление существующего кластера требует отдельной миграции.

## Развёртывание на Render + Neon

1. Создать пустой репозиторий GitHub и загрузить исходники без `.env` и `node_modules`.
2. Создать проект PostgreSQL на https://console.neon.tech/ (Free). В Connect выбрать прямую строку подключения без pooling; сохранить её как DATABASE_URL, не публиковать. Сохранить параметры SSL, например `sslmode=require`.
3. В https://dashboard.render.com/ создать Web Service из репозитория, Node, Free. Root Directory — папка с package.json (пустое поле, если файл в корне). Build Command: `npm install --include=dev && npm run db:generate && npm run db:migrate && npm run db:seed`. Start Command: `npm start`.
4. В Environment задать DATABASE_URL, HOST=`0.0.0.0`, JWT_SECRET (случайный, `openssl rand -hex 48`), ADMIN_EMAIL, ADMIN_PASSWORD (уникальный сложный). PORT Render назначает автоматически. Не использовать пример пароля для публичного сайта. Seed не обновляет существующий пароль администратора. Для первой публикации нужна отдельная пустая облачная БД.
5. После успешного деплоя открыть выданный адрес `.onrender.com`, проверить `/api/parking` и вход. Бесплатный сервис засыпает при простое, первый запрос может быть медленным. Собственный домен необязателен; если уже куплен, подключить в Settings → Custom Domains и настроить DNS строго по инструкциям Render. SSL предоставляется платформой. Ссылки: https://render.com/docs/web-services, https://render.com/docs/free, https://render.com/docs/custom-domains.

Не запускать `prisma migrate reset` на рабочей базе. При размещении на хостинге с обратным прокси необходимо явно настроить доверие прокси (для Render уже учтено). Перед публикацией проверить зависимости командой `npm audit`, не применять `--force` без проверки совместимости. Хостинг и интеграционный прогон в данной среде не подтверждены.

## Архитектура
`routes → controllers → services → Prisma → PostgreSQL`. `middleware` выполняет аутентификацию, проверку роли и обработку ошибок. `config` хранит подключение и проверку секрета. `public` — HTML/CSS/JS. `prisma/migrations` — версия структуры БД, `seed.js` — 24 места и локальный администратор.

## ER-диаграмма
![ER-диаграмма с PK/FK и кратностями](docs/er.png)

User 1:N Review; ParkingSpace 1:N Review; User 1:N SupportTicket; SupportTicket 1:N SupportMessage; User 1:N SupportMessage. User 1:N Vehicle; User 1:N Booking; Vehicle 1:N Booking; ParkingSpace 1:N Booking; Booking 1:0..1 ParkingHistory. Удаление записей, на которые ссылаются бронирования, запрещено. Длительность вычисляется по фактическим отметкам времени. Активная парковка блокирует новые брони до выезда; пересечение периодов RESERVED проверяется транзакцией Serializable с повтором при P2034. Занятость не является сохраняемым флагом: рассчитывается на сервере.

## Матрица доступа
| Операция | guest | user | admin |
|---|---|---|---|
| Регистрация / вход / просмотр мест | Да | Да | Да |
| /auth/me | Нет | Да | Да |
| Создание, изменение, удаление мест | Нет | Нет | Да |
| Автомобили | Нет | Свои | Все (создание своего) |
| Брони | Нет | Свои | Все (создание для своего авто) |
| Въезд/выезд | Нет | Нет | Да |
| История | Нет | Своя | Вся |
| Список пользователей | Нет | Нет | Да |
| Изменение профиля | Нет | Свой | Свой |
| Чтение отзывов | Да | Да | Да |
| Отзыв после завершения парковки | Нет | Свой | Свой |
| Поддержка | Нет | Свои обращения | Все обращения |

## Документация API
Базовый URL `http://localhost:3000/api`. Все ответы JSON. Для JSON-тела `Content-Type: application/json`. Для защищённых маршрутов `Authorization: Bearer <accessToken>`. В `:id` передать положительное целое число. Для GET/DELETE тело отсутствует. Время передаётся в ISO 8601 с часовым поясом. Примеры ниже иллюстративные: реальные ID, время и токены берутся из ответов; для брони выбирать будущий период. Все маршруты также могут вернуть 500 при ошибке сервера. Ошибки имеют общий формат:
```json
{"error":{"status":409,"message":"Место или автомобиль уже забронированы"}}
```

### POST `/api/auth/register`
Регистрация; только роль user. Доступ: **guest**. Заголовки: JWT не требуется; Content-Type: application/json.

Параметры: Других параметров URL нет.

Request Body:
```json
{
  "name": "Водитель",
  "email": "driver@example.test",
  "password": "LocalTest123!"
}
```

Response Body (201):
```json
{
  "user": {
    "id": 2,
    "email": "driver@example.test",
    "name": "Водитель",
    "role": "user",
    "createdAt": "2026-11-28T08:00:00.000Z"
  },
  "accessToken": "<accessToken>"
}
```
Типичные ошибки: 400, 409, 429.

### POST `/api/auth/login`
Вход и выдача JWT. Доступ: **guest**. Заголовки: JWT не требуется; Content-Type: application/json.

Параметры: Других параметров URL нет.

Request Body:
```json
{
  "email": "driver@example.test",
  "password": "LocalTest123!"
}
```

Response Body (200):
```json
{
  "user": {
    "id": 2,
    "email": "driver@example.test",
    "name": "Водитель",
    "role": "user",
    "createdAt": "2026-11-28T08:00:00.000Z"
  },
  "accessToken": "<accessToken>"
}
```
Типичные ошибки: 400, 401, 429.

### GET `/api/auth/me`
Текущий пользователь. Доступ: **user/admin**. Заголовки: Authorization: Bearer <accessToken>; тело отсутствует.

Параметры: Других параметров URL нет.

Request Body: отсутствует.

Response Body (200):
```json
{
  "id": 2,
  "email": "driver@example.test",
  "name": "Водитель",
  "role": "user",
  "createdAt": "2026-11-28T08:00:00.000Z"
}
```
Типичные ошибки: 401.

### GET `/api/parking`
Список мест, доступность в периоде. Доступ: **guest**. Заголовки: JWT не требуется; тело отсутствует.

Параметры: Необязательные `startTime` и `endTime` (оба вместе), иначе текущее время.

Request Body: отсутствует.

Response Body (200):
```json
[
  {
    "id": 1,
    "number": "A-01",
    "zone": "A",
    "type": "STANDARD",
    "enabled": true,
    "status": "AVAILABLE"
  }
]
```
Типичные ошибки: 400.

### GET `/api/parking/:id`
Место по ID. Доступ: **guest**. Заголовки: JWT не требуется; тело отсутствует.

Параметры: `id` — ID записи. Необязательные `startTime` и `endTime` (оба вместе), иначе текущее время.

Request Body: отсутствует.

Response Body (200):
```json
{
  "id": 1,
  "number": "A-01",
  "zone": "A",
  "type": "STANDARD",
  "enabled": true,
  "status": "AVAILABLE"
}
```
Типичные ошибки: 400, 404.

### POST `/api/parking`
Создание места. Доступ: **admin**. Заголовки: Authorization: Bearer <accessToken>; Content-Type: application/json.

Параметры: Других параметров URL нет.

Request Body:
```json
{
  "number": "T-01",
  "zone": "T",
  "type": "STANDARD",
  "enabled": true
}
```

Response Body (201):
```json
{
  "id": 1,
  "number": "A-01",
  "zone": "A",
  "type": "STANDARD",
  "enabled": true
}
```
Типичные ошибки: 400, 401, 403, 409.

### PATCH `/api/parking/:id`
Изменение места. Доступ: **admin**. Заголовки: Authorization: Bearer <accessToken>; Content-Type: application/json.

Параметры: `id` — ID записи. Других параметров URL нет.

Request Body:
```json
{
  "type": "EV"
}
```

Response Body (200):
```json
{
  "id": 1,
  "number": "A-01",
  "zone": "A",
  "type": "EV",
  "enabled": true
}
```
Типичные ошибки: 400, 401, 403, 404, 409.

### DELETE `/api/parking/:id`
Удаление места без связанных броней. Доступ: **admin**. Заголовки: Authorization: Bearer <accessToken>; тело отсутствует.

Параметры: `id` — ID записи. Других параметров URL нет.

Request Body: отсутствует.

Response Body (200):
```json
{
  "deleted": true
}
```
Типичные ошибки: 400, 401, 403, 404, 409.

### GET `/api/vehicles`
Свои автомобили; админ видит все. Доступ: **user/admin**. Заголовки: Authorization: Bearer <accessToken>; тело отсутствует.

Параметры: Других параметров URL нет.

Request Body: отсутствует.

Response Body (200):
```json
[
  {
    "id": 1,
    "userId": 2,
    "plateNumber": "777ABC02",
    "brand": "Kia",
    "model": "K5"
  }
]
```
Типичные ошибки: 401.

### POST `/api/vehicles`
Добавление своего авто. Необязательное поле `photo` — JPEG Data URL до 300 КБ после сжатия, либо `null`. Доступ: **user/admin**. Заголовки: Authorization: Bearer <accessToken>; Content-Type: application/json.

Параметры: Других параметров URL нет.

Request Body:
```json
{
  "plateNumber": "777ABC02",
  "brand": "Kia",
  "model": "K5"
}
```

Response Body (201):
```json
{
  "id": 1,
  "userId": 2,
  "plateNumber": "777ABC02",
  "brand": "Kia",
  "model": "K5"
}
```
Типичные ошибки: 400, 401, 409.

### PATCH `/api/vehicles/:id`
Редактирование автомобиля. Поле `photo` можно изменить или удалить (`null`); при отсутствии поля фотография сохраняется. Доступ: **user/admin**. Заголовки: Authorization: Bearer <accessToken>; Content-Type: application/json.

Параметры: `id` — ID записи. Других параметров URL нет.

Request Body:
```json
{
  "model": "Rio"
}
```

Response Body (200):
```json
{
  "id": 1,
  "userId": 2,
  "plateNumber": "777ABC02",
  "brand": "Kia",
  "model": "Rio"
}
```
Типичные ошибки: 400, 401, 404, 409.

### DELETE `/api/vehicles/:id`
Удаление автомобиля без истории. Доступ: **user/admin**. Заголовки: Authorization: Bearer <accessToken>; тело отсутствует.

Параметры: `id` — ID записи. Других параметров URL нет.

Request Body: отсутствует.

Response Body (200):
```json
{
  "deleted": true
}
```
Типичные ошибки: 400, 401, 404, 409.

### GET `/api/bookings`
Свои брони или все для admin. Доступ: **user/admin**. Заголовки: Authorization: Bearer <accessToken>; тело отсутствует.

Параметры: Других параметров URL нет.

Request Body: отсутствует.

Response Body (200):
```json
[
  {
    "id": 1,
    "userId": 2,
    "vehicleId": 1,
    "parkingSpaceId": 1,
    "startTime": "2026-12-01T08:00:00.000Z",
    "endTime": "2026-12-01T10:00:00.000Z",
    "status": "RESERVED",
    "createdAt": "2026-11-28T08:00:00.000Z",
    "vehicle": {
      "id": 1,
      "userId": 2,
      "plateNumber": "777ABC02",
      "brand": "Kia",
      "model": "K5"
    },
    "parkingSpace": {
      "id": 1,
      "number": "A-01",
      "zone": "A",
      "type": "STANDARD",
      "enabled": true
    },
    "history": null
  }
]
```
Типичные ошибки: 401.

### POST `/api/bookings`
Создание брони. Доступ: **user/admin**. Заголовки: Authorization: Bearer <accessToken>; Content-Type: application/json.

Параметры: Других параметров URL нет.

Request Body:
```json
{
  "vehicleId": 1,
  "parkingSpaceId": 1,
  "startTime": "2026-12-01T08:00:00.000Z",
  "endTime": "2026-12-01T10:00:00.000Z"
}
```

Response Body (201):
```json
{
  "id": 1,
  "userId": 2,
  "vehicleId": 1,
  "parkingSpaceId": 1,
  "startTime": "2026-12-01T08:00:00.000Z",
  "endTime": "2026-12-01T10:00:00.000Z",
  "status": "RESERVED",
  "createdAt": "2026-11-28T08:00:00.000Z",
  "vehicle": {
    "id": 1,
    "userId": 2,
    "plateNumber": "777ABC02",
    "brand": "Kia",
    "model": "K5"
  },
  "parkingSpace": {
    "id": 1,
    "number": "A-01",
    "zone": "A",
    "type": "STANDARD",
    "enabled": true
  },
  "history": null
}
```
Типичные ошибки: 400, 401, 404, 409.

### PATCH `/api/bookings/:id/cancel`
Отмена RESERVED. Доступ: **user/admin**. Заголовки: Authorization: Bearer <accessToken>; Content-Type: application/json.

Параметры: `id` — ID записи. Других параметров URL нет.

Request Body:
```json
{}
```

Response Body (200):
```json
{
  "id": 1,
  "userId": 2,
  "vehicleId": 1,
  "parkingSpaceId": 1,
  "startTime": "2026-12-01T08:00:00.000Z",
  "endTime": "2026-12-01T10:00:00.000Z",
  "status": "CANCELLED",
  "createdAt": "2026-11-28T08:00:00.000Z",
  "vehicle": {
    "id": 1,
    "userId": 2,
    "plateNumber": "777ABC02",
    "brand": "Kia",
    "model": "K5"
  },
  "parkingSpace": {
    "id": 1,
    "number": "A-01",
    "zone": "A",
    "type": "STANDARD",
    "enabled": true
  },
  "history": null
}
```
Типичные ошибки: 400, 401, 404, 409.

### PATCH `/api/bookings/:id/check-in`
Въезд в период брони. Доступ: **admin**. Заголовки: Authorization: Bearer <accessToken>; Content-Type: application/json.

Параметры: `id` — ID записи. Других параметров URL нет.

Request Body:
```json
{}
```

Response Body (200):
```json
{
  "id": 1,
  "userId": 2,
  "vehicleId": 1,
  "parkingSpaceId": 1,
  "startTime": "2026-12-01T08:00:00.000Z",
  "endTime": "2026-12-01T10:00:00.000Z",
  "status": "ACTIVE",
  "createdAt": "2026-11-28T08:00:00.000Z",
  "vehicle": {
    "id": 1,
    "userId": 2,
    "plateNumber": "777ABC02",
    "brand": "Kia",
    "model": "K5"
  },
  "parkingSpace": {
    "id": 1,
    "number": "A-01",
    "zone": "A",
    "type": "STANDARD",
    "enabled": true
  },
  "history": {
    "id": 1,
    "bookingId": 1,
    "entryTime": "2026-12-01T08:01:00.000Z",
    "exitTime": null
  }
}
```
Типичные ошибки: 400, 401, 403, 404, 409.

### PATCH `/api/bookings/:id/check-out`
Выезд после въезда. Доступ: **admin**. Заголовки: Authorization: Bearer <accessToken>; Content-Type: application/json.

Параметры: `id` — ID записи. Других параметров URL нет.

Request Body:
```json
{}
```

Response Body (200):
```json
{
  "id": 1,
  "userId": 2,
  "vehicleId": 1,
  "parkingSpaceId": 1,
  "startTime": "2026-12-01T08:00:00.000Z",
  "endTime": "2026-12-01T10:00:00.000Z",
  "status": "COMPLETED",
  "createdAt": "2026-11-28T08:00:00.000Z",
  "vehicle": {
    "id": 1,
    "userId": 2,
    "plateNumber": "777ABC02",
    "brand": "Kia",
    "model": "K5"
  },
  "parkingSpace": {
    "id": 1,
    "number": "A-01",
    "zone": "A",
    "type": "STANDARD",
    "enabled": true
  },
  "history": {
    "id": 1,
    "bookingId": 1,
    "entryTime": "2026-12-01T08:01:00.000Z",
    "exitTime": "2026-12-01T09:00:00.000Z"
  }
}
```
Типичные ошибки: 400, 401, 403, 404, 409.

### GET `/api/history`
История использования с длительностью. Доступ: **user/admin**. Заголовки: Authorization: Bearer <accessToken>; тело отсутствует.

Параметры: Других параметров URL нет.

Request Body: отсутствует.

Response Body (200):
```json
[
  {
    "id": 1,
    "bookingId": 1,
    "entryTime": "2026-12-01T08:01:00.000Z",
    "exitTime": "2026-12-01T09:00:00.000Z",
    "durationMinutes": 59,
    "booking": {
      "id": 1,
      "userId": 2,
      "vehicleId": 1,
      "parkingSpaceId": 1,
      "startTime": "2026-12-01T08:00:00.000Z",
      "endTime": "2026-12-01T10:00:00.000Z",
      "status": "COMPLETED",
      "createdAt": "2026-11-28T08:00:00.000Z",
      "vehicle": {
        "id": 1,
        "userId": 2,
        "plateNumber": "777ABC02",
        "brand": "Kia",
        "model": "K5"
      },
      "parkingSpace": {
        "id": 1,
        "number": "A-01",
        "zone": "A",
        "type": "STANDARD",
        "enabled": true
      }
    }
  }
]
```
Типичные ошибки: 401.

### GET `/api/users`
Безопасный список пользователей. Доступ: **admin**. Заголовки: Authorization: Bearer <accessToken>; тело отсутствует.

Параметры: Других параметров URL нет.

Request Body: отсутствует.

Response Body (200):
```json
[
  {
    "id": 2,
    "email": "driver@example.test",
    "name": "Водитель",
    "role": "user",
    "createdAt": "2026-11-28T08:00:00.000Z"
  }
]
```
Типичные ошибки: 401, 403.

## Проверка и защита
- `npm test` — модульные тесты паролей и валидации (повторная проверка 07.12.2026: 9/9).
- `npm run test:api` — интеграционный тест на запущенном сервере и тестовой БД; создаёт записи с уникальными номерами и оставляет историю для проверки. Выполнять на учебной БД. В среде подготовки не запускался: npm registry и PostgreSQL недоступны.
- Импортировать `docs/ParkFlow.postman_collection.json` в Postman. Запросы расположены по маршрутам; выбрать реальные ID и актуальное время. Регистрация и вход сохраняют токен в переменную коллекции. Вход администратора отдельным запросом; пароль взять из локального .env.
- В браузере с тестовыми ответами проверены выбор места, навигация, окно редактирования, отсутствие горизонтальной прокрутки на 390px. `docs/preview-*.png` — снимки реального интерфейса с подставными данными, не доказательство работы API.
- Для GitHub: `git init`, `git add .`, `git commit -m "ParkFlow initial version"`; создать пустой репозиторий, затем `git remote add origin <URL>`, `git branch -M main`, `git push -u origin main`. Проверьте, что `.env` отсутствует в `git status`. Ссылка на репозиторий добавляется студентом.

## Ограничения
Учебный локальный проект: нет оплаты, распознавания номеров, датчиков и внешнего деплоя. Просроченная бронь не блокирует будущие периоды, но остаётся RESERVED до отмены; фактический въезд только в интервале брони. История не удаляется через API. Авторизация хранит JWT в sessionStorage (2 часа); для публичного развёртывания необходим HTTPS, секреты и отдельная настройка безопасности. Не используйте демонстрационные пароли в интернете.


## ParkFlow 3.1 — обновление

Если предыдущая версия уже установлена, скопируйте её `.env` в новую папку (не публикуйте файл). Запустите `setup.bat`: миграция добавляет таблицы и поле аватара, не удаляя старые данные. PostgreSQL должен быть запущен. При ошибке P1001 откройте `services.msc` и запустите службу PostgreSQL, проверьте порт и DATABASE_URL. Для новой установки выполните в SQL Shell под postgres:

```sql
CREATE USER parkflow WITH PASSWORD 'parkflow_local';
CREATE DATABASE parkflow OWNER parkflow;
```

Веб-интерфейс: главная, карта, автомобили, бронирования, история, профиль, отзывы, поддержка. Администратор видит все обращения и может отвечать. Фото профиля необязательно; браузер сжимает JPG/PNG/WebP в JPEG 256×256, сервер принимает до 200 КБ. В ответах регистрации и входа добавлено поле `avatar` (null или JPEG data URL), в регистрации оно также допускается как необязательное поле. Публичные отзывы не содержат email. Одна оценка от пользователя на место, доступна после завершённой парковки. Дополнительные сущности — Review, SupportTicket, SupportMessage; согласуйте расширение первоначальной модели из пяти таблиц с преподавателем.

### Дополнительные маршруты

Все маршруты используют JSON; защищённые — `Authorization: Bearer <accessToken>`. Общие ошибки: 400 неверные данные, 401 отсутствует/истёк JWT, 404 нет ресурса или он не принадлежит пользователю, 409 конфликт состояния, 500 ошибка сервера. `:id` — целое положительное число. Запросы GET/DELETE без тела.

| Метод и URL | Доступ и назначение | Пример тела | Ответ и статус | Особые ошибки |
|---|---|---|---|---|
| PATCH /api/auth/me | user/admin, свой профиль | `{"name":"Иван","avatar":null}` | 200, User без passwordHash | 400 |
| GET /api/parking/:id/reviews | публичный список отзывов | — | 200, `{"items":[],"average":null,"count":0}` (до 100 последних отзывов, среднее по всем) | 404 |
| PUT /api/parking/:id/reviews | user/admin, только после своего завершённого бронирования | `{"rating":5,"comment":"Удобное место"}` | 200, Review (создан или обновлён) | 403 без завершённой парковки |
| DELETE /api/parking/:id/reviews | user/admin, свой отзыв | — | 200, `{"deleted":true}` | 404 |
| GET /api/support | user свои обращения, admin все | — | 200, массив обращений с пользователем и числом сообщений (до 200) | 401 |
| POST /api/support | user/admin, новое обращение | `{"subject":"Вопрос","body":"Нужна помощь"}` | 201, обращение с сообщениями | 400 |
| GET /api/support/:id | владелец/admin, переписка | — | 200, обращение с messages | 404 |
| POST /api/support/:id/messages | владелец/admin, ответ | `{"body":"Спасибо!"}` | 200, обновлённое обращение с messages | 409 закрыто |
| PATCH /api/support/:id | владелец/admin, закрыть или открыть | `{"status":"CLOSED"}` | 200, обновлённое обращение | 400, 404 |

Пример Review: `{"id":1,"userId":2,"parkingSpaceId":3,"rating":5,"comment":"Удобное место","createdAt":"2026-12-03T10:00:00.000Z","updatedAt":"2026-12-03T10:00:00.000Z"}`. В GET у каждого отзыва дополнительно `user: {id,name}`. Пример обращения: `{"id":1,"userId":2,"subject":"Вопрос","status":"OPEN","createdAt":"2026-12-03T10:00:00.000Z","updatedAt":"2026-12-03T10:00:00.000Z","user":{"id":2,"name":"Иван","role":"user"},"messages":[{"id":1,"ticketId":1,"authorId":2,"body":"Нужна помощь","createdAt":"2026-12-03T10:00:00.000Z","author":{"id":2,"name":"Иван","role":"user"}}]}`. Список обращений возвращает те же поля без messages, вместо них `_count: {messages:1}`.

Проверка: `npm test` для модульных тестов; `npm run test:api` при запущенном сервере и БД (создаёт тестовые записи). Повторная модульная проверка: 9/9. Интеграционные тесты требуют запущенной PostgreSQL.

## ParkFlow 3.1: фотографии и вход

- В карточке автомобиля можно выбрать JPG/PNG/WebP до 10 МБ; браузер уменьшает изображение до 1024 px и сжимает его до JPEG (не более 300 КБ). В PostgreSQL поле `Vehicle.photo` хранит Data URL; POST/PATCH `/api/vehicles` принимают `photo`, GET возвращает его. Для удаления передайте `{"photo":null}`.
- Гость при открытии профиля, автомобилей, истории, бронирований, поддержки получает окно входа; после входа сохраняется текущий раздел.
- Если появляется сообщение DB_SCHEMA, остановите старый сервер, запустите `update.bat`. Если PostgreSQL недоступен, проверьте службу Windows и DATABASE_URL. При повторной ошибке пришлите строку `[API]` и код из консоли сервера; не отправляйте пароль или JWT. Не используйте `prisma migrate reset` для рабочей базы.
- Проверки: `npm test` (валидация фото и обработка ошибок); `npm run test:api` после запуска локального PostgreSQL (CRUD, права, фото, отзывы, поддержка).


## Версия 3.2

Обновлён внешний вид всех разделов, главная и окно входа. Учебные подписи удалены из интерфейса. API и миграции не изменены. Для обновления перенесите свой `.env` и запустите `update.bat`. Скриншоты интерфейса в `docs/preview-*.png` сделаны на тестовых ответах API; они не подтверждают интеграционную проверку PostgreSQL.

## Обновление 3.3

Обновлены визуальные стили главной, загрузка страниц и обратная связь при сохранении. Машина в загрузчике движется до получения ответа; процент выполнения не имитируется. Интерфейс сохраняет все маршруты и данные 3.2. Для обновления перенесите существующий `.env` и выполните `update.bat`. Docker не требуется при установленном локальном PostgreSQL.

# EasyFinta

Учебный fullstack-проект: сервис по продаже винтажной мебели.

## Стек

- Frontend: HTML5, CSS3, JavaScript (vanilla)
- Backend: Node.js + Express
- База данных: JSON-файлы (`db/*.json`)

## Текущее состояние проекта

- Каталог товаров с поиском
- Карточка товара:
  - слайдер фото (кнопки + миниатюры),
  - добавление в корзину,
  - повторный клик по кнопке `Товар добавлен` ведет в корзину
- Скидки:
  - поддержка `oldPrice`,
  - отображение старой цены и процента скидки
- Корзина:
  - у гостя хранится в `localStorage`,
  - у авторизованного пользователя хранится в `db/carts.json`,
  - при входе гостевая корзина синхронизируется с серверной,
  - количество товара фиксировано (1 шт. на позицию), в корзине доступно удаление позиции
- Авторизация и регистрация
- Профиль:
  - редактирование имени,
  - просмотр заказов,
  - кнопка `Заказ получен` для статуса `готов к выдаче` с переводом в `завершен`
- Админ-панель:
  - создание, редактирование, удаление товара,
  - редактирование заказа (статусы),
  - просмотр пользователей,
  - загрузка до 8 изображений с сжатием (`sharp`),
  - в редакторе товара можно удалять старые фото,
  - новые фото в превью помечаются `NEW`

## Роли

- Гость
- Пользователь
- Администратор (`isAdmin: true`)

## Статусы заказов

- `создано`
- `в сборке`
- `в пути`
- `готов к выдаче`
- `завершен`

## Структура проекта

```text
EasyFinta/
  client/
    assets/
    css/
    js/
    pages/
    index.html
  server/
    middleware/
    routes/
    uploads/
    utils/
    index.js
  db/
    users.json
    products.json
    carts.json
    orders.json
```

## Быстрый старт

1. Установить зависимости:

```bash
npm install
```

2. Создать `.env` на основе `.env.example`:

```env
PORT=3000
JWT_SECRET=easyfinta-secret
```

3. Запустить проект:

```bash
npm run dev
```

или

```bash
npm start
```

4. Открыть в браузере:

`http://localhost:3000`

## Тестовые аккаунты

- `admin@easyfinta.local` / `admin123`
- `test@test.com` / `test123`

## API

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Users

- `GET /api/users/profile`
- `PUT /api/users/profile`

### Products

- `GET /api/products`
- `GET /api/products/:id`

### Cart

- `GET /api/cart`
- `POST /api/cart/sync`
- `POST /api/cart/items`
- `PUT /api/cart/items/:productId` (эндпоинт доступен, но в текущем UI не используется)
- `DELETE /api/cart/items/:productId`

### Orders

- `POST /api/orders`
- `GET /api/orders/my`
- `PUT /api/orders/:id/complete`

### Admin

- `GET /api/admin/users`
- `GET /api/admin/orders`
- `PUT /api/admin/orders/:id/status`
- `POST /api/admin/products`
- `PUT /api/admin/products/:id`
- `DELETE /api/admin/products/:id`

## Учебные заметки

- Проект намеренно сделан простым и читаемым (junior-friendly).
- База на JSON подходит для учебной среды, но не для production.
- В seed-данных есть plain-пароли (для удобства проверки). В реальном проекте пароли должны храниться только в хешированном виде.

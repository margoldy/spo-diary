# client/Dockerfile
FROM node:20-alpine

WORKDIR /app

# Копируем package.json и ставим зависимости
COPY package*.json ./
RUN npm install

# Копируем весь код
COPY . .

# Открываем порт Vite
EXPOSE 5173

# Запускаем с флагом --host, чтобы Vite был доступен извне контейнера
CMD ["npm", "run", "dev", "--", "--host"]
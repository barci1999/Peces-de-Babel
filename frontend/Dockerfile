FROM node:22-alpine

WORKDIR /app

# Instala las dependencias usando lockfile si existe (reproducible entre compañeros)
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copia el código del frontend (en docker-compose se monta por volumen en dev)
COPY . .

EXPOSE 5173

# --host 0.0.0.0 expone Vite hacia fuera del contenedor
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
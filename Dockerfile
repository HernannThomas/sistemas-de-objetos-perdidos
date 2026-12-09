# Imagen oficial ligera de Node.js 22 LTS
FROM node:22-alpine

WORKDIR /app

# Instalar dependencias primero para aprovechar la caché de capas de Docker
COPY package.json package-lock.json ./
RUN npm ci

# Copiar el código fuente, configuración Vite y carpeta database
COPY . .

# Exponer el puerto de la aplicación y API REST (/api/v1)
EXPOSE 5173

# Iniciar servidor Vite + Middleware API REST escuchando en todas las interfaces del contenedor
CMD ["npx", "vite", "--host", "0.0.0.0", "--port", "5173"]

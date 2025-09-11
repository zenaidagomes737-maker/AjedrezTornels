# 🚀 INSTRUCCIONES PARA EJECUTAR LA VERSIÓN COMPLETA

## ⚡ Método Rápido (Recomendado)

### 1. Instalar Node.js
- Ve a [nodejs.org](https://nodejs.org)
- Descarga la versión **LTS** (Long Term Support)
- Instala siguiendo el asistente

### 2. Ejecutar con archivos .bat (Windows)
He creado archivos automáticos para ti:

**Terminal 1 - Backend:**
- Haz doble clic en `start-backend.bat`
- Espera a que diga "Server running on port 5000"

**Terminal 2 - Frontend:**
- Haz doble clic en `start-frontend.bat`  
- Espera a que se abra automáticamente en el navegador

## 🔧 Método Manual

### Backend (Terminal 1)
```bash
cd C:\Users\herna\CascadeProjects\ajedrez-online\backend
npm install
npm start
```

### Frontend (Terminal 2)
```bash
cd C:\Users\herna\CascadeProjects\ajedrez-online\frontend
npm install
npm start
```

## 🌐 URLs de Acceso

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000

## ✨ Funcionalidades de la Versión Completa

### 🎮 Juego Online
- Crear salas de juego
- Invitar jugadores con código de sala
- Movimientos en tiempo real con Socket.io
- Sincronización automática entre jugadores

### 🤖 Juego contra IA
- IA con movimientos válidos aleatorios
- Respuesta inmediata de la computadora
- Detección de jaque mate y empate

### 👥 Sistema de Usuarios
- Login simple con nombre de usuario
- Lista de usuarios conectados en tiempo real
- Sistema de invitaciones a partidas
- Perfiles con rating básico

### 🏆 Torneos
- Crear torneos personalizados
- Registro de jugadores
- Emparejamientos manuales automáticos
- Sistema de rondas
- Registro de resultados (1-0, 0-1, 1/2-1/2)
- Tabla de posiciones

### ♟️ Motor de Ajedrez
- Validación completa de movimientos legales
- Detección de jaque, jaque mate y empate
- Promoción de peones
- Notación algebraica
- Historial de movimientos

## 🎨 Interfaz de Usuario
- Diseño moderno con Tailwind CSS
- Responsive para móviles y desktop
- Animaciones suaves
- Feedback visual para movimientos
- Estados de carga y error

## 🔍 Solución de Problemas

### Error: "npm no se reconoce"
- Node.js no está instalado correctamente
- Reinicia la terminal después de instalar Node.js
- Verifica con: `node --version`

### Error: "Puerto en uso"
- Cierra otras aplicaciones que usen los puertos 3000 o 5000
- O cambia los puertos en los archivos de configuración

### Error: "Cannot connect to server"
- Asegúrate de que el backend esté ejecutándose primero
- Verifica que no haya firewall bloqueando los puertos

## 📱 Alternativa: Replit (Sin instalación)

1. Ve a [replit.com](https://replit.com)
2. Crea cuenta gratuita
3. Crea nuevo Repl de Node.js
4. Sube la carpeta `ajedrez-online` completa
5. Configura el comando de ejecución:
   ```bash
   cd backend && npm install && npm start
   ```
6. En otra pestaña, ejecuta el frontend
7. Usa las URLs que te proporcione Replit

## 🎯 Próximos Pasos

Una vez que tengas la versión completa funcionando:

1. **Prueba todas las funciones:**
   - Crea un usuario
   - Inicia una partida contra IA
   - Crea un torneo
   - Invita a otros jugadores

2. **Personaliza el proyecto:**
   - Cambia colores en Tailwind
   - Añade más funcionalidades
   - Mejora la IA del ajedrez

3. **Despliega en producción:**
   - Heroku, Netlify, Vercel
   - Añade base de datos real
   - Implementa autenticación avanzada

¡Disfruta tu juego de ajedrez online completo! ♟️

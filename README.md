# Ajedrez Online

Un juego de ajedrez online completo similar a Lichess o Chess.com, construido con React y Node.js.

## Características

- 🎮 **Juego Online**: Juega contra otros usuarios en tiempo real
- 🤖 **Juego contra IA**: Enfréntate a la computadora
- 🏆 **Torneos**: Crea y participa en torneos con emparejamientos manuales
- 👥 **Lista de Usuarios**: Ve usuarios conectados e invítalos a jugar
- ♟️ **Validación de Movimientos**: Movimientos legales validados con chess.js
- 🎨 **Interfaz Moderna**: UI responsive con Tailwind CSS

## Estructura del Proyecto

```
ajedrez-online/
├── backend/
│   ├── server.js          # Servidor Express con Socket.io
│   └── package.json       # Dependencias del backend
├── frontend/
│   ├── public/
│   │   └── index.html     # HTML principal
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChessBoard.jsx    # Tablero de ajedrez interactivo
│   │   │   ├── UserList.jsx      # Lista de usuarios conectados
│   │   │   └── Tournament.jsx    # Sistema de torneos
│   │   ├── App.jsx        # Componente principal
│   │   ├── index.jsx      # Punto de entrada
│   │   └── index.css      # Estilos con Tailwind
│   ├── package.json       # Dependencias del frontend
│   ├── tailwind.config.js # Configuración de Tailwind
│   └── postcss.config.js  # Configuración de PostCSS
└── README.md
```

## Instalación y Ejecución

### Prerrequisitos
- Node.js (versión 14 o superior)
- npm o yarn

### Configuración del Backend

1. Navega a la carpeta del backend:
```bash
cd backend
```

2. Instala las dependencias:
```bash
npm install
```

3. Inicia el servidor:
```bash
npm start
```

El servidor se ejecutará en `http://localhost:5000`

### Configuración del Frontend

1. Abre una nueva terminal y navega a la carpeta del frontend:
```bash
cd frontend
```

2. Instala las dependencias:
```bash
npm install
```

3. Inicia la aplicación React:
```bash
npm start
```

La aplicación se abrirá en `http://localhost:3000`

## Uso

### Inicio de Sesión
1. Ingresa un nombre de usuario único
2. Haz clic en "Iniciar Sesión"

### Juego Online
1. Selecciona "Juego Online" desde el menú principal
2. Se creará automáticamente una sala de juego
3. Comparte el código de sala con otro jugador
4. ¡Comienza a jugar cuando se una tu oponente!

### Juego contra IA
1. Selecciona "Contra IA" desde el menú principal
2. Juega inmediatamente contra la computadora
3. La IA hace movimientos aleeatórios válidos

### Torneos
1. Ve a la sección "Torneos"
2. Crea un nuevo torneo o únete a uno existente
3. El creador puede generar emparejamientos manuales
4. Registra los resultados de cada partida

### Lista de Usuarios
1. Ve a "Usuarios" para ver quién está conectado
2. Invita a otros jugadores a partidas
3. Ve perfiles y ratings

## Tecnologías Utilizadas

### Backend
- **Express.js**: Framework web para Node.js
- **Socket.io**: Comunicación en tiempo real
- **CORS**: Manejo de políticas de origen cruzado

### Frontend
- **React 18**: Biblioteca de interfaz de usuario
- **Tailwind CSS**: Framework de CSS utilitario
- **chess.js**: Validación de movimientos de ajedrez
- **Socket.io-client**: Cliente para comunicación en tiempo real
- **React Router**: Navegación (preparado para futuras rutas)

## Funcionalidades Implementadas

✅ **Sistema de Usuarios**
- Registro simple con nombre de usuario
- Lista de usuarios conectados
- Perfiles básicos con rating

✅ **Motor de Ajedrez**
- Tablero interactivo con arrastrar y soltar
- Validación completa de movimientos legales
- Detección de jaque mate y empate
- Notación algebraica

✅ **Juego Multijugador**
- Salas de juego en tiempo real
- Sincronización de movimientos
- Estados de juego compartidos

✅ **Sistema de Torneos**
- Creación de torneos
- Registro de jugadores
- Emparejamientos manuales
- Seguimiento de resultados por rondas

✅ **Interfaz de Usuario**
- Diseño responsive
- Animaciones suaves
- Feedback visual para movimientos
- Estados de carga y error

## Configuración para Replit

Para ejecutar en Replit:

1. Crea un nuevo Repl de Node.js
2. Sube todos los archivos del proyecto
3. En el archivo `.replit`, configura:
```
run = "cd backend && npm install && npm start"
```
4. Instala las dependencias del frontend por separado
5. Configura las variables de entorno si es necesario

## Próximas Mejoras

- 🔐 Autenticación con contraseñas
- 📊 Sistema de rating ELO
- 💾 Persistencia de datos con base de datos
- 🎯 Motor de IA más avanzado (Stockfish)
- 📱 Aplicación móvil
- 🎨 Temas personalizables del tablero
- 📈 Estadísticas de jugador
- 💬 Chat en tiempo real

## Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## Licencia

Este proyecto está bajo la Licencia MIT. Ve el archivo `LICENSE` para más detalles.

## Soporte

Si encuentras algún problema o tienes sugerencias, por favor abre un issue en el repositorio del proyecto.

---

¡Disfruta jugando ajedrez online! ♟️

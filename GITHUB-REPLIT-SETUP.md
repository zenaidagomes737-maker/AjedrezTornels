# Cómo subir el Ajedrez Online a GitHub y Replit

## 📋 Pasos completos:

### 1. **Subir a GitHub (sin Git instalado)**

#### Opción A: Usando GitHub Desktop (Recomendado)
1. Descarga e instala [GitHub Desktop](https://desktop.github.com/)
2. Crea una cuenta en [GitHub.com](https://github.com) si no tienes
3. En GitHub Desktop:
   - Clic en "Create a New Repository on your hard drive"
   - Name: `ajedrez-online`
   - Local path: `C:\Users\herna\CascadeProjects\ajedrez-online`
   - Clic "Create Repository"
4. Haz clic en "Publish repository" para subirlo a GitHub

#### Opción B: Subida manual desde GitHub.com
1. Ve a [GitHub.com](https://github.com) e inicia sesión
2. Clic en "New repository"
3. Nombre: `ajedrez-online`
4. Descripción: "Juego de ajedrez online completo con React y Node.js"
5. Marca "Public" y clic "Create repository"
6. En la página del repo, clic "uploading an existing file"
7. Arrastra toda la carpeta `ajedrez-online` o selecciona todos los archivos
8. Commit message: "Initial commit - Complete chess game"
9. Clic "Commit changes"

### 2. **Importar a Replit desde GitHub**

1. Ve a [Replit.com](https://replit.com) e inicia sesión
2. Clic en "Create Repl"
3. Selecciona "Import from GitHub"
4. Pega la URL de tu repositorio GitHub: `https://github.com/TU_USUARIO/ajedrez-online`
5. Clic "Import from GitHub"
6. Replit importará automáticamente todo el proyecto

### 3. **Configurar en Replit**

Una vez importado:
1. Replit detectará automáticamente la configuración (archivo `.replit`)
2. Haz clic en "Run" - el backend se iniciará automáticamente
3. Para el frontend, abre una nueva terminal:
   ```bash
   cd frontend
   npm install
   npm start
   ```

### 4. **URLs de acceso**
- **Backend**: URL principal de tu Repl (puerto 80)
- **Frontend**: Puerto 3000 (Replit te dará la URL)

## 📁 **Archivos incluidos en el proyecto:**

```
ajedrez-online/
├── .replit                    # ✅ Configuración Replit
├── .gitignore                 # ✅ Archivos a ignorar en Git
├── replit.nix                 # ✅ Dependencias sistema
├── README.md                  # ✅ Documentación principal
├── REPLIT-SETUP.md           # ✅ Guía Replit
├── GITHUB-REPLIT-SETUP.md    # ✅ Esta guía
├── demo.html                  # ✅ Demo standalone
├── backend/                   # ✅ Servidor Node.js
│   ├── server.js
│   └── package.json
├── frontend/                  # ✅ App React
│   ├── src/
│   ├── public/
│   └── package.json
└── start-*.bat               # ✅ Scripts Windows
```

## 🚀 **Funcionalidades del proyecto:**
- ♟️ Juego de ajedrez completo
- 🌐 Multijugador online en tiempo real
- 🤖 Juego contra IA
- 🏆 Sistema de torneos
- 👥 Lista de usuarios conectados
- 📱 Interfaz responsive moderna

## ⚡ **Todo está listo para funcionar:**
- Dependencias instaladas
- Configuración automática
- Documentación completa
- Compatible con Replit

¡Tu proyecto estará online en minutos!

# Cómo subir el Ajedrez Online a Replit

## Pasos para subir a Replit:

### 1. Crear un nuevo Repl
- Ve a [replit.com](https://replit.com)
- Haz clic en "Create Repl"
- Selecciona "Node.js" como template
- Dale un nombre como "ajedrez-online"

### 2. Subir los archivos
Puedes hacerlo de dos maneras:

**Opción A: Subir archivos manualmente**
- Arrastra y suelta toda la carpeta `ajedrez-online` al editor de Replit
- O usa el botón "Upload file" para subir los archivos uno por uno

**Opción B: Usar Git (recomendado)**
```bash
# En tu computadora, desde la carpeta ajedrez-online:
git init
git add .
git commit -m "Initial commit"
git remote add origin [URL_DE_TU_REPO_GITHUB]
git push -u origin main

# Luego en Replit:
# Usa "Import from GitHub" al crear el Repl
```

### 3. Configuración automática
Los archivos `.replit` y `replit.nix` ya están configurados para:
- Instalar Node.js 20
- Instalar dependencias automáticamente
- Iniciar el servidor backend en el puerto 5000

### 4. Ejecutar el proyecto
- Haz clic en el botón "Run" en Replit
- El backend se iniciará automáticamente
- Para el frontend, abre una nueva terminal y ejecuta:
```bash
cd frontend
npm install
npm start
```

### 5. Acceder a la aplicación
- El backend estará disponible en la URL de tu Repl (puerto 80)
- El frontend estará en el puerto 3000
- Replit te dará URLs públicas para ambos

### 6. Variables de entorno (si es necesario)
Si necesitas configurar variables de entorno:
- Ve a la pestaña "Secrets" en Replit
- Añade las variables necesarias

## Notas importantes:
- Replit puede tomar unos minutos en instalar todas las dependencias
- El proyecto tiene algunas vulnerabilidades menores que no afectan la funcionalidad
- Asegúrate de que ambos servicios (backend y frontend) estén ejecutándose

## Estructura final en Replit:
```
ajedrez-online/
├── .replit              # Configuración de Replit
├── replit.nix          # Dependencias del sistema
├── backend/            # Servidor Node.js
├── frontend/           # Aplicación React
├── demo.html           # Demo sin servidor
└── README.md           # Documentación
```

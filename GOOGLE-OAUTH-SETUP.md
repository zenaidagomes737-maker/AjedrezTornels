# 🌍 Configuración de Google OAuth para Ajedrez Online

## 📋 Pasos para Configurar Google OAuth

### 1. Crear Proyecto en Google Cloud Console

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un nuevo proyecto o selecciona uno existente
3. Habilita la **Google+ API** y **Google OAuth2 API**

### 2. Configurar OAuth 2.0

1. Ve a **APIs & Services** → **Credentials**
2. Haz click en **Create Credentials** → **OAuth 2.0 Client IDs**
3. Selecciona **Web application**
4. Configura las URLs:
   - **Authorized JavaScript origins**: `http://localhost:5000`
   - **Authorized redirect URIs**: `http://localhost:5000/auth/google/callback`

### 3. Configurar Variables de Entorno

1. Copia el archivo `.env.example` a `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edita el archivo `.env` con tus credenciales:
   ```env
   GOOGLE_CLIENT_ID=tu_client_id_aqui
   GOOGLE_CLIENT_SECRET=tu_client_secret_aqui
   SESSION_SECRET=una_clave_secreta_segura
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:5001
   ```

### 4. Reiniciar el Servidor

```bash
cd backend
npm start
```

## 🎮 Funcionalidades del Login con Google

- ✅ **Autenticación segura** con Google OAuth 2.0
- ✅ **Perfil automático** con nombre y foto de Google
- ✅ **Juego mundial** con usuarios autenticados
- ✅ **Persistencia de sesión** entre recargas
- ✅ **Logout seguro** que limpia la sesión
- ✅ **Modo invitado** como alternativa

## 🔧 URLs de Desarrollo

- **Frontend**: http://localhost:5001
- **Backend**: http://localhost:5000
- **Google Login**: http://localhost:5000/auth/google
- **Logout**: http://localhost:5000/auth/logout

## 🚀 Para Producción

Actualiza las URLs en Google Cloud Console:
- **JavaScript origins**: `https://tu-dominio.com`
- **Redirect URIs**: `https://tu-dominio.com/auth/google/callback`

Y actualiza las variables de entorno:
```env
NODE_ENV=production
FRONTEND_URL=https://tu-dominio.com
```

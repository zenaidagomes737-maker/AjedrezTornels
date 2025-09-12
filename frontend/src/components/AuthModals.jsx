import React, { useState, useEffect } from 'react';

const AuthModals = ({
  showLogin,
  setShowLogin,
  showRegister,
  setShowRegister,
  loginData,
  setLoginData,
  registerData,
  setRegisterData,
  handleLogin,
  handleRegister,
  message,
  nicknameAvailable,
  checkNicknameAvailability
}) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Clear form when switching between login/register
  useEffect(() => {
    if (showLogin && !showRegister) {
      setRegisterData({
        email: '',
        password: '',
        confirmPassword: '',
        nickname: ''
      });
    } else if (showRegister && !showLogin) {
      setLoginData({ email: '', password: '' });
    }
  }, [showLogin, showRegister, setLoginData, setRegisterData]);

  const handleSubmitLogin = async (e) => {
    e.preventDefault();
    setIsLoggingIn(true);
    try {
      await handleLogin(e);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSubmitRegister = async (e) => {
    e.preventDefault();
    if (registerData.password !== registerData.confirmPassword) {
      return;
    }
    setIsRegistering(true);
    try {
      await handleRegister(e);
    } finally {
      setIsRegistering(false);
    }
  };

  if (!showLogin && !showRegister) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      {/* Login Modal */}
      {showLogin && (
        <div className="bg-gray-800 p-8 rounded-xl w-full max-w-md relative border-2 border-blue-500/30 shadow-2xl">
          <button 
            onClick={() => setShowLogin(false)}
            className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl"
            aria-label="Cerrar"
          >
            &times;
          </button>
          
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold text-white mb-2">Iniciar Sesión</h2>
            <p className="text-gray-400">Ingresa tus credenciales para jugar</p>
          </div>
          
          <form onSubmit={handleSubmitLogin} className="space-y-6">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Correo Electrónico</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                  </svg>
                </div>
                <input
                  type="email"
                  value={loginData.email}
                  onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                  className="bg-gray-700 text-white w-full pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="tu@email.com"
                  required
                />
              </div>
            </div>
            
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-gray-300 text-sm font-medium">Contraseña</label>
                <button type="button" className="text-xs text-blue-400 hover:underline">
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type="password"
                  value={loginData.password}
                  onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                  className="bg-gray-700 text-white w-full pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-600 rounded bg-gray-700"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-300">
                  Recordarme
                </label>
              </div>
              
              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-40 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-medium py-3 px-6 rounded-lg shadow-lg transform transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-900 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoggingIn ? 'Iniciando...' : 'Iniciar Sesión'}
              </button>
            </div>
            
            {message && (
              <div className={`mt-4 p-3 rounded-lg text-sm ${message.includes('Bienvenido') ? 'bg-green-900 text-green-200' : 'bg-red-900 text-red-200'}`}>
                {message}
              </div>
            )}
            
            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-600"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-gray-800 text-gray-400">¿No tienes una cuenta?</span>
                </div>
              </div>
              
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowLogin(false);
                    setShowRegister(true);
                  }}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-700 hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 focus:ring-offset-gray-900 transition-colors duration-200"
                >
                  Crear una cuenta nueva
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Register Modal */}
      {showRegister && (
        <div className="bg-gray-800 p-8 rounded-xl w-full max-w-md relative border-2 border-blue-500/30 shadow-2xl">
          <button 
            onClick={() => setShowRegister(false)}
            className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl"
            aria-label="Cerrar"
          >
            &times;
          </button>
          
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold text-white mb-2">Crear Cuenta</h2>
            <p className="text-gray-400">Únete a nuestra comunidad de ajedrez</p>
          </div>
          
          <form onSubmit={handleSubmitRegister} className="space-y-6">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Nombre de Usuario</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                  </svg>
                </div>
                <input
                  type="text"
                  value={registerData.nickname}
                  onChange={(e) => {
                    setRegisterData({...registerData, nickname: e.target.value});
                    checkNicknameAvailability(e.target.value);
                  }}
                  className="bg-gray-700 text-white w-full pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Tu nombre de usuario"
                  required
                  minLength="3"
                  maxLength="20"
                />
              </div>
              {registerData.nickname && (
                <p className={`mt-1 text-sm ${
                  nicknameAvailable === true ? 'text-green-400' : 
                  nicknameAvailable === false ? 'text-red-400' : 
                  'text-gray-400'
                }`}>
                  {nicknameAvailable === true ? '✅ Nombre disponible' : 
                   nicknameAvailable === false ? '❌ Este nombre ya está en uso' : 
                   registerData.nickname.length < 3 ? 'El nombre debe tener al menos 3 caracteres' : ''}
                </p>
              )}
            </div>
            
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Correo Electrónico</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                  </svg>
                </div>
                <input
                  type="email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({...registerData, email: e.target.value})}
                  className="bg-gray-700 text-white w-full pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="tu@email.com"
                  required
                />
              </div>
            </div>
            
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Contraseña</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type="password"
                  value={registerData.password}
                  onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                  className="bg-gray-700 text-white w-full pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="••••••••"
                  required
                  minLength="6"
                />
              </div>
              <p className="mt-1 text-xs text-gray-400">Mínimo 6 caracteres</p>
            </div>
            
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">Confirmar Contraseña</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <input
                  type="password"
                  value={registerData.confirmPassword}
                  onChange={(e) => setRegisterData({...registerData, confirmPassword: e.target.value})}
                  className={`bg-gray-700 text-white w-full pl-10 pr-4 py-3 rounded-lg focus:outline-none focus:ring-2 ${
                    registerData.password && registerData.confirmPassword && registerData.password !== registerData.confirmPassword 
                      ? 'focus:ring-red-500 border-red-500' 
                      : 'focus:ring-blue-500'
                  }`}
                  placeholder="••••••••"
                  required
                />
              </div>
              {registerData.password && registerData.confirmPassword && registerData.password !== registerData.confirmPassword && (
                <p className="mt-1 text-sm text-red-400">Las contraseñas no coinciden</p>
              )}
            </div>
            
            <div className="flex items-start">
              <div className="flex items-center h-5">
                <input
                  id="terms"
                  name="terms"
                  type="checkbox"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-600 rounded bg-gray-700"
                  required
                />
              </div>
              <div className="ml-3 text-sm">
                <label htmlFor="terms" className="text-gray-300">
                  Acepto los <a href="#" className="text-blue-400 hover:underline">Términos de Servicio</a> y la <a href="#" className="text-blue-400 hover:underline">Política de Privacidad</a>
                </label>
              </div>
            </div>
            
            <button
              type="submit"
              disabled={isRegistering || nicknameAvailable === false || (registerData.password && registerData.confirmPassword && registerData.password !== registerData.confirmPassword)}
              className={`w-full py-3 px-4 rounded-md shadow-sm text-white font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 transition-all duration-200 ${
                isRegistering || nicknameAvailable === false || (registerData.password && registerData.confirmPassword && registerData.password !== registerData.confirmPassword)
                  ? 'bg-gray-600 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 hover:shadow-lg transform hover:scale-105 focus:ring-blue-500'
              }`}
            >
              {isRegistering ? 'Creando cuenta...' : 'Crear Cuenta'}
            </button>
            
            {message && (
              <div className={`mt-4 p-3 rounded-lg text-sm ${
                message.includes('éxito') ? 'bg-green-900 text-green-200' : 'bg-red-900 text-red-200'
              }`}>
                {message}
              </div>
            )}
            
            <div className="mt-4 text-center text-sm text-gray-400">
              ¿Ya tienes una cuenta?{' '}
              <button
                type="button"
                onClick={() => {
                  setShowRegister(false);
                  setShowLogin(true);
                }}
                className="text-blue-400 hover:text-blue-300 font-medium focus:outline-none"
              >
                Inicia sesión
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AuthModals;

import { useReducer } from 'react';
import Contexto from './Contexto';
import MiReducer from './MiReducer';
import type from './type.js';
import { logoutUser } from '../services/api';

const inicio = () => {
  try {
    const rawUser = localStorage.getItem('usuario');
    const token = localStorage.getItem('token');
    const usuario = rawUser ? JSON.parse(rawUser) : null;

    return {
      logged: Boolean(usuario),
      usuario,
      token: token || null,
    };
  } catch {
    localStorage.removeItem('usuario');
    localStorage.removeItem('token');
    return {
      logged: false,
      usuario: null,
      token: null,
    };
  }
};

const Provider = ({ children }) => {
  const [logeado, dispatch] = useReducer(MiReducer, {}, inicio);

  const login = (sesion, token = null) => {
    localStorage.setItem('usuario', JSON.stringify(sesion));
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }

    dispatch({
      type: type.login,
      payload: { usuario: sesion, token },
    });
  };

  const cerrar_sesion = () => {
    const currentToken = logeado.token || localStorage.getItem('token');
    if (currentToken) {
      logoutUser(currentToken).catch(() => {});
    }

    localStorage.removeItem('usuario');
    localStorage.removeItem('token');

    dispatch({
      type: type.logout,
      payload: null,
    });
  };

  return (
    <Contexto.Provider value={{ ...logeado, login, cerrar_sesion }}>
      {children}
    </Contexto.Provider>
  );
};

export default Provider;

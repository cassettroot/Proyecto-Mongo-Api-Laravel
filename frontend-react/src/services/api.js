const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/+$/, '');

const getStoredToken = () => localStorage.getItem('token') || '';

const extractErrorMessage = (payload, fallback) => {
  if (!payload || typeof payload !== 'object') return fallback;

  if (payload.errors && typeof payload.errors === 'object') {
    const firstKey = Object.keys(payload.errors)[0];
    const firstError = payload.errors[firstKey];
    if (Array.isArray(firstError) && firstError.length > 0) {
      return firstError[0];
    }
    if (typeof firstError === 'string') {
      return firstError;
    }
  }

  return payload.message || fallback;
};

const request = async (endpoint, options = {}) => {
  const token = options.token ?? getStoredToken();
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('No se pudo conectar con la API de Laravel. Verifica que el backend esté activo en el puerto 8000.');
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    throw new Error(extractErrorMessage(data, `Error del servidor (${response.status}).`));
  }

  return data;
};

// Autenticación (MongoDB)
export const registerUser = ({ nombre, email, password }) =>
  request('/register', {
    method: 'POST',
    body: JSON.stringify({ name: nombre, nombre, email, password }),
  });

export const loginUser = ({ email, password }) =>
  request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

export const logoutUser = (token) =>
  request('/logout', {
    method: 'POST',
    token,
  });

// API de Libros: catálogo externo (puerto 8001)
export const getCatalogoLibros = () => request('/catalogo-libros');

// API de Libros: CRUD en MongoDB
export const getLibros = () => request('/libros');

export const getLibro = (id) => request(`/libros/${encodeURIComponent(id)}`);

export const createLibro = (libro) =>
  request('/libros', {
    method: 'POST',
    body: JSON.stringify(libro),
  });

export const updateLibro = (id, libro) =>
  request(`/libros/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(libro),
  });

export const deleteLibro = (id) =>
  request(`/libros/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });

export const getLibroId = (libro) => libro?.id || libro?._id || '';

const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const IS_LOCALHOST =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

const API_BASE = RAW_API_URL || (IS_LOCALHOST ? 'http://localhost:8000/api' : '');

const DEMO_USERS_KEY = 'demo_mongo_users';
const DEMO_LIBROS_KEY = 'demo_mongo_libros';

const DEFAULT_DEMO_LIBROS = [
  {
    id: 'demo-1',
    titulo: 'El Principito',
    autor: 'Antoine de Saint-Exupéry',
    categoria: 'Fábula',
    anio: 1943,
    editorial: 'Reynal & Hitchcock',
    descripcion: 'Una historia poética sobre la amistad, la imaginación y el sentido de la vida.',
    disponible: true,
  },
  {
    id: 'demo-2',
    titulo: 'Clean Code',
    autor: 'Robert C. Martin',
    categoria: 'Programación',
    anio: 2008,
    editorial: 'Prentice Hall',
    descripcion: 'Manual de buenas prácticas para escribir código limpio y mantenible.',
    disponible: true,
  },
];

const shouldUseDemoFallback = () => {
  if (!IS_LOCALHOST && (!API_BASE || API_BASE.includes('localhost') || API_BASE.includes('127.0.0.1'))) {
    return true;
  }
  return false;
};

const readDemoUsers = () => {
  try {
    return JSON.parse(localStorage.getItem(DEMO_USERS_KEY) || '[]');
  } catch {
    return [];
  }
};

const saveDemoUsers = (users) => {
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
};

const readDemoLibros = () => {
  try {
    const raw = localStorage.getItem(DEMO_LIBROS_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_LIBROS_KEY, JSON.stringify(DEFAULT_DEMO_LIBROS));
      return DEFAULT_DEMO_LIBROS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_DEMO_LIBROS;
  }
};

const saveDemoLibros = (libros) => {
  localStorage.setItem(DEMO_LIBROS_KEY, JSON.stringify(libros));
};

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
  if (!API_BASE) {
    throw new Error('NO_REMOTE_API');
  }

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

// Autenticación (MongoDB + fallback demo en GitHub Pages si no hay backend público)
export const registerUser = async ({ nombre, email, password }) => {
  if (shouldUseDemoFallback()) {
    const normalizedEmail = email.trim().toLowerCase();
    const users = readDemoUsers();
    if (users.some((u) => u.email === normalizedEmail)) {
      throw new Error('Ya existe una cuenta registrada con ese correo.');
    }
    const newUser = {
      id: `demo-user-${Date.now()}`,
      nombre: nombre.trim(),
      name: nombre.trim(),
      email: normalizedEmail,
      password,
    };
    saveDemoUsers([...users, newUser]);
    return {
      message: 'Usuario registrado correctamente (modo demo GitHub Pages).',
      token: `demo-token-${Date.now()}`,
      user: { id: newUser.id, nombre: newUser.nombre, name: newUser.name, email: newUser.email },
    };
  }

  return request('/register', {
    method: 'POST',
    body: JSON.stringify({ name: nombre, nombre, email, password }),
  });
};

export const loginUser = async ({ email, password }) => {
  if (shouldUseDemoFallback()) {
    const normalizedEmail = email.trim().toLowerCase();
    const users = readDemoUsers();
    const existing = users.find((u) => u.email === normalizedEmail);
    if (existing && existing.password !== password) {
      throw new Error('Correo o contraseña incorrectos.');
    }
    const user = existing || {
      id: `demo-user-${Date.now()}`,
      nombre: normalizedEmail.split('@')[0],
      name: normalizedEmail.split('@')[0],
      email: normalizedEmail,
    };
    return {
      message: 'Inicio de sesión exitoso (modo demo GitHub Pages).',
      token: `demo-token-${Date.now()}`,
      user: { id: user.id, nombre: user.nombre, name: user.name, email: user.email },
    };
  }

  return request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
};

export const logoutUser = async (token) => {
  if (shouldUseDemoFallback()) {
    return { message: 'Sesión cerrada correctamente.' };
  }

  return request('/logout', {
    method: 'POST',
    token,
  });
};

// API de Libros: catálogo externo (puerto 8001)
export const getCatalogoLibros = async () => {
  if (shouldUseDemoFallback()) {
    throw new Error('En GitHub Pages se utiliza el catálogo local en modo demo.');
  }
  return request('/catalogo-libros');
};

// API de Libros: CRUD en MongoDB (con respaldo demo en GitHub Pages)
export const getLibros = async () => {
  if (shouldUseDemoFallback()) {
    return readDemoLibros();
  }
  return request('/libros');
};

export const getLibro = async (id) => {
  if (shouldUseDemoFallback()) {
    const found = readDemoLibros().find((item) => item.id === id);
    if (!found) throw new Error('Libro no encontrado.');
    return found;
  }
  return request(`/libros/${encodeURIComponent(id)}`);
};

export const createLibro = async (libro) => {
  if (shouldUseDemoFallback()) {
    const created = {
      ...libro,
      id: `demo-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    const list = [created, ...readDemoLibros()];
    saveDemoLibros(list);
    return created;
  }
  return request('/libros', {
    method: 'POST',
    body: JSON.stringify(libro),
  });
};

export const updateLibro = async (id, libro) => {
  if (shouldUseDemoFallback()) {
    const list = readDemoLibros();
    let updated = null;
    const next = list.map((item) => {
      if (item.id === id) {
        updated = { ...item, ...libro, id };
        return updated;
      }
      return item;
    });
    if (!updated) throw new Error('Libro no encontrado.');
    saveDemoLibros(next);
    return updated;
  }
  return request(`/libros/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(libro),
  });
};

export const deleteLibro = async (id) => {
  if (shouldUseDemoFallback()) {
    const next = readDemoLibros().filter((item) => item.id !== id);
    saveDemoLibros(next);
    return { message: 'Libro eliminado correctamente.' };
  }
  return request(`/libros/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
};

export const getLibroId = (libro) => libro?.id || libro?._id || '';

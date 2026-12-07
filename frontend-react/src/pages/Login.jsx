import { useContext, useState } from 'react';
import { useForm } from 'react-hook-form';
import { NavLink, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import Contexto from '../context/Contexto';
import { loginUser } from '../services/api';

const Login = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();
  const { login } = useContext(Contexto);
  const navegacion = useNavigate();
  const [enviando, setEnviando] = useState(false);

  const validacion = {
    email: {
      required: 'El campo correo es requerido!',
    },
    password: {
      required: 'El campo contraseña es requerido!',
    },
  };

  const onSubmit = async (data) => {
    setEnviando(true);
    try {
      const response = await loginUser({
        email: data.email,
        password: data.password,
      });

      const user = response.user || {
        nombre: data.email,
        email: data.email,
      };
      const nombre = user.nombre || user.name || data.email;

      login(user, response.token);

      await Swal.fire({
        title: `¡Bienvenido, ${nombre}!`,
        text: 'Has iniciado sesión correctamente.',
        icon: 'success',
        confirmButtonText: 'Aceptar',
      });

      navegacion('/libros', { replace: true });
    } catch (error) {
      Swal.fire({
        title: 'Error al iniciar sesión',
        text: error.message || 'Verifica tus credenciales e intenta de nuevo.',
        icon: 'error',
        confirmButtonText: 'Entendido',
      });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="container d-flex justify-content-center align-items-center min-vh-100 py-4">
      <div
        className="card shadow border-0 rounded-4 p-4"
        style={{ maxWidth: '400px', width: '100%' }}
      >
        <h1 className="h2 fw-bold text-center mb-1">Iniciar Sesión</h1>
        <p className="text-muted text-center small mb-4">
          Ingresa tus datos para continuar
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="text-start">
          <div className="mb-3">
            <label htmlFor="email" className="form-label fw-medium">
              Correo
            </label>
            {errors.email && (
              <p className="text-danger small mb-1">{errors.email.message}</p>
            )}
            <input
              id="email"
              type="email"
              className="form-control"
              placeholder="mitec@mitec.com"
              disabled={enviando}
              {...register('email', validacion.email)}
            />
          </div>

          <div className="mb-4">
            <label htmlFor="password" className="form-label fw-medium">
              Contraseña
            </label>
            {errors.password && (
              <p className="text-danger small mb-1">{errors.password.message}</p>
            )}
            <input
              id="password"
              type="password"
              className="form-control"
              placeholder="•••••"
              disabled={enviando}
              {...register('password', validacion.password)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100 mb-3"
            disabled={enviando}
          >
            {enviando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div className="text-center">
          <p className="small text-muted mb-0">
            ¿No tienes cuenta? <NavLink to="/registro">Regístrate</NavLink>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

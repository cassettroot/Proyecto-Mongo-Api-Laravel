import { useContext, useState } from 'react';
import { useForm } from 'react-hook-form';
import { NavLink, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import Contexto from '../context/Contexto';
import { registerUser } from '../services/api';

const Register = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();
  const { login } = useContext(Contexto);
  const navegacion = useNavigate();
  const [enviando, setEnviando] = useState(false);

  const validacion = {
    nombre: {
      required: 'El campo nombre es requerido!',
      minLength: {
        value: 2,
        message: 'El nombre debe tener al menos 2 caracteres.',
      },
    },
    email: {
      required: 'El campo correo es requerido!',
    },
    password: {
      required: 'El campo contraseña es requerido!',
      minLength: {
        value: 4,
        message: 'La contraseña debe tener al menos 4 caracteres.',
      },
    },
  };

  const onSubmit = async (data) => {
    setEnviando(true);
    try {
      const response = await registerUser({
        nombre: data.nombre,
        email: data.email,
        password: data.password,
      });

      const user = response.user || {
        nombre: data.nombre,
        name: data.nombre,
        email: data.email,
      };
      const nombre = user.nombre || user.name || data.nombre;

      login(user, response.token);

      await Swal.fire({
        title: `¡Bienvenido, ${nombre}!`,
        text: 'Tu cuenta ha sido registrada correctamente en MongoDB.',
        icon: 'success',
        confirmButtonText: 'Aceptar',
      });

      navegacion('/libros', { replace: true });
    } catch (error) {
      Swal.fire({
        title: 'No se pudo registrar',
        text: error.message || 'Ocurrió un error al crear la cuenta.',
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
        <h1 className="h2 fw-bold text-center mb-1">Crear Cuenta</h1>
        <p className="text-muted text-center small mb-4">
          Completa el formulario para registrarte
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="text-start">
          <div className="mb-3">
            <label htmlFor="nombre" className="form-label fw-medium">
              Nombre
            </label>
            {errors.nombre && (
              <p className="text-danger small mb-1">{errors.nombre.message}</p>
            )}
            <input
              id="nombre"
              type="text"
              className="form-control"
              placeholder="Tu nombre"
              disabled={enviando}
              {...register('nombre', validacion.nombre)}
            />
          </div>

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
            className="btn btn-success w-100 mb-3"
            disabled={enviando}
          >
            {enviando ? 'Registrando...' : 'Registrarse'}
          </button>
        </form>

        <div className="text-center">
          <p className="small text-muted mb-0">
            ¿Ya tienes cuenta? <NavLink to="/login">Inicia sesión</NavLink>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;

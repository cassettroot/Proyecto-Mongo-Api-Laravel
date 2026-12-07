import { useContext, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import Contexto from '../context/Contexto';
import {
  createLibro,
  deleteLibro,
  getCatalogoLibros,
  getLibro,
  getLibroId,
  getLibros,
  updateLibro,
} from '../services/api';

const normalizeExternalBooks = (payload) => {
  const raw = payload?.data ?? payload;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data)
      ? raw.data
      : Array.isArray(raw?.libros)
        ? raw.libros
        : [];

  return list.map((item, idx) => ({
    id: item.id || item._id || `ext-${idx}`,
    titulo: item.titulo || item.title || item.nombre || item.name || 'Sin título',
    autor: item.autor || item.author || 'Autor desconocido',
    categoria: item.categoria || item.genero || item.category || 'Catálogo 8001',
    anio: item.anio || item.año || item.year || null,
    editorial: item.editorial || item.publisher || '',
    descripcion: item.descripcion || item.description || '',
    disponible: item.disponible ?? true,
    imagen: item.imagen || item.image || item.portada || '',
  }));
};

const Libros = () => {
  const { logged, usuario, cerrar_sesion } = useContext(Contexto);
  const { id } = useParams();
  const navigate = useNavigate();

  const [tabActiva, setTabActiva] = useState('externo');

  // Estado catálogo externo (puerto 8001 vía /api/catalogo-libros)
  const [catalogoExterno, setCatalogoExterno] = useState([]);
  const [cargandoExterno, setCargandoExterno] = useState(true);
  const [errorExterno, setErrorExterno] = useState('');

  // Estado CRUD libros en MongoDB (/api/libros)
  const [librosMongo, setLibrosMongo] = useState([]);
  const [libroDetalle, setLibroDetalle] = useState(null);
  const [cargandoMongo, setCargandoMongo] = useState(true);
  const [errorMongo, setErrorMongo] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      titulo: '',
      autor: '',
      categoria: '',
      anio: '',
      editorial: '',
      descripcion: '',
      disponible: true,
    },
  });

  const nombreUsuario =
    typeof usuario === 'string'
      ? usuario
      : usuario?.nombre || usuario?.name || usuario?.usuario || usuario?.email;

  const recargarExterno = async () => {
    setCargandoExterno(true);
    setErrorExterno('');
    try {
      const res = await getCatalogoLibros();
      setCatalogoExterno(normalizeExternalBooks(res));
    } catch (err) {
      setCatalogoExterno([]);
      setErrorExterno(
        err.message || 'No se pudo conectar con la API de Libros (puerto 8001).'
      );
    } finally {
      setCargandoExterno(false);
    }
  };

  const recargarMongo = async () => {
    setCargandoMongo(true);
    setErrorMongo('');
    try {
      const list = await getLibros();
      setLibrosMongo(Array.isArray(list) ? list : []);
    } catch (err) {
      setErrorMongo(err.message || 'No se pudieron cargar los libros de MongoDB.');
    } finally {
      setCargandoMongo(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadAll = async () => {
      const [extResult, mongoResult] = await Promise.allSettled([
        getCatalogoLibros(),
        getLibros(),
      ]);

      if (!active) return;

      let externoDisponible = false;
      if (extResult.status === 'fulfilled') {
        const parsed = normalizeExternalBooks(extResult.value);
        setCatalogoExterno(parsed);
        setErrorExterno('');
        externoDisponible = true;
      } else {
        setCatalogoExterno([]);
        setErrorExterno(
          extResult.reason?.message ||
            'La API externa de Libros (puerto 8001) no está activa.'
        );
      }
      setCargandoExterno(false);

      if (mongoResult.status === 'fulfilled') {
        setLibrosMongo(Array.isArray(mongoResult.value) ? mongoResult.value : []);
        setErrorMongo('');
      } else {
        setErrorMongo(
          mongoResult.reason?.message ||
            'No se pudo conectar con la colección de libros en MongoDB.'
        );
      }
      setCargandoMongo(false);

      // Si se visita un detalle /libro/:id o el puerto 8001 no responde, mostramos MongoDB automáticamente
      if (id) {
        setTabActiva('mongo');
        try {
          const detail = await getLibro(id);
          if (active) setLibroDetalle(detail);
        } catch {
          if (active) setLibroDetalle(null);
        }
      } else {
        setLibroDetalle(null);
        if (!externoDisponible) {
          setTabActiva('mongo');
        }
      }
    };

    loadAll();

    return () => {
      active = false;
    };
  }, [id]);

  const logout = () => {
    Swal.fire({
      title: '¿Estás seguro?',
      text: 'Se cerrará tu sesión actual.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, cerrar sesión',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        cerrar_sesion();
      }
    });
  };

  const abrirNuevo = () => {
    setTabActiva('mongo');
    setEditandoId(null);
    reset({
      titulo: '',
      autor: '',
      categoria: '',
      anio: '',
      editorial: '',
      descripcion: '',
      disponible: true,
    });
    setMostrarForm(true);
  };

  const abrirEditar = (libro) => {
    const libroId = getLibroId(libro);
    setTabActiva('mongo');
    setEditandoId(libroId);
    reset({
      titulo: libro.titulo || '',
      autor: libro.autor || '',
      categoria: libro.categoria || '',
      anio: libro.anio ?? '',
      editorial: libro.editorial || '',
      descripcion: libro.descripcion || '',
      disponible: libro.disponible ?? true,
    });
    setMostrarForm(true);
  };

  const cancelarForm = () => {
    setMostrarForm(false);
    setEditandoId(null);
    reset();
  };

  const onSubmitLibro = async (data) => {
    setGuardando(true);
    const payload = {
      titulo: data.titulo.trim(),
      autor: data.autor.trim(),
      categoria: data.categoria?.trim() || 'General',
      anio: data.anio === '' || data.anio === null ? null : Number(data.anio),
      editorial: data.editorial?.trim() || '',
      descripcion: data.descripcion?.trim() || '',
      disponible: Boolean(data.disponible),
    };

    try {
      if (editandoId) {
        const updated = await updateLibro(editandoId, payload);
        setLibrosMongo((prev) =>
          prev.map((item) => (getLibroId(item) === editandoId ? updated : item))
        );
        if (libroDetalle && getLibroId(libroDetalle) === editandoId) {
          setLibroDetalle(updated);
        }
        await Swal.fire({
          title: 'Libro actualizado',
          text: `"${updated.titulo}" se actualizó correctamente en MongoDB.`,
          icon: 'success',
          timer: 1800,
          showConfirmButton: false,
        });
      } else {
        const created = await createLibro(payload);
        setLibrosMongo((prev) => [created, ...prev]);
        await Swal.fire({
          title: 'Libro guardado',
          text: `"${created.titulo}" se registró correctamente en MongoDB.`,
          icon: 'success',
          timer: 1800,
          showConfirmButton: false,
        });
      }
      cancelarForm();
    } catch (err) {
      Swal.fire({
        title: 'Error al guardar',
        text: err.message || 'No se pudo guardar el libro.',
        icon: 'error',
      });
    } finally {
      setGuardando(false);
    }
  };

  const importarAMongo = async (libroExterno) => {
    try {
      const created = await createLibro({
        titulo: libroExterno.titulo,
        autor: libroExterno.autor,
        categoria: libroExterno.categoria || 'Catálogo 8001',
        anio: libroExterno.anio ? Number(libroExterno.anio) : null,
        editorial: libroExterno.editorial || '',
        descripcion: libroExterno.descripcion || '',
        disponible: libroExterno.disponible ?? true,
      });
      setLibrosMongo((prev) => [created, ...prev]);
      Swal.fire({
        title: 'Importado a MongoDB',
        text: `"${created.titulo}" se guardó en tu colección de MongoDB.`,
        icon: 'success',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        title: 'No se pudo importar',
        text: err.message || 'Error al guardar el libro en MongoDB.',
        icon: 'error',
      });
    }
  };

  const handleEliminar = (libro) => {
    const libroId = getLibroId(libro);
    Swal.fire({
      title: '¿Eliminar libro?',
      text: `Se eliminará "${libro.titulo}" de MongoDB.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (!result.isConfirmed) return;
      try {
        await deleteLibro(libroId);
        setLibrosMongo((prev) => prev.filter((item) => getLibroId(item) !== libroId));
        if (id && id === libroId) {
          setLibroDetalle(null);
          navigate('/libros', { replace: true });
        }
        Swal.fire({
          title: 'Eliminado',
          text: 'El libro fue eliminado correctamente.',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
        });
      } catch (err) {
        Swal.fire({
          title: 'Error al eliminar',
          text: err.message || 'No se pudo eliminar el libro.',
          icon: 'error',
        });
      }
    });
  };

  const filtrarLibros = (lista) => {
    if (!busqueda.trim()) return lista;
    const term = busqueda.toLowerCase();
    return lista.filter(
      (b) =>
        (b.titulo || '').toLowerCase().includes(term) ||
        (b.autor || '').toLowerCase().includes(term) ||
        (b.categoria || '').toLowerCase().includes(term) ||
        (b.editorial || '').toLowerCase().includes(term)
    );
  };

  const externosFiltrados = filtrarLibros(catalogoExterno);
  const mongoFiltrados = filtrarLibros(librosMongo);

  return (
    <div className="container py-4">
      {/* Encabezado de sesión (estilo Proyecto-2-Final) */}
      <div className="card shadow border-0 rounded-4 p-4 mb-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
          <div className="text-center text-md-start">
            <h1 className="h3 fw-bold mb-1">
              {logged && nombreUsuario ? `Bienvenido, ${nombreUsuario}` : 'API de Libros'}
            </h1>
            <p className="text-muted small mb-0">
              Sesión iniciada • API de Libros (Laravel + MongoDB + Catálogo 8001)
            </p>
          </div>

          <div className="d-flex flex-wrap justify-content-center gap-2">
            <button
              type="button"
              onClick={logout}
              className="btn btn-outline-danger btn-sm px-3"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>
      </div>

      {/* Detalle de un libro en MongoDB cuando la ruta es /libro/:id */}
      {id && libroDetalle && (
        <div className="card shadow border-0 rounded-4 p-4 mb-4 border-start border-primary border-4">
          <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
            <div>
              <span className="badge text-bg-primary me-2">
                {libroDetalle.categoria || 'General'}
              </span>
              <span
                className={`badge ${
                  libroDetalle.disponible ? 'text-bg-success' : 'text-bg-secondary'
                }`}
              >
                {libroDetalle.disponible ? 'Disponible' : 'No disponible'}
              </span>
              <h2 className="h4 fw-bold mt-2 mb-1">{libroDetalle.titulo}</h2>
              <p className="text-muted small mb-0">
                Autor: <strong>{libroDetalle.autor}</strong>
                {libroDetalle.anio ? ` • ${libroDetalle.anio}` : ''}
                {libroDetalle.editorial ? ` • ${libroDetalle.editorial}` : ''}
              </p>
            </div>
            <NavLink to="/libros" className="btn btn-outline-secondary btn-sm">
              Volver al catálogo
            </NavLink>
          </div>
          <p className="my-3">
            {libroDetalle.descripcion || 'Sin descripción registrada.'}
          </p>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={() => abrirEditar(libroDetalle)}
            >
              Editar
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={() => handleEliminar(libroDetalle)}
            >
              Eliminar
            </button>
          </div>
        </div>
      )}

      {/* Panel principal de la API de Libros */}
      <div className="card shadow border-0 rounded-4 p-4">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
          <ul className="nav nav-pills gap-2">
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link btn-sm ${tabActiva === 'externo' ? 'active' : ''}`}
                onClick={() => setTabActiva('externo')}
              >
                Catálogo API 8001 ({catalogoExterno.length})
              </button>
            </li>
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link btn-sm ${tabActiva === 'mongo' ? 'active' : ''}`}
                onClick={() => setTabActiva('mongo')}
              >
                Libros MongoDB ({librosMongo.length})
              </button>
            </li>
          </ul>

          <div className="d-flex flex-wrap gap-2">
            <input
              type="search"
              className="form-control form-control-sm"
              style={{ maxWidth: '220px' }}
              placeholder="Buscar título, autor..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={tabActiva === 'externo' ? recargarExterno : recargarMongo}
            >
              Recargar
            </button>
            <button
              type="button"
              className="btn btn-success btn-sm"
              onClick={mostrarForm && !editandoId ? cancelarForm : abrirNuevo}
            >
              {mostrarForm && !editandoId ? 'Cerrar formulario' : '+ Nuevo Libro'}
            </button>
          </div>
        </div>

        {/* Formulario Crear / Editar Libro en MongoDB */}
        {mostrarForm && (
          <div className="card border-0 bg-body-tertiary rounded-3 p-3 mb-4">
            <h2 className="h6 fw-bold mb-3">
              {editandoId ? 'Editar Libro en MongoDB' : 'Registrar Nuevo Libro en MongoDB'}
            </h2>
            <form onSubmit={handleSubmit(onSubmitLibro)}>
              <div className="row g-3">
                <div className="col-md-5">
                  <label htmlFor="libro-titulo" className="form-label small fw-medium">
                    Título *
                  </label>
                  <input
                    id="libro-titulo"
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. Cien años de soledad"
                    disabled={guardando}
                    {...register('titulo', { required: 'El título es requerido.' })}
                  />
                  {errors.titulo && (
                    <p className="text-danger small mt-1 mb-0">{errors.titulo.message}</p>
                  )}
                </div>

                <div className="col-md-4">
                  <label htmlFor="libro-autor" className="form-label small fw-medium">
                    Autor *
                  </label>
                  <input
                    id="libro-autor"
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Ej. Gabriel García Márquez"
                    disabled={guardando}
                    {...register('autor', { required: 'El autor es requerido.' })}
                  />
                  {errors.autor && (
                    <p className="text-danger small mt-1 mb-0">{errors.autor.message}</p>
                  )}
                </div>

                <div className="col-md-3">
                  <label htmlFor="libro-categoria" className="form-label small fw-medium">
                    Categoría
                  </label>
                  <input
                    id="libro-categoria"
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Novela, Ciencia..."
                    disabled={guardando}
                    {...register('categoria')}
                  />
                </div>

                <div className="col-md-3">
                  <label htmlFor="libro-anio" className="form-label small fw-medium">
                    Año
                  </label>
                  <input
                    id="libro-anio"
                    type="number"
                    min="1000"
                    max="2100"
                    className="form-control form-control-sm"
                    placeholder="2024"
                    disabled={guardando}
                    {...register('anio')}
                  />
                </div>

                <div className="col-md-5">
                  <label htmlFor="libro-editorial" className="form-label small fw-medium">
                    Editorial
                  </label>
                  <input
                    id="libro-editorial"
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Editorial opcional"
                    disabled={guardando}
                    {...register('editorial')}
                  />
                </div>

                <div className="col-md-4 d-flex align-items-end">
                  <div className="form-check mb-1">
                    <input
                      id="libro-disponible"
                      type="checkbox"
                      className="form-check-input"
                      disabled={guardando}
                      {...register('disponible')}
                    />
                    <label htmlFor="libro-disponible" className="form-check-label small">
                      Disponible
                    </label>
                  </div>
                </div>

                <div className="col-12">
                  <label htmlFor="libro-descripcion" className="form-label small fw-medium">
                    Descripción
                  </label>
                  <textarea
                    id="libro-descripcion"
                    rows="2"
                    className="form-control form-control-sm"
                    placeholder="Sinopsis o notas del libro..."
                    disabled={guardando}
                    {...register('descripcion')}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 mt-3">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={cancelarForm}
                  disabled={guardando}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`btn btn-sm ${editandoId ? 'btn-primary' : 'btn-success'}`}
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando...'
                    : editandoId
                      ? 'Guardar Cambios'
                      : 'Guardar Libro'}
                </button>
              </div>
            </form>
          </div>
        )}

        <hr className="my-3" />

        {/* Pestaña 1: Catálogo externo (puerto 8001 vía /api/catalogo-libros) */}
        {tabActiva === 'externo' && (
          <>
            {cargandoExterno && (
              <div className="text-center py-4">
                <div className="spinner-border text-primary mb-2" role="status" />
                <p className="text-muted small mb-0">
                  Consultando <code>/api/catalogo-libros</code> (puerto 8001)...
                </p>
              </div>
            )}

            {!cargandoExterno && errorExterno && (
              <div className="alert alert-warning d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-0">
                <div>
                  <strong>API externa (puerto 8001) no disponible:</strong> {errorExterno}
                  <div className="small text-muted mt-1">
                    Puedes usar el CRUD de libros en MongoDB mientras el servicio del puerto
                    8001 esté apagado.
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    onClick={recargarExterno}
                  >
                    Reintentar
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setTabActiva('mongo')}
                  >
                    Ir a MongoDB
                  </button>
                </div>
              </div>
            )}

            {!cargandoExterno && !errorExterno && externosFiltrados.length === 0 && (
              <p className="text-center text-muted py-4 mb-0">
                No hay libros disponibles en la API externa.
              </p>
            )}

            {!cargandoExterno && !errorExterno && externosFiltrados.length > 0 && (
              <div className="row g-3">
                {externosFiltrados.map((libro) => (
                  <div key={libro.id} className="col-sm-6 col-lg-4">
                    <div className="card h-100 border-0 bg-body-tertiary rounded-3 p-3 d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <span className="badge text-bg-info">{libro.categoria}</span>
                        {libro.anio && (
                          <span className="badge text-bg-light border">{libro.anio}</span>
                        )}
                      </div>
                      <h3 className="h6 fw-bold mb-1">{libro.titulo}</h3>
                      <p className="text-primary small fw-medium mb-2">{libro.autor}</p>
                      <p className="text-muted small flex-grow-1 mb-3">
                        {libro.descripcion || 'Sin descripción.'}
                      </p>
                      <button
                        type="button"
                        className="btn btn-outline-success btn-sm w-100 mt-auto"
                        onClick={() => importarAMongo(libro)}
                      >
                        Guardar copia en MongoDB
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Pestaña 2: CRUD de Libros en MongoDB */}
        {tabActiva === 'mongo' && (
          <>
            {errorExterno && !errorMongo && (
              <div className="alert alert-light border small d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <span>
                  El servicio externo del puerto 8001 no está activo; trabajando con tu
                  colección <code>libros</code> en MongoDB.
                </span>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={recargarExterno}
                >
                  Probar puerto 8001
                </button>
              </div>
            )}

            {cargandoMongo && (
              <div className="text-center py-4">
                <div className="spinner-border text-primary mb-2" role="status" />
                <p className="text-muted small mb-0">Cargando libros desde MongoDB...</p>
              </div>
            )}

            {!cargandoMongo && errorMongo && (
              <div className="alert alert-danger mb-0" role="alert">
                <strong>Error de conexión:</strong> {errorMongo}
              </div>
            )}

            {!cargandoMongo && !errorMongo && mongoFiltrados.length === 0 && (
              <div className="text-center py-4 text-muted">
                <p className="mb-2">
                  {busqueda
                    ? 'No se encontraron libros que coincidan con tu búsqueda.'
                    : 'Aún no hay libros guardados en MongoDB.'}
                </p>
                {!busqueda && (
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    onClick={abrirNuevo}
                  >
                    Agregar el primer libro
                  </button>
                )}
              </div>
            )}

            {!cargandoMongo && !errorMongo && mongoFiltrados.length > 0 && (
              <div className="row g-3">
                {mongoFiltrados.map((libro) => {
                  const libroId = getLibroId(libro);
                  return (
                    <div key={libroId} className="col-sm-6 col-lg-4">
                      <div className="card h-100 border-0 bg-body-tertiary rounded-3 p-3 d-flex flex-column">
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                          <span className="badge text-bg-secondary">
                            {libro.categoria || 'General'}
                          </span>
                          <span
                            className={`badge ${
                              libro.disponible ? 'text-bg-success' : 'text-bg-light border'
                            }`}
                          >
                            {libro.disponible ? 'Disponible' : 'No disponible'}
                          </span>
                        </div>

                        <h3 className="h6 fw-bold mb-1">{libro.titulo}</h3>
                        <p className="text-primary small fw-medium mb-1">
                          {libro.autor}
                          {libro.anio ? ` (${libro.anio})` : ''}
                        </p>
                        {libro.editorial && (
                          <p className="text-muted small mb-2">Editorial: {libro.editorial}</p>
                        )}
                        <p className="text-muted small flex-grow-1 mb-3">
                          {libro.descripcion || 'Sin descripción.'}
                        </p>

                        <div className="d-flex gap-2 mt-auto">
                          <NavLink
                            to={`/libro/${encodeURIComponent(libroId)}`}
                            className="btn btn-outline-primary btn-sm flex-fill"
                          >
                            Ver
                          </NavLink>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm flex-fill"
                            onClick={() => abrirEditar(libro)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm flex-fill"
                            onClick={() => handleEliminar(libro)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Libros;

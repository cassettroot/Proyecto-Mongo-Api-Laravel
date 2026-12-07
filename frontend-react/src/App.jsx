import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Libros from './pages/Libros';
import Error from './pages/Error';
import RutasPrivadas from './routes/RutasPrivadas';
import RutasPublicas from './routes/RutasPublicas';

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Vista 1: Login */}
        <Route
          path="/login"
          element={
            <RutasPublicas>
              <Login />
            </RutasPublicas>
          }
        />

        {/* Vista 2: Registro */}
        <Route
          path="/registro"
          element={
            <RutasPublicas>
              <Register />
            </RutasPublicas>
          }
        />

        {/* Vista 3: API de Libros */}
        <Route
          path="/libros"
          element={
            <RutasPrivadas>
              <Libros />
            </RutasPrivadas>
          }
        />
        <Route
          path="/libro/:id"
          element={
            <RutasPrivadas>
              <Libros />
            </RutasPrivadas>
          }
        />
        <Route
          path="/"
          element={
            <RutasPrivadas>
              <Navigate to="/libros" replace />
            </RutasPrivadas>
          }
        />

        <Route path="*" element={<Error />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;

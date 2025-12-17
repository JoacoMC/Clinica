// UBICACIÓN: src/App.jsx
import React, { useState, useEffect } from 'react';
import './App.css';

// Importación de Componentes
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Personas from './components/Personas';
import Causas from './components/Causas';
import Login from './components/Login';
import AdminUsuarios from './components/AdminUsuarios';
import GestionCasos from './components/GestionCasos';
import AgendaEstudiante from './components/AgendaEstudiante';
import SeguimientoFolio from './components/SeguimientoFolio';
import Auditoria from './components/Auditoria';

function App() {
  const [user, setUser] = useState(null);
  const [activeSection, setActiveSection] = useState('dashboard');

  // Recuperar sesión al recargar
  useEffect(() => {
    const storedUser = localStorage.getItem('clinicaUser');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('clinicaUser', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('clinicaUser');
    setActiveSection('dashboard');
  };

  // Renderizado dinámico de secciones
  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard': 
        // ¡AQUÍ ESTÁ EL CAMBIO IMPORTANTE!
        // Pasamos el rol y la función para cambiar de sección
        return <Dashboard userRole={user.rol} setActiveSection={setActiveSection} />;

      case 'personas': 
        return <Personas userRole={user.rol} />;

      case 'causas': 
        return <Causas userRole={user.rol} />;

      case 'gestion_casos': 
        return <GestionCasos userRole={user.rol} />;

      case 'agenda_estudiante': 
        return <AgendaEstudiante userId={user.id} userRole={user.rol} />;

      case 'seguimiento_folio': 
        return <SeguimientoFolio userId={user.id} userRole={user.rol} />;

      case 'admin_usuarios': 
        return <AdminUsuarios />;

      case 'auditoria':
        return <Auditoria />;

      default: 
        return <Dashboard userRole={user.rol} setActiveSection={setActiveSection} />;
    }
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-container">
        
        {/* SIDEBAR WRAPPER */}
        <div className="sidebar-wrapper">
            <Sidebar 
                activeSection={activeSection} 
                setActiveSection={setActiveSection} 
                userRole={user.rol} 
                onLogout={handleLogout}
            />
        </div>

        {/* CONTENT WRAPPER */}
        <div className="content-wrapper">
            {/* Header simple con info del usuario */}
            <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-2">
                <h3 className="m-0" style={{color: '#1a2b49'}}>Sistema Clínica Jurídica</h3>
                <div className="text-end">
                    <small className="text-muted d-block">Conectado como:</small>
                    <strong>{user.nombre}</strong> 
                    <span className="badge bg-secondary ms-2 text-uppercase">{user.rol.replace('_', ' ')}</span>
                </div>
            </div>
            
            {/* Contenido Principal */}
            {renderContent()} 
        </div>

    </div>
  );
}

export default App;
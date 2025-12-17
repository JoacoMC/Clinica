// UBICACIÓN: src/components/Sidebar.jsx
import React from 'react';
import logo from '../assets/balanza.png'; 

const Sidebar = ({ activeSection, setActiveSection, userRole, onLogout }) => {
  const rol = userRole ? userRole.toLowerCase().trim() : '';

  const isAdmin = rol === 'administrador';
  const isDirector = rol === 'directora';
  const isSupervisor = rol === 'supervisor';
  const isSecretaria = rol === 'secretaria';
  const isEstudiante = rol === 'estudiante';
  const isPersonaAtendida = rol === 'persona_atendida';

  // Visibilidad de Menús
  const showMenuInterno = isAdmin || isDirector || isSupervisor || isSecretaria || isEstudiante;
  const showMenuCliente = isPersonaAtendida;
  const showAdmin = isAdmin;

  return (
    <div className="d-flex flex-column justify-content-between h-100">
      <div>
        {/* LOGO */}
        <div className="p-4 text-center border-bottom border-secondary">
             <div className="mb-3">
                <img src={logo} alt="Logo" className="rounded-circle border border-2 border-white shadow-sm"
                    style={{ width: '80px', height: '80px', objectFit: 'cover' }} />
            </div>
            <h5 className="fw-bold mb-0 text-white">Clínica Jurídica</h5>
            <small className="text-info text-uppercase" style={{fontSize: '0.75rem'}}>
                {rol.replace('_', ' ')}
            </small>
        </div>

        {/* NAVEGACIÓN */}
        <nav className="mt-3 sidebar-nav">
            <a onClick={() => setActiveSection('dashboard')} className={activeSection==='dashboard'?'active':''}>
                <i className="bi bi-speedometer2 me-2"></i> Inicio
            </a>

            {showMenuInterno && (
                <>
                    <a onClick={() => setActiveSection('personas')} className={activeSection==='personas'?'active':''}>
                        <i className="bi bi-people-fill me-2"></i> Personas
                    </a>
                    
                    {(isAdmin || isDirector || isSupervisor || isSecretaria) && (
                        <a onClick={() => setActiveSection('gestion_casos')} className={activeSection==='gestion_casos'?'active':''}>
                            <i className="bi bi-inbox-fill me-2"></i> Gestión Casos
                        </a>
                    )}

                    <a onClick={() => setActiveSection('causas')} className={activeSection==='causas'?'active':''}>
                        <i className="bi bi-briefcase-fill me-2"></i> Causas (Trib.)
                    </a>

                    <a onClick={() => setActiveSection('agenda_estudiante')} className={activeSection==='agenda_estudiante'?'active':''}>
                        <i className="bi bi-calendar-check me-2"></i> Agenda Interna
                    </a>
                </>
            )}

            {showMenuCliente && (
                <div className="mt-3">
                    <div className="text-light opacity-50 px-3 small text-uppercase mb-1 fw-bold">Tu Portal</div>
                    <a onClick={() => setActiveSection('seguimiento_folio')} className={activeSection==='seguimiento_folio'?'active':''}>
                        <i className="bi bi-folder2-open me-2"></i> Mis Folios
                    </a>
                </div>
            )}

            {/* SECCIÓN ADMIN CON COLORES ESPECÍFICOS */}
            {showAdmin && (
                <div className="mt-4 px-3">
                    {/* Título ADMIN visible */}
                    <div className="admin-header text-uppercase small">
                        Administración
                    </div>
                    
                    {/* Link Usuarios AMARILLO */}
                    <a onClick={() => setActiveSection('admin_usuarios')} 
                       className={`link-usuarios ${activeSection==='admin_usuarios'?'active':''}`}
                       style={{paddingLeft: '10px'}}>
                        <i className="bi bi-people-fill me-2"></i> Usuarios
                    </a>

                    <a onClick={() => setActiveSection('auditoria')} 
                       className={activeSection==='auditoria'?'active text-info':'text-info'}
                       style={{paddingLeft: '10px'}}>
                        <i className="bi bi-eye me-2"></i> Auditoría
                    </a>
                </div>
            )}
        </nav>
      </div>
      
      <div className="p-3 border-top border-secondary">
        <button onClick={onLogout} className="btn btn-outline-light w-100">
            <i className="bi bi-box-arrow-left me-2"></i> Cerrar Sesión
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
// UBICACIÓN: src/components/Dashboard.jsx
import React, { useState, useEffect } from 'react';

const Dashboard = ({ userRole, setActiveSection }) => {
  const [stats, setStats] = useState({ causasActivas: 0, proximasAudiencias: 0, solicitudesNuevas: 0 });
  const [agenda, setAgenda] = useState([]);

  // Normalizamos el rol para evitar errores de mayúsculas
  const rol = userRole ? userRole.toLowerCase().trim() : '';

  useEffect(() => {
    // Carga de Estadísticas
    fetch('http://localhost:3000/api/dashboard/stats')
      .then(r => r.json()).then(setStats).catch(console.error);
    
    // Carga de Agenda Global
    fetch('http://localhost:3000/api/dashboard/agenda')
      .then(r => r.json()).then(setAgenda).catch(console.error);
  }, []);

  // --- LÓGICA: QUÉ BOTONES MOSTRAR SEGÚN EL ROL ---
  const renderQuickActions = () => {
    // CASO 1: Secretaria o Admin
    if (rol === 'secretaria' || rol === 'administrador') {
        return (
            <>
                <button className="btn btn-light text-primary fw-bold text-start p-3 mb-2 w-100 shadow-sm" onClick={() => setActiveSection('personas')}>
                    <i className="bi bi-person-plus-fill me-2"></i> Ingresar Persona
                    <small className="d-block fw-normal text-muted mt-1">Registrar nuevo cliente en el sistema</small>
                </button>
                <button className="btn btn-outline-light text-start p-3 w-100" onClick={() => setActiveSection('gestion_casos')}>
                    <i className="bi bi-folder-plus me-2"></i> Nuevo Caso
                    <small className="d-block fw-normal opacity-75 mt-1">Crear folio y asignar estudiante</small>
                </button>
            </>
        );
    } 
    
    // CASO 2: Estudiante
    if (rol === 'estudiante') {
        return (
            <>
                <button className="btn btn-light text-primary fw-bold text-start p-3 mb-2 w-100 shadow-sm" onClick={() => setActiveSection('agenda_estudiante')}>
                    <i className="bi bi-calendar-check-fill me-2"></i> Mi Agenda
                    <small className="d-block fw-normal text-muted mt-1">Ver mis entrevistas y plazos</small>
                </button>
                <button className="btn btn-outline-light text-start p-3 w-100" onClick={() => setActiveSection('agenda_estudiante')}>
                    <i className="bi bi-briefcase-fill me-2"></i> Mis Casos
                    <small className="d-block fw-normal opacity-75 mt-1">Gestionar expedientes asignados</small>
                </button>
            </>
        );
    }

    // CASO 3: Dirección / Supervisión
    if (rol === 'directora' || rol === 'supervisor') {
        return (
            <>
                <button className="btn btn-light text-primary fw-bold text-start p-3 mb-2 w-100 shadow-sm" onClick={() => setActiveSection('gestion_casos')}>
                    <i className="bi bi-check-circle-fill me-2"></i> Revisar Casos
                    <small className="d-block fw-normal text-muted mt-1">Control de admisibilidad y asignación</small>
                </button>
                <button className="btn btn-outline-light text-start p-3 w-100" onClick={() => setActiveSection('causas')}>
                    <i className="bi bi-bank2 me-2"></i> Tribunales
                    <small className="d-block fw-normal opacity-75 mt-1">Ver causas judiciales en curso</small>
                </button>
            </>
        );
    }

    // CASO 4: Persona Atendida (Cliente)
    if (rol === 'persona_atendida') {
        return (
            <button className="btn btn-light text-primary fw-bold text-start p-3 w-100 shadow-sm" onClick={() => setActiveSection('seguimiento_folio')}>
                <i className="bi bi-folder2-open me-2"></i> Ir a Mis Folios
                <small className="d-block fw-normal text-muted mt-1">Ver estado, agenda y subir documentos</small>
            </button>
        );
    }

    // Default
    return <p className="text-white opacity-50 small">Seleccione una opción del menú lateral.</p>;
  };

  return (
    <div className="fade-in">
      {/* HEADER DASHBOARD */}
      <div className="mb-4 pb-3 border-bottom d-flex justify-content-between align-items-end">
        <div>
            <h2 className="text-primary fw-bold">Panel de Control</h2>
            <p className="text-muted mb-0">Resumen de actividad y gestión diaria.</p>
        </div>
        {/* Badge del Rol */}
        <span className="badge bg-secondary text-uppercase px-3 py-2 shadow-sm">
            {rol.replace('_', ' ')}
        </span>
      </div>

      {/* TARJETAS DE ESTADÍSTICAS */}
      <div className="row g-4 mb-5">
        <div className="col-md-4">
          <div className="card shadow-sm border-0 h-100" style={{borderLeft: '5px solid #1a2b49'}}>
            <div className="card-body d-flex align-items-center justify-content-between p-4">
              <div>
                <h6 className="text-muted text-uppercase fw-bold mb-2" style={{fontSize: '0.8rem'}}>Casos Activos</h6>
                <h2 className="mb-0 fw-bold text-dark">{stats.causasActivas}</h2>
              </div>
              <div className="bg-light rounded-circle p-3 text-primary">
                <i className="bi bi-briefcase-fill fs-3"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm border-0 h-100" style={{borderLeft: '5px solid #bfa16d'}}>
            <div className="card-body d-flex align-items-center justify-content-between p-4">
              <div>
                <h6 className="text-muted text-uppercase fw-bold mb-2" style={{fontSize: '0.8rem'}}>Próximas Audiencias</h6>
                <h2 className="mb-0 fw-bold text-dark">{stats.proximasAudiencias}</h2>
              </div>
              <div className="bg-light rounded-circle p-3" style={{color: '#bfa16d'}}>
                <i className="bi bi-gavel fs-3"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm border-0 h-100" style={{borderLeft: '5px solid #27ae60'}}>
            <div className="card-body d-flex align-items-center justify-content-between p-4">
              <div>
                <h6 className="text-muted text-uppercase fw-bold mb-2" style={{fontSize: '0.8rem'}}>Solicitudes Nuevas</h6>
                <h2 className="mb-0 fw-bold text-dark">{stats.solicitudesNuevas}</h2>
              </div>
              <div className="bg-light rounded-circle p-3 text-success">
                <i className="bi bi-person-plus-fill fs-3"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row">
        {/* TABLA DE AGENDA GLOBAL */}
        <div className="col-lg-8">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white py-3 border-bottom-0 d-flex align-items-center">
              <h5 className="mb-0 text-primary fw-bold"><i className="bi bi-calendar-week me-2"></i> Agenda Global (Próximos Eventos)</h5>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">Fecha</th>
                    <th>Evento</th>
                    <th>Caso / Cliente</th>
                    <th>Responsable</th>
                  </tr>
                </thead>
                <tbody>
                  {agenda.map(ev => (
                    <tr key={ev.id}>
                      <td className="ps-4">
                        <div className="fw-bold text-dark">{new Date(ev.fecha_hora).toLocaleDateString()}</div>
                        <small className="text-muted">{new Date(ev.fecha_hora).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</small>
                      </td>
                      <td>
                        <span className={`badge ${ev.tipo==='audiencia'?'bg-danger':'bg-info text-dark'}`}>
                            {ev.tipo.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <span className="d-block fw-bold text-primary small">{ev.motivo}</span>
                        <small className="text-muted">{ev.p_nombres} {ev.p_apellidos}</small>
                      </td>
                      <td>
                        <span className="small bg-light border px-2 py-1 rounded text-nowrap">
                            {ev.responsable || 'Sin asignar'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {agenda.length === 0 && (
                    <tr>
                        <td colSpan="4" className="text-center py-5 text-muted fst-italic">
                            No hay eventos próximos en la agenda global.
                        </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: ACCESOS RÁPIDOS DINÁMICOS */}
        <div className="col-lg-4 mt-4 mt-lg-0">
            <div className="card shadow-sm border-0 bg-primary text-white h-100" 
                 style={{background: 'linear-gradient(135deg, #1a2b49 0%, #2c3e50 100%)'}}>
                <div className="card-body p-4">
                    <h5 className="fw-bold mb-3">
                        <i className="bi bi-lightning-charge-fill me-2 text-warning"></i> 
                        Accesos Rápidos
                    </h5>
                    <p className="opacity-75 mb-4 small">
                        Acciones frecuentes configuradas para tu perfil de <strong>{rol.replace('_', ' ')}</strong>:
                    </p>
                    
                    <div className="d-flex flex-column gap-2">
                        {renderQuickActions()}
                    </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
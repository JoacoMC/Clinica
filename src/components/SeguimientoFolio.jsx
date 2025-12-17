// UBICACIÓN: src/components/SeguimientoFolio.jsx
import React, { useState, useEffect } from 'react';
import GestorDocumentos from './GestorDocumentos';

// 1. Subcomponente de Agenda (Solo Lectura para el Cliente)
const AgendaCliente = ({ casoId }) => {
    const [citas, setCitas] = useState([]);

    useEffect(() => {
        // Cargar citas del caso
        fetch(`http://localhost:3000/api/entrevistas/${casoId}`)
            .then(r => r.json())
            .then(data => {
                // Filtramos solo las futuras o mostramos todas ordenadas
                setCitas(data);
            })
            .catch(err => console.error("Error cargando agenda", err));
    }, [casoId]);

    if (citas.length === 0) {
        return (
            <div className="alert alert-light border text-center text-muted small py-2 mb-0">
                <i className="bi bi-calendar-x me-2"></i>
                No hay citas ni audiencias programadas próximamente.
            </div>
        );
    }

    return (
        <div className="list-group list-group-flush shadow-sm rounded">
            {citas.map((cita) => (
                <div key={cita.id} className="list-group-item list-group-item-action flex-column align-items-start border-start border-4 border-primary">
                    <div className="d-flex w-100 justify-content-between">
                        <h6 className="mb-1 text-primary fw-bold">
                            <i className="bi bi-calendar-event me-2"></i>
                            {new Date(cita.fecha_hora).toLocaleDateString()}
                        </h6>
                        <small className="text-muted">
                            {new Date(cita.fecha_hora).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} hrs
                        </small>
                    </div>
                    <div className="mb-1">
                        <span className={`badge me-2 ${cita.tipo === 'audiencia' ? 'bg-danger' : 'bg-info text-dark'}`}>
                            {cita.tipo.toUpperCase()}
                        </span>
                        <small className="text-dark">{cita.observaciones || 'Sin detalles adicionales.'}</small>
                    </div>
                </div>
            ))}
        </div>
    );
};

// 2. Componente Principal del Portal
const SeguimientoFolio = ({ userId, userRole }) => {
    const [misCasos, setMisCasos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;
        setLoading(true);
        // Traer casos vinculados al email del usuario
        fetch(`http://localhost:3000/api/mis-casos?userId=${userId}`)
            .then(r => r.json())
            .then(data => {
                setMisCasos(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Error cargando folio", err);
                setLoading(false);
            });
    }, [userId]);

    const downloadPDF = (casoId) => {
        window.open(`http://localhost:3000/api/casos/${casoId}/pdf`, '_blank');
    };

    if (loading) return <div className="text-center p-5"><div className="spinner-border text-primary"></div><p>Cargando sus datos...</p></div>;

    return (
        <div className="content-section">
            <h2 className="mb-4 text-primary">
                <i className="bi bi-person-badge me-2"></i> Mi Portal y Folios
            </h2>

            {misCasos.length === 0 ? (
                <div className="alert alert-warning text-center p-5 shadow-sm">
                    <h4>No tiene casos activos</h4>
                    <p>Su cuenta no está vinculada a ningún folio en curso.</p>
                </div>
            ) : (
                <div className="row">
                    {misCasos.map(caso => (
                        <div key={caso.id} className="col-12 mb-5">
                            <div className="card shadow border-0 overflow-hidden">
                                {/* Encabezado del Folio */}
                                <div className="card-header bg-primary text-white p-3 d-flex justify-content-between align-items-center">
                                    <div>
                                        <h5 className="mb-0 fw-bold">FOLIO: {caso.folio || 'S/N'}</h5>
                                        <small className="opacity-75">{caso.motivo}</small>
                                    </div>
                                    <button 
                                        className="btn btn-light text-primary fw-bold btn-sm shadow-sm"
                                        onClick={() => downloadPDF(caso.id)}
                                    >
                                        <i className="bi bi-download me-2"></i> Descargar Ficha PDF
                                    </button>
                                </div>

                                <div className="card-body bg-light">
                                    <div className="row g-4">
                                        {/* COLUMNA IZQUIERDA: DETALLES Y AGENDA */}
                                        <div className="col-lg-4 col-md-5">
                                            {/* Detalles */}
                                            <div className="bg-white p-3 rounded shadow-sm mb-4">
                                                <h6 className="text-muted fw-bold border-bottom pb-2 mb-3">INFORMACIÓN DEL CASO</h6>
                                                <p className="mb-1"><strong>Estado:</strong> <span className="badge bg-success">{caso.estado}</span></p>
                                                <p className="mb-1"><strong>Ingreso:</strong> {new Date(caso.fecha_ingreso).toLocaleDateString()}</p>
                                                <p className="mb-1"><strong>Responsable:</strong> {caso.estudiante_nombre || 'Por asignar'}</p>
                                                <div className="alert alert-secondary mt-3 mb-0 py-2 px-3 small">
                                                    {caso.descripcion}
                                                </div>
                                            </div>

                                            {/* AGENDA - Aquí se muestran los recordatorios */}
                                            <div className="bg-white p-3 rounded shadow-sm">
                                                <h6 className="text-primary fw-bold border-bottom pb-2 mb-3">
                                                    <i className="bi bi-clock-history me-2"></i> 
                                                    PRÓXIMOS EVENTOS
                                                </h6>
                                                <AgendaCliente casoId={caso.id} />
                                            </div>
                                        </div>

                                        {/* COLUMNA DERECHA: DOCUMENTOS */}
                                        <div className="col-lg-8 col-md-7">
                                            <div className="bg-white p-3 rounded shadow-sm h-100">
                                                <GestorDocumentos 
                                                    casoId={caso.id} 
                                                    userRole={userRole} 
                                                    userId={userId} 
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default SeguimientoFolio;
import React, { useState, useEffect } from 'react';
import GestorDocumentos from './GestorDocumentos';
import Swal from 'sweetalert2';

const AgendaEstudiante = ({ userId, userRole }) => {
    const [casos, setCasos] = useState([]);
    const [filteredCasos, setFilteredCasos] = useState([]); // Para la búsqueda
    const [searchTerm, setSearchTerm] = useState('');
    
    const [selectedCaso, setSelectedCaso] = useState(null);
    const [entrevistas, setEntrevistas] = useState([]);
    const [nuevaAgenda, setNuevaAgenda] = useState({ fecha: '', hora: '', tipo: 'entrevista', obs: '' });

    // Permiso: ¿Puede ver TODOS los casos? (Secretaria, Admin, Director, Supervisor)
    const canViewAll = ['secretaria', 'administrador', 'directora', 'supervisor'].includes(userRole ? userRole.toLowerCase() : '');

    useEffect(() => {
        if (canViewAll) {
            // Secretaria ve TODOS los casos para poder agendar a cualquiera
            fetch('http://localhost:3000/api/casos')
                .then(r => r.json())
                .then(data => { setCasos(data); setFilteredCasos(data); });
        } else {
            // Estudiante ve solo los SUYOS
            fetch(`http://localhost:3000/api/casos/asignados/${userId}`)
                .then(r => r.json())
                .then(data => { setCasos(data); setFilteredCasos(data); });
        }
    }, [userId, userRole, canViewAll]);

    // Filtro de búsqueda
    useEffect(() => {
        const term = searchTerm.toLowerCase();
        const filtrados = casos.filter(c => 
            (c.p_nombres && c.p_nombres.toLowerCase().includes(term)) ||
            (c.p_apellidos && c.p_apellidos.toLowerCase().includes(term)) ||
            (c.folio && c.folio.toLowerCase().includes(term))
        );
        setFilteredCasos(filtrados);
    }, [searchTerm, casos]);

    const handleSelectCaso = async (caso) => {
        setSelectedCaso(caso);
        const res = await fetch(`http://localhost:3000/api/entrevistas/${caso.id}`);
        setEntrevistas(await res.json());
    };

    const handleAgendar = async (e) => {
        e.preventDefault();
        const fechaHora = `${nuevaAgenda.fecha}T${nuevaAgenda.hora}`;
        const response = await fetch('http://localhost:3000/api/entrevistas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fecha_hora: fechaHora,
                tipo: nuevaAgenda.tipo,
                observaciones: nuevaAgenda.obs,
                caso_id: selectedCaso.id
            })
        });

        if (response.ok) {
            Swal.fire('Agendado', 'La cita se guardó correctamente', 'success');
            setNuevaAgenda({ fecha: '', hora: '', tipo: 'entrevista', obs: '' });
            handleSelectCaso(selectedCaso);
        } else {
            Swal.fire('Error', 'No se pudo agendar el evento', 'error');
        }
    };

    return (
        <div className="content-section fade-in">
            <h2 className="mb-4 text-primary">Gestión de Agenda y Casos</h2>
            
            <div className="row">
                {/* LISTA LATERAL DE CASOS */}
                <div className="col-md-4">
                    <div className="card shadow-sm border-0">
                        <div className="card-header bg-primary text-white">
                            <i className="bi bi-list-task me-2"></i> 
                            {canViewAll ? 'Todos los Casos (Global)' : 'Mis Casos Asignados'}
                        </div>
                        
                        {/* Buscador para la Secretaria */}
                        <div className="p-2 bg-light border-bottom">
                            <input 
                                type="text" 
                                className="form-control form-control-sm" 
                                placeholder="🔍 Buscar por nombre o folio..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>

                        <div className="list-group list-group-flush" style={{maxHeight: '500px', overflowY: 'auto'}}>
                            {filteredCasos.map(c => (
                                <button 
                                    key={c.id} 
                                    className={`list-group-item list-group-item-action ${selectedCaso?.id === c.id ? 'active' : ''}`}
                                    onClick={() => handleSelectCaso(c)}
                                >
                                    <div className="d-flex w-100 justify-content-between">
                                        <h6 className="mb-1 fw-bold">{c.p_nombres} {c.p_apellidos}</h6>
                                        <small className="opacity-75">{c.folio}</small>
                                    </div>
                                    <small className="d-block text-truncate mb-1">{c.motivo}</small>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span className={`badge ${c.estado === 'admisible' ? 'bg-success' : 'bg-secondary'}`} style={{fontSize: '0.65rem'}}>
                                            {c.estado}
                                        </span>
                                        {canViewAll && (
                                            <small style={{fontSize: '0.65rem'}} className="text-dark bg-light px-1 border rounded">
                                                Resp: {c.estudiante_nombre || 'Sin asignar'}
                                            </small>
                                        )}
                                    </div>
                                </button>
                            ))}
                            {filteredCasos.length === 0 && <div className="p-3 text-center text-muted small">No se encontraron casos.</div>}
                        </div>
                    </div>
                </div>

                {/* DETALLE Y ACCIONES */}
                <div className="col-md-8">
                    {selectedCaso ? (
                        <div className="card shadow border-0">
                            <div className="card-header bg-white border-bottom pb-0">
                                <ul className="nav nav-tabs card-header-tabs" id="myTab" role="tablist">
                                    <li className="nav-item">
                                        <a className="nav-link active fw-bold" id="agenda-tab" data-bs-toggle="tab" href="#agenda" role="tab">
                                            <i className="bi bi-calendar-check me-2"></i> Agenda / Citas
                                        </a>
                                    </li>
                                    <li className="nav-item">
                                        <a className="nav-link fw-bold" id="docs-tab" data-bs-toggle="tab" href="#docs" role="tab">
                                            <i className="bi bi-folder2-open me-2"></i> Documentos
                                        </a>
                                    </li>
                                </ul>
                            </div>
                            
                            <div className="card-body bg-light">
                                <div className="tab-content" id="myTabContent">
                                    {/* PESTAÑA AGENDA */}
                                    <div className="tab-pane fade show active" id="agenda" role="tabpanel">
                                        <div className="bg-white p-3 rounded shadow-sm mb-4">
                                            <h6 className="text-primary fw-bold mb-3">Agendar Nuevo Evento</h6>
                                            <form onSubmit={handleAgendar} className="row g-2">
                                                <div className="col-md-4">
                                                    <label className="small fw-bold">Fecha</label>
                                                    <input type="date" className="form-control form-control-sm" required value={nuevaAgenda.fecha} onChange={e => setNuevaAgenda({...nuevaAgenda, fecha: e.target.value})} />
                                                </div>
                                                <div className="col-md-3">
                                                    <label className="small fw-bold">Hora</label>
                                                    <input type="time" className="form-control form-control-sm" required value={nuevaAgenda.hora} onChange={e => setNuevaAgenda({...nuevaAgenda, hora: e.target.value})} />
                                                </div>
                                                <div className="col-md-3">
                                                    <label className="small fw-bold">Tipo</label>
                                                    <select className="form-select form-select-sm" value={nuevaAgenda.tipo} onChange={e => setNuevaAgenda({...nuevaAgenda, tipo: e.target.value})}>
                                                        <option value="entrevista">Entrevista</option>
                                                        <option value="audiencia">Audiencia</option>
                                                        <option value="terreno">Visita Terreno</option>
                                                        <option value="tramite">Trámite</option>
                                                    </select>
                                                </div>
                                                <div className="col-md-2 d-flex align-items-end">
                                                    <button type="submit" className="btn btn-sm btn-success w-100 fw-bold">Guardar</button>
                                                </div>
                                                <div className="col-12">
                                                    <input type="text" className="form-control form-control-sm" placeholder="Observaciones (Ej: Traer documentos...)" value={nuevaAgenda.obs} onChange={e => setNuevaAgenda({...nuevaAgenda, obs: e.target.value})} />
                                                </div>
                                            </form>
                                        </div>

                                        <div className="bg-white p-0 rounded shadow-sm overflow-hidden">
                                            <div className="p-3 border-bottom bg-light"><h6 className="mb-0 fw-bold">Historial de Eventos</h6></div>
                                            <ul className="list-group list-group-flush">
                                                {entrevistas.map(ev => (
                                                    <li key={ev.id} className="list-group-item d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <strong className="text-dark">{new Date(ev.fecha_hora).toLocaleDateString()}</strong> 
                                                            <span className="text-muted mx-2">|</span> 
                                                            {new Date(ev.fecha_hora).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                                                            <span className={`badge ms-2 ${ev.tipo === 'audiencia' ? 'bg-danger' : 'bg-info text-dark'}`}>{ev.tipo.toUpperCase()}</span>
                                                            <div className="small text-muted mt-1">{ev.observaciones}</div>
                                                        </div>
                                                    </li>
                                                ))}
                                                {entrevistas.length === 0 && <li className="list-group-item text-center text-muted p-4">No hay eventos agendados.</li>}
                                            </ul>
                                        </div>
                                    </div>

                                    {/* PESTAÑA DOCUMENTOS */}
                                    <div className="tab-pane fade" id="docs" role="tabpanel">
                                        <GestorDocumentos casoId={selectedCaso.id} userRole={userRole} userId={userId} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="alert alert-primary d-flex align-items-center p-4 shadow-sm">
                            <i className="bi bi-arrow-left-circle fs-2 me-3"></i>
                            <div>
                                <h5 className="mb-1 fw-bold">Seleccione un Caso</h5>
                                <span>Busque un usuario en la lista izquierda para gestionar su agenda o documentos.</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AgendaEstudiante;
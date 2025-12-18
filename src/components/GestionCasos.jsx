// UBICACIÓN: src/components/GestionCasos.jsx
import React, { useState, useEffect } from 'react';
import GestorDocumentos from './GestorDocumentos';
import Swal from 'sweetalert2'; // IMPORTAR SWEETALERT

const GestionCasos = ({ userRole }) => {
    const [casos, setCasos] = useState([]);
    const [personas, setPersonas] = useState([]); 
    const [supervisores, setSupervisores] = useState([]);
    const [estudiantes, setEstudiantes] = useState([]);
    const [editCaso, setEditCaso] = useState(null); 
    const [showCreate, setShowCreate] = useState(false); 
    const [newCaso, setNewCaso] = useState({ persona_id: '', motivo: '', descripcion: '' });

    // Obtener datos del usuario actual
    const currentUser = JSON.parse(localStorage.getItem('clinicaUser'));
    const currentUserId = currentUser?.id;

    useEffect(() => { fetchCasos(); fetchAux(); }, [userRole]);

    const fetchCasos = async () => { 
        try {
            const r = await fetch('http://localhost:3000/api/casos'); 
            if (r.ok) setCasos(await r.json());
        } catch (error) {
            console.error(error);
            Swal.fire('Error', 'No se pudieron cargar los casos.', 'error');
        }
    };

    const fetchAux = async () => {
        try {
            fetch('http://localhost:3000/api/personas').then(r=>r.json()).then(setPersonas);
            
            if (userRole === 'directora' || userRole === 'administrador') {
                fetch('http://localhost:3000/api/usuarios/rol/supervisor').then(r=>r.json()).then(setSupervisores);
                fetch('http://localhost:3000/api/usuarios/rol/estudiante').then(r=>r.json()).then(setEstudiantes);
            }
        } catch (e) { console.error(e); }
    };

    // --- CREAR NUEVO CASO ---
    const handleCreate = async (e) => { 
        e.preventDefault(); 
        
        // Validación simple
        if (!newCaso.persona_id || !newCaso.motivo) {
            return Swal.fire('Campos incompletos', 'Debe seleccionar una persona e indicar el motivo.', 'warning');
        }

        try {
            const res = await fetch('http://localhost:3000/api/casos', { 
                method:'POST', 
                headers:{'Content-Type':'application/json'}, 
                body:JSON.stringify(newCaso)
            });

            if (res.ok) {
                const data = await res.json();
                Swal.fire({
                    icon: 'success',
                    title: '¡Caso Creado!',
                    text: `Se ha generado el folio ${data.folio} exitosamente.`,
                    timer: 3000
                });
                setShowCreate(false); 
                setNewCaso({ persona_id: '', motivo: '', descripcion: '' });
                fetchCasos(); 
            } else {
                Swal.fire('Error', 'No se pudo crear el caso.', 'error');
            }
        } catch (error) {
            Swal.fire('Error de red', 'No se pudo conectar con el servidor.', 'error');
        }
    };

    // --- ACTUALIZAR CASO (ASIGNACIÓN / ESTADO) ---
    const handleUpdate = async (e) => { 
        e.preventDefault(); 
        
        try {
            const res = await fetch(`http://localhost:3000/api/casos/${editCaso.id}`, { 
                method:'PUT', 
                headers:{'Content-Type':'application/json'}, 
                body:JSON.stringify({ 
                    estado: e.target.estado.value, 
                    supervisor_id: e.target.supervisor.value, 
                    estudiante_id: e.target.estudiante.value, 
                    userId: currentUserId 
                })
            }); 

            if (res.ok) {
                Swal.fire({
                    icon: 'success',
                    title: 'Actualizado',
                    text: 'La gestión del caso se guardó correctamente.',
                    timer: 1500,
                    showConfirmButton: false
                });
                setEditCaso(null); 
                fetchCasos(); 
            } else {
                Swal.fire('Error', 'Fallo al actualizar el caso.', 'error');
            }
        } catch (error) {
            Swal.fire('Error', 'Error de conexión al actualizar.', 'error');
        }
    };

    // --- ELIMINAR CASO ---
    const handleDelete = async (id) => { 
        const result = await Swal.fire({
            title: '¿Eliminar Expediente?',
            text: "Se borrará todo el historial y documentos asociados. Esta acción es irreversible.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        });

        if (result.isConfirmed) { 
            try {
                const res = await fetch(`http://localhost:3000/api/casos/${id}`, {method:'DELETE'}); 
                if (res.ok) {
                    Swal.fire('Eliminado', 'El caso ha sido borrado del sistema.', 'success');
                    fetchCasos(); 
                } else {
                    Swal.fire('Error', 'No se pudo eliminar el registro.', 'error');
                }
            } catch (error) {
                Swal.fire('Error', 'Error de conexión con el servidor.', 'error');
            }
        }
    };

    return (
        <div className="content-section fade-in">
            <div className="d-flex justify-content-between mb-4 align-items-center">
                <h2 className="text-primary fw-bold">Gestión de Casos</h2>
                
                {/* BOTÓN NUEVO CASO (Solo Admin, Director, Secretaria) */}
                {['administrador', 'directora', 'secretaria'].includes(userRole) && (
                    <button className="btn btn-success fw-bold shadow-sm" onClick={()=>setShowCreate(!showCreate)}>
                        <i className={`bi ${showCreate ? 'bi-x-lg' : 'bi-plus-lg'} me-2`}></i>
                        {showCreate ? 'Cancelar' : 'Nuevo Caso'}
                    </button>
                )}
            </div>

            {/* FORMULARIO DE CREACIÓN */}
            {showCreate && <div className="card mb-4 border-success shadow">
                <div className="card-header bg-success text-white fw-bold">Registrar Solicitud Inicial</div>
                <div className="card-body bg-light">
                    <form onSubmit={handleCreate} className="row g-3">
                        <div className="col-md-4">
                            <label className="form-label fw-bold small text-muted">PERSONA ATENDIDA</label>
                            <select className="form-select" required value={newCaso.persona_id} onChange={e=>setNewCaso({...newCaso, persona_id:e.target.value})}>
                                <option value="">-- Seleccionar --</option>
                                {personas.map(p=><option key={p.id} value={p.id}>{p.run} - {p.nombres} {p.apellidos}</option>)}
                            </select>
                        </div>
                        <div className="col-md-8">
                            <label className="form-label fw-bold small text-muted">MOTIVO DE CONSULTA</label>
                            <input className="form-control" placeholder="Ej: Demanda de alimentos, Orientación laboral..." required value={newCaso.motivo} onChange={e=>setNewCaso({...newCaso, motivo:e.target.value})}/>
                        </div>
                        <div className="col-12">
                            <label className="form-label fw-bold small text-muted">DESCRIPCIÓN DETALLADA</label>
                            <textarea className="form-control" rows="2" value={newCaso.descripcion} onChange={e=>setNewCaso({...newCaso, descripcion:e.target.value})}></textarea>
                        </div>
                        <div className="col-12 text-end">
                            <button type="submit" className="btn btn-success fw-bold">
                                <i className="bi bi-save me-2"></i> Generar Folio y Guardar
                            </button>
                        </div>
                    </form>
                </div>
            </div>}

            {/* EDICIÓN Y DETALLES */}
            {editCaso && <div className="card mb-4 border-warning shadow">
                <div className="card-header bg-warning text-dark d-flex justify-content-between align-items-center">
                    <h5 className="mb-0 fw-bold">
                        <i className="bi bi-folder2-open me-2"></i> Folio: {editCaso.folio}
                    </h5>
                    <span className="badge bg-dark text-warning">{editCaso.p_nombres} {editCaso.p_apellidos}</span>
                </div>
                <div className="card-body">
                    
                    {/* Sección de Asignación y Estado (Solo Director/Admin) */}
                    {(userRole === 'directora' || userRole === 'administrador') ? (
                        <form onSubmit={handleUpdate} className="row g-3 mb-4 p-3 border rounded bg-light">
                            <h6 className="text-primary fw-bold border-bottom pb-2">Control de Gestión y Asignación</h6>
                            <div className="col-md-4">
                                <label className="form-label small fw-bold">ESTADO DEL CASO</label>
                                <select name="estado" className="form-select" defaultValue={editCaso.estado}>
                                    <option value="pendiente">Pendiente</option>
                                    <option value="admisible">Admisible (Aprobado)</option>
                                    <option value="no_admisible">No Admisible</option>
                                    <option value="cerrado">Cerrado / Finalizado</option>
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label className="form-label small fw-bold">SUPERVISOR A CARGO</label>
                                <select name="supervisor" className="form-select" defaultValue={editCaso.supervisor_id || ''}>
                                    <option value="">-- Sin asignar --</option>
                                    {supervisores.map(s=><option key={s.id} value={s.id}>{s.nombre}</option>)}
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label className="form-label small fw-bold">ESTUDIANTE ASIGNADO</label>
                                <select name="estudiante" className="form-select" defaultValue={editCaso.estudiante_id || ''}>
                                    <option value="">-- Sin asignar --</option>
                                    {estudiantes.map(e=><option key={e.id} value={e.id}>{e.nombre}</option>)}
                                </select>
                            </div>
                            <div className="col-12 text-end">
                                <button type="submit" className="btn btn-primary fw-bold">
                                    <i className="bi bi-check-circle me-2"></i> Guardar Cambios
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="alert alert-info py-2 mb-3">
                            <i className="bi bi-info-circle me-2"></i>
                            Estado actual: <strong>{editCaso.estado.toUpperCase()}</strong>
                        </div>
                    )}

                    {/* Botón Descarga PDF */}
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <span className="text-muted small">Gestión documental del expediente:</span>
                        <a href={`http://localhost:3000/api/casos/${editCaso.id}/pdf`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-danger fw-bold">
                            <i className="bi bi-file-earmark-pdf-fill me-2"></i> Descargar Ficha PDF
                        </a>
                    </div>
                    
                    {/* GESTOR DE DOCUMENTOS */}
                    <GestorDocumentos casoId={editCaso.id} userRole={userRole} userId={currentUserId} />

                    <div className="mt-4 text-end border-top pt-3">
                        <button type="button" className="btn btn-secondary px-4" onClick={()=>setEditCaso(null)}>
                            Cerrar Vista Detalle
                        </button>
                    </div>
                </div>
            </div>}

            {/* TABLA DE CASOS */}
            <div className="card shadow-sm border-0">
                <div className="card-body p-0">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="bg-light">
                            <tr>
                                <th className="ps-3">Folio</th>
                                <th>Fecha</th>
                                <th>Persona</th>
                                <th>Motivo</th>
                                <th>Estado</th>
                                <th>Equipo</th>
                                <th className="text-end pe-3">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {casos.map(c=>(
                                <tr key={c.id}>
                                    <td className="ps-3 font-monospace fw-bold text-primary">{c.folio || 'S/N'}</td>
                                    <td>{new Date(c.fecha_ingreso).toLocaleDateString()}</td>
                                    <td>{c.p_nombres} {c.p_apellidos}</td>
                                    <td><div className="text-truncate" style={{maxWidth: '150px'}}>{c.motivo}</div></td>
                                    <td>
                                        <span className={`badge ${c.estado==='admisible'?'bg-success':c.estado==='pendiente'?'bg-warning text-dark':c.estado==='cerrado'?'bg-dark':'bg-danger'}`}>
                                            {c.estado.toUpperCase()}
                                        </span>
                                    </td>
                                    <td>
                                        <small className="d-block text-muted" style={{fontSize: '0.75rem'}}>
                                            Sup: {c.supervisor_nombre ? c.supervisor_nombre.split(' ')[0] : '--'}
                                        </small>
                                        <small className="d-block text-muted" style={{fontSize: '0.75rem'}}>
                                            Est: {c.estudiante_nombre ? c.estudiante_nombre.split(' ')[0] : '--'}
                                        </small>
                                    </td>
                                    <td className="text-end pe-3">
                                        <button className="btn btn-sm btn-outline-primary me-1" title="Ver Detalles" onClick={()=>setEditCaso(c)}>
                                            <i className="bi bi-eye"></i>
                                        </button>
                                        {['administrador', 'directora'].includes(userRole) && (
                                            <button className="btn btn-sm btn-outline-danger" title="Eliminar" onClick={()=>handleDelete(c.id)}>
                                                <i className="bi bi-trash"></i>
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {casos.length === 0 && (
                                <tr><td colSpan="7" className="text-center py-5 text-muted">No hay casos registrados en el sistema.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default GestionCasos;
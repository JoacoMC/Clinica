// UBICACIÓN: src/components/GestionCasos.jsx
import React, { useState, useEffect } from 'react';
import GestorDocumentos from './GestorDocumentos'; // Importamos el gestor de archivos

const GestionCasos = ({ userRole }) => {
    const [casos, setCasos] = useState([]);
    const [personas, setPersonas] = useState([]); 
    const [supervisores, setSupervisores] = useState([]);
    const [estudiantes, setEstudiantes] = useState([]);
    const [editCaso, setEditCaso] = useState(null); 
    const [showCreate, setShowCreate] = useState(false); 
    const [newCaso, setNewCaso] = useState({ persona_id: '', motivo: '', descripcion: '' });

    // Obtener el ID del usuario actual para auditoría y documentos
    const currentUser = JSON.parse(localStorage.getItem('clinicaUser'));
    const currentUserId = currentUser?.id;

    useEffect(() => { fetchCasos(); fetchAux(); }, [userRole]);

    const fetchCasos = async () => { 
        const r = await fetch('http://localhost:3000/api/casos'); 
        setCasos(await r.json()); 
    };

    const fetchAux = async () => {
        fetch('http://localhost:3000/api/personas').then(r=>r.json()).then(setPersonas);
        
        // Solo la Directora/Admin necesita cargar supervisores y estudiantes
        if (userRole === 'directora' || userRole === 'administrador') {
            fetch('http://localhost:3000/api/usuarios/rol/supervisor').then(r=>r.json()).then(setSupervisores);
            fetch('http://localhost:3000/api/usuarios/rol/estudiante').then(r=>r.json()).then(setEstudiantes);
        }
    };

    const handleCreate = async (e) => { 
        e.preventDefault(); 
        const res = await fetch('http://localhost:3000/api/casos', { 
            method:'POST', 
            headers:{'Content-Type':'application/json'}, 
            body:JSON.stringify(newCaso)
        });
        if (res.ok) alert('Caso ingresado y folio creado.');
        setShowCreate(false); 
        setNewCaso({ persona_id: '', motivo: '', descripcion: '' });
        fetchCasos(); 
    };

    const handleUpdate = async (e) => { 
        e.preventDefault(); 
        
        await fetch(`http://localhost:3000/api/casos/${editCaso.id}`, { 
            method:'PUT', 
            headers:{'Content-Type':'application/json'}, 
            body:JSON.stringify({ 
                estado: e.target.estado.value, 
                supervisor_id: e.target.supervisor.value, 
                estudiante_id: e.target.estudiante.value, 
                userId: currentUserId // Para auditoría
            })
        }); 
        setEditCaso(null); 
        fetchCasos(); 
    };

    const handleDelete = async (id) => { 
        if(confirm('¿Está seguro de eliminar este caso? Esto no se puede deshacer.')) { 
            await fetch(`http://localhost:3000/api/casos/${id}`, {method:'DELETE'}); 
            fetchCasos(); 
        }
    };

    return (
        <div className="content-section">
            <div className="d-flex justify-content-between mb-4">
                <h2>Gestión de Casos (Admisibilidad)</h2>
                {/* Permisos: Admin, Director y Secretaria pueden crear nuevos casos */}
                {['administrador', 'directora', 'secretaria'].includes(userRole) && (
                    <button className="btn btn-success" onClick={()=>setShowCreate(!showCreate)}>
                        {showCreate ? 'Cancelar Ingreso' : '+ Nuevo Caso'}
                    </button>
                )}
            </div>

            {/* FORMULARIO DE CREACIÓN */}
            {showCreate && <div className="card mb-4 border-success">
                <div className="card-body">
                    <h5>Registrar Solicitud Inicial</h5>
                    <form onSubmit={handleCreate} className="row g-3">
                        <div className="col-md-4">
                            <label className="form-label">Persona Atendida</label>
                            <select className="form-select" required onChange={e=>setNewCaso({...newCaso, persona_id:e.target.value})}>
                                <option value="">Seleccionar Persona...</option>
                                {personas.map(p=><option key={p.id} value={p.id}>{p.run} - {p.nombres} {p.apellidos}</option>)}
                            </select>
                        </div>
                        <div className="col-md-8">
                            <label className="form-label">Motivo (Resumen)</label>
                            <input className="form-control" placeholder="Motivo de la consulta" required onChange={e=>setNewCaso({...newCaso, motivo:e.target.value})}/>
                        </div>
                        <div className="col-12 text-end">
                            <button type="submit" className="btn btn-success">Generar Folio y Guardar Caso</button>
                        </div>
                    </form>
                </div>
            </div>}

            {/* MODAL / FORMULARIO DE EDICIÓN Y DOCUMENTOS */}
            {editCaso && <div className="card mb-4 border-warning">
                <div className="card-header bg-warning text-dark">
                    <h5>Folio: {editCaso.folio} - {editCaso.p_nombres} {editCaso.p_apellidos}</h5>
                </div>
                <div className="card-body">
                    {/* Sección de Asignación y Estado (Solo Director/Admin) */}
                    {(userRole === 'directora' || userRole === 'administrador') && (
                        <form onSubmit={handleUpdate} className="row g-3 mb-4 p-3 border rounded">
                            <h6>Aprobación y Asignación</h6>
                            <div className="col-md-4">
                                <label className="form-label">Estado</label>
                                <select name="estado" className="form-select" defaultValue={editCaso.estado}>
                                    <option value="pendiente">Pendiente</option>
                                    <option value="admisible">Admisible (Aprobado)</option>
                                    <option value="no_admisible">No Admisible</option>
                                    <option value="cerrado">Cerrado</option>
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label className="form-label">Supervisor</label>
                                <select name="supervisor" className="form-select" defaultValue={editCaso.supervisor_id || ''}>
                                    <option value="">Sup: Sin asignar</option>
                                    {supervisores.map(s=><option key={s.id} value={s.id}>{s.nombre}</option>)}
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label className="form-label">Estudiante</label>
                                <select name="estudiante" className="form-select" defaultValue={editCaso.estudiante_id || ''}>
                                    <option value="">Est: Sin asignar</option>
                                    {estudiantes.map(e=><option key={e.id} value={e.id}>{e.nombre}</option>)}
                                </select>
                            </div>
                            <div className="col-12 text-end">
                                <button type="submit" className="btn btn-primary">Guardar Cambios de Gestión</button>
                            </div>
                        </form>
                    )}

                    {/* Botón de descarga de Folio (Para todos los que gestionan) */}
                    <a 
                        href={`http://localhost:3000/api/casos/${editCaso.id}/pdf`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="btn btn-sm btn-outline-danger mb-3"
                    >
                        <i className="bi bi-file-earmark-pdf-fill"></i> Descargar Folio (PDF)
                    </a>
                    
                    {/* GESTOR DE DOCUMENTOS INTEGRADO */}
                    <GestorDocumentos 
                        casoId={editCaso.id} 
                        userRole={userRole} 
                        userId={currentUserId} 
                    />

                    <div className="mt-4 text-end">
                        <button type="button" className="btn btn-secondary" onClick={()=>setEditCaso(null)}>
                            Cerrar Expediente
                        </button>
                    </div>
                </div>
            </div>}

            {/* TABLA DE CASOS */}
            <div className="card shadow-sm"><div className="card-body">
                <table className="table table-hover align-middle">
                    <thead className="table-light"><tr><th>Folio</th><th>Fecha</th><th>Persona</th><th>Motivo</th><th>Estado</th><th>Asignación</th><th>Acción</th></tr></thead>
                    <tbody>{casos.map(c=><tr key={c.id}>
                        <td><strong>{c.folio}</strong></td>
                        <td>{new Date(c.fecha_ingreso).toLocaleDateString()}</td>
                        <td>{c.p_nombres} {c.p_apellidos}</td>
                        <td>{c.motivo}</td>
                        <td><span className={`badge ${c.estado==='admisible'?'bg-success':c.estado==='pendiente'?'bg-secondary':'bg-danger'}`}>{c.estado}</span></td>
                        <td><small>Sup: {c.supervisor_nombre||'--'}<br/>Est: {c.estudiante_nombre||'--'}</small></td>
                        <td>
                            <button className="btn btn-sm btn-outline-primary me-1" onClick={()=>setEditCaso(c)}>
                                {c.estado === 'pendiente' ? '📋 Evaluar' : '👀 Ver Exp.'}
                            </button>
                            {/* Permiso de Director/Admin para eliminar */}
                            {['administrador', 'directora'].includes(userRole) && (
                                <button className="btn btn-sm btn-outline-danger" onClick={()=>handleDelete(c.id)}>🗑️</button>
                            )}
                        </td>
                    </tr>)}</tbody>
                </table>
            </div></div>
        </div>
    );
};
export default GestionCasos;
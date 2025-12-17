import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';

const GestorDocumentos = ({ casoId, userRole, userId }) => {
    const [docs, setDocs] = useState([]);
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    // RESTAURADO: 'persona_atendida' puede subir documentos
    const canUpload = ['administrador', 'supervisor', 'estudiante', 'secretaria', 'persona_atendida'].includes(userRole);
    const canApprove = ['administrador', 'supervisor'].includes(userRole);

    useEffect(() => { if (casoId) fetchDocs(); }, [casoId]);

    const fetchDocs = async () => {
        try {
            const res = await fetch(`http://localhost:3000/api/documentos/${casoId}`);
            if (res.ok) setDocs(await res.json());
        } catch (e) { console.error(e); }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file) return Swal.fire('Sin archivo', 'Debe seleccionar un documento primero', 'info');
        setUploading(true);
        
        const formData = new FormData();
        formData.append('file', file);
        formData.append('caso_id', casoId);
        formData.append('usuario_id', userId);

        try {
            const res = await fetch('http://localhost:3000/api/documentos', { method: 'POST', body: formData });
            if (res.ok) { 
                Swal.fire({ icon: 'success', title: 'Subido', text: 'Documento anexado al expediente', timer: 1500 });
                setFile(null); 
                e.target.reset(); 
                fetchDocs(); 
            } else { 
                Swal.fire('Error', 'No se pudo subir el archivo', 'error'); 
            }
        } catch (error) { 
            Swal.fire('Error', 'Fallo de conexión al subir', 'error'); 
        } finally { 
            setUploading(false); 
        }
    };

    const handleDownload = (filename) => window.open(`http://localhost:3000/api/documentos/download/${filename}`, '_blank');
    const handleApprove = async (id) => { await fetch(`http://localhost:3000/api/documentos/${id}/aprobar`, {method:'PUT'}); fetchDocs(); };

    return (
        <div className="mt-3 p-3 border rounded bg-light">
            <h6 className="d-flex align-items-center text-primary border-bottom pb-2">
                <i className="bi bi-folder2-open me-2"></i> Expediente Digital
            </h6>
            
            {canUpload ? (
                <form onSubmit={handleUpload} className="my-3 d-flex gap-2">
                    <input type="file" className="form-control form-control-sm" onChange={e => setFile(e.target.files[0])} />
                    <button type="submit" className="btn btn-sm btn-primary" disabled={uploading}>{uploading?'...':'Subir'}</button>
                </form>
            ) : <div className="alert alert-light small">Modo Lectura.</div>}

            <div className="table-responsive">
                <table className="table table-sm table-bordered bg-white mb-0">
                    <thead className="table-light"><tr><th>Archivo</th><th>Subido por</th><th>Estado</th><th>Acción</th></tr></thead>
                    <tbody>
                        {docs.map(d => (
                            <tr key={d.id}>
                                <td>{d.nombre_original}</td>
                                <td className="small">{d.autor}</td>
                                <td className="text-center">{d.estado==='aprobado'?<span className="badge bg-success">Ok</span>:<span className="badge bg-warning text-dark">Pend</span>}</td>
                                <td className="text-center">
                                    <button className="btn btn-sm btn-outline-primary py-0 me-1" onClick={()=>handleDownload(d.nombre_archivo)}><i className="bi bi-download"></i></button>
                                    {canApprove && d.estado==='pendiente' && <button className="btn btn-sm btn-success py-0" onClick={()=>handleApprove(d.id)}><i className="bi bi-check"></i></button>}
                                </td>
                            </tr>
                        ))}
                        {docs.length === 0 && <tr><td colSpan="4" className="text-center text-muted small">Sin documentos.</td></tr>}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default GestorDocumentos;
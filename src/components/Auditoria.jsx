import React, { useState, useEffect } from 'react';

const Auditoria = () => {
    const [logs, setLogs] = useState([]);
    useEffect(() => { fetch('http://localhost:3000/api/auditoria').then(r=>r.json()).then(setLogs); }, []);

    return (
        <div className="content-section fade-in">
            <h2 className="mb-4">Registro de Auditoría</h2>
            <div className="card shadow-sm"><div className="card-body"><table className="table table-hover table-sm">
                <thead className="table-dark"><tr><th>Fecha</th><th>Usuario</th><th>Rol</th><th>Acción</th><th>Detalle</th></tr></thead>
                <tbody>{logs.map(log => <tr key={log.id}>
                    <td>{new Date(log.fecha).toLocaleString()}</td>
                    <td>{log.usuario_nombre || 'Sist/Desc'}</td>
                    <td>{log.rol}</td>
                    <td><strong>{log.accion}</strong></td>
                    <td>{log.detalle}</td>
                </tr>)}</tbody>
            </table></div></div>
        </div>
    );
};
export default Auditoria;
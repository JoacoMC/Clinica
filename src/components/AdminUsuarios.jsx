import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';

// Dentro del componente AdminUsuarios:


const AdminUsuarios = () => {
    const [usuarios, setUsuarios] = useState([]);
    const [form, setForm] = useState({ nombre: '', email: '', password: '', rol: 'estudiante' });

    // Cargar usuarios al iniciar
    useEffect(() => {
        fetchUsuarios();
    }, []);

    const fetchUsuarios = async () => {
        const res = await fetch('http://localhost:3000/api/usuarios');
        const data = await res.json();
        setUsuarios(data);
    };

    const handleDelete = async (id) => {
    const result = await Swal.fire({
        title: '¿Está seguro?',
        text: "Esta acción eliminará el acceso del usuario permanentemente.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
        await fetch(`http://localhost:3000/api/usuarios/${id}`, { method: 'DELETE' });
        Swal.fire('Eliminado', 'El usuario ha sido borrado.', 'success');
        fetchUsuarios();
    }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const res = await fetch('http://localhost:3000/api/usuarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(form)
        });
        if(res.ok) {
            Swal.fire('¡Éxito!', 'Usuario creado correctamente', 'success');
            setForm({ nombre: '', email: '', password: '', rol: 'estudiante' });
            fetchUsuarios();
        }
    };

    return (
        <div className="content-section">
            <h2 className="mb-4">Administración de Usuarios</h2>
            
            <div className="row">
                {/* Formulario de Creación */}
                <div className="col-md-4">
                    <div className="card shadow-sm">
                        <div className="card-header bg-primary text-white">Nuevo Usuario</div>
                        <div className="card-body">
                            <form onSubmit={handleSubmit}>
                                <div className="mb-2">
                                    <label>Nombre</label>
                                    <input className="form-control" value={form.nombre} onChange={e=>setForm({...form, nombre:e.target.value})} required/>
                                </div>
                                <div className="mb-2">
                                    <label>Email</label>
                                    <input type="email" className="form-control" value={form.email} onChange={e=>setForm({...form, email:e.target.value})} required/>
                                </div>
                                <div className="mb-2">
                                    <label>Contraseña</label>
                                    <input type="password" className="form-control" value={form.password} onChange={e=>setForm({...form, password:e.target.value})} required/>
                                </div>
                                <div className="mb-3">
                                    <label>Rol</label>
                                    <select className="form-select" value={form.rol} onChange={e=>setForm({...form, rol:e.target.value})}>
                                        <option value="administrador">Administrador</option>
                                        <option value="secretaria">Secretaria</option>
                                        <option value="directora">Directora</option>
                                        <option value="supervisor">Supervisor</option>
                                        <option value="estudiante">Estudiante</option>
                                    </select>
                                </div>
                                <button type="submit" className="btn btn-success w-100">Crear Usuario</button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Lista de Usuarios */}
                <div className="col-md-8">
                    <div className="card shadow-sm">
                        <div className="card-body">
                            <table className="table table-striped">
                                <thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Acción</th></tr></thead>
                                <tbody>
                                    {usuarios.map(u => (
                                        <tr key={u.id}>
                                            <td>{u.nombre}</td>
                                            <td>{u.email}</td>
                                            <td><span className="badge bg-secondary">{u.rol}</span></td>
                                            <td>
                                                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(u.id)}>
                                                    <i className="bi bi-trash"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminUsuarios;
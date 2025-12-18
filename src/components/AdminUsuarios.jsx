// UBICACIÓN: src/components/AdminUsuarios.jsx
import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';

const AdminUsuarios = () => {
    const [usuarios, setUsuarios] = useState([]);
    const [showCreate, setShowCreate] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    
    // ESTADOS PARA LOS FILTROS
    const [filtroTexto, setFiltroTexto] = useState(''); // Para buscar por correo o nombre
    const [filtroRol, setFiltroRol] = useState('');     // Para seleccionar rol específico

    const [form, setForm] = useState({ 
        nombre: '', 
        email: '', 
        password: '', 
        rol: 'estudiante' 
    });

    useEffect(() => { fetchUsuarios(); }, []);

    const fetchUsuarios = async () => {
        try {
            const res = await fetch('http://localhost:3000/api/usuarios');
            if(res.ok) setUsuarios(await res.json());
        } catch (e) { console.error(e); }
    };

    // --- LÓGICA DE FILTRADO ---
    // Filtramos la lista original 'usuarios' según lo que escriba/seleccione el admin
    const usuariosFiltrados = usuarios.filter(u => {
        // 1. Filtro por Rol (si hay uno seleccionado)
        const coincideRol = filtroRol ? u.rol === filtroRol : true;
        
        // 2. Filtro por Texto (busca en email O nombre)
        const texto = filtroTexto.toLowerCase();
        const coincideTexto = u.email.toLowerCase().includes(texto) || 
                              u.nombre.toLowerCase().includes(texto);

        return coincideRol && coincideTexto;
    });

    // --- Validar Contraseña Segura ---
    const validarPassword = (pass) => {
        const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+={}\[\]:;<>?./\\|,-]).{8,}$/;
        return regex.test(pass);
    };

    const resetForm = () => {
        setForm({ nombre: '', email: '', password: '', rol: 'estudiante' });
        setShowCreate(false);
        setEditingUser(null);
    };

    const handleEditClick = (usuario) => {
        setEditingUser(usuario);
        setShowCreate(false);
        setForm({ 
            nombre: usuario.nombre, 
            email: usuario.email, 
            password: '', 
            rol: usuario.rol 
        });
        window.scrollTo(0, 0);
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!validarPassword(form.password)) {
            return Swal.fire('Contraseña Débil', 'Debe tener min. 8 caracteres, una mayúscula, un número y un símbolo.', 'warning');
        }
        try {
            const res = await fetch('http://localhost:3000/api/usuarios', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            if(res.ok) {
                Swal.fire('Creado', 'Usuario registrado correctamente', 'success');
                resetForm();
                fetchUsuarios();
            } else { Swal.fire('Error', 'No se pudo crear el usuario', 'error'); }
        } catch (error) { Swal.fire('Error', 'Fallo de conexión', 'error'); }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        if (form.password && !validarPassword(form.password)) {
            return Swal.fire('Contraseña Débil', 'La nueva contraseña no cumple con los requisitos.', 'warning');
        }
        try {
            const res = await fetch(`http://localhost:3000/api/usuarios/${editingUser.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            if(res.ok) {
                Swal.fire('Actualizado', 'Datos modificados', 'success');
                resetForm();
                fetchUsuarios();
            } else { Swal.fire('Error', 'No se pudo actualizar', 'error'); }
        } catch (error) { Swal.fire('Error', 'Fallo de conexión', 'error'); }
    };

    const handleDelete = async (id) => {
        const result = await Swal.fire({
            title: '¿Eliminar Usuario?',
            text: "Se perderá el acceso permanentemente.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        });
        if (result.isConfirmed) {
            await fetch(`http://localhost:3000/api/usuarios/${id}`, { method: 'DELETE' });
            Swal.fire('Eliminado', 'Usuario borrado.', 'success');
            fetchUsuarios();
        }
    };

    return (
        <div className="content-section fade-in">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="text-primary fw-bold">Administración de Usuarios</h2>
                
                {!editingUser && (
                    <button className="btn btn-success fw-bold shadow-sm" onClick={() => { setShowCreate(!showCreate); resetForm(); }}>
                        <i className={`bi ${showCreate ? 'bi-x-lg' : 'bi-plus-lg'} me-2`}></i>
                        {showCreate ? 'Cancelar' : 'Nuevo Usuario'}
                    </button>
                )}
            </div>

            {/* FORMULARIO CREAR (Mismo código anterior) */}
            {showCreate && (
                <div className="card mb-4 border-success shadow">
                    <div className="card-header bg-success text-white fw-bold">Registrar Nuevo Usuario</div>
                    <div className="card-body bg-light">
                        <form onSubmit={handleCreate} className="row g-3">
                            <div className="col-md-4">
                                <label className="form-label fw-bold small text-muted">NOMBRE</label>
                                <input className="form-control" required value={form.nombre} onChange={e=>setForm({...form, nombre:e.target.value})} />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold small text-muted">EMAIL</label>
                                <input type="email" className="form-control" required value={form.email} onChange={e=>setForm({...form, email:e.target.value})} />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold small text-muted">ROL</label>
                                <select className="form-select" value={form.rol} onChange={e=>setForm({...form, rol:e.target.value})}>
                                    <option value="estudiante">Estudiante</option>
                                    <option value="supervisor">Supervisor</option>
                                    <option value="secretaria">Secretaria</option>
                                    <option value="directora">Directora</option>
                                    <option value="administrador">Administrador</option>
                                </select>
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold small text-muted">CONTRASEÑA</label>
                                <input type="password" placeholder="Min. 8 chars, Mayúscula, Número, Símbolo" className="form-control" required value={form.password} onChange={e=>setForm({...form, password:e.target.value})} />
                            </div>
                            <div className="col-12 text-end">
                                <button type="submit" className="btn btn-success fw-bold"><i className="bi bi-save me-2"></i> Crear Usuario</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* FORMULARIO EDITAR (Mismo código anterior) */}
            {editingUser && (
                <div className="card mb-4 border-warning shadow">
                    <div className="card-header bg-warning text-dark fw-bold d-flex justify-content-between align-items-center">
                        <span><i className="bi bi-pencil-square me-2"></i> Editando: {editingUser.nombre}</span>
                        <button className="btn btn-sm btn-dark" onClick={resetForm}>Cerrar</button>
                    </div>
                    <div className="card-body bg-light">
                        <form onSubmit={handleUpdate} className="row g-3">
                            <div className="col-md-4">
                                <label className="form-label fw-bold small text-muted">NOMBRE</label>
                                <input className="form-control" required value={form.nombre} onChange={e=>setForm({...form, nombre:e.target.value})} />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold small text-muted">EMAIL</label>
                                <input type="email" className="form-control" required value={form.email} onChange={e=>setForm({...form, email:e.target.value})} />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold small text-muted">ROL</label>
                                <select className="form-select" value={form.rol} onChange={e=>setForm({...form, rol:e.target.value})}>
                                    <option value="estudiante">Estudiante</option>
                                    <option value="supervisor">Supervisor</option>
                                    <option value="secretaria">Secretaria</option>
                                    <option value="directora">Directora</option>
                                    <option value="administrador">Administrador</option>
                                    <option value="persona_atendida">Persona Atendida</option>
                                </select>
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold small text-muted">NUEVA CONTRASEÑA</label>
                                <input type="password" placeholder="(Opcional) Dejar en blanco para mantener" className="form-control" value={form.password} onChange={e=>setForm({...form, password:e.target.value})} />
                            </div>
                            <div className="col-12 text-end">
                                <button type="submit" className="btn btn-warning fw-bold"><i className="bi bi-check-circle me-2"></i> Guardar Cambios</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* --- BARRA DE FILTROS --- */}
            <div className="card shadow-sm border-0 mb-3 bg-light">
                <div className="card-body py-3">
                    <div className="row g-3 align-items-center">
                        <div className="col-auto">
                            <i className="bi bi-funnel-fill text-primary fs-5"></i>
                        </div>
                        <div className="col-md-5">
                            <input 
                                type="text" 
                                className="form-control" 
                                placeholder="🔍 Buscar por nombre o correo..." 
                                value={filtroTexto}
                                onChange={(e) => setFiltroTexto(e.target.value)}
                            />
                        </div>
                        <div className="col-md-4">
                            <select 
                                className="form-select" 
                                value={filtroRol} 
                                onChange={(e) => setFiltroRol(e.target.value)}
                            >
                                <option value="">Todos los Roles</option>
                                <option value="estudiante">Estudiantes</option>
                                <option value="supervisor">Supervisores</option>
                                <option value="persona_atendida">Personas Atendidas (Clientes)</option>
                                <option value="secretaria">Secretarias</option>
                                <option value="administrador">Administradores</option>
                            </select>
                        </div>
                        <div className="col-auto ms-auto text-muted small">
                            Mostrando: <strong>{usuariosFiltrados.length}</strong> usuarios
                        </div>
                    </div>
                </div>
            </div>

            {/* --- TABLA DE USUARIOS FILTRADA --- */}
            <div className="card shadow-sm border-0">
                <div className="card-body p-0">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="bg-light">
                            <tr>
                                <th className="ps-4">Nombre</th>
                                <th>Email</th>
                                <th>Rol</th>
                                <th className="text-end pe-4">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {usuariosFiltrados.map(u => (
                                <tr key={u.id} className={editingUser?.id === u.id ? 'table-warning' : ''}>
                                    <td className="ps-4 fw-bold">{u.nombre}</td>
                                    <td>{u.email}</td>
                                    <td>
                                        <span className={`badge border ${
                                            u.rol === 'administrador' ? 'bg-danger' : 
                                            u.rol === 'persona_atendida' ? 'bg-info text-dark' : 
                                            u.rol === 'estudiante' ? 'bg-success' : 'bg-primary'
                                        }`}>
                                            {u.rol.replace('_', ' ').toUpperCase()}
                                        </span>
                                    </td>
                                    <td className="text-end pe-4">
                                        <button className="btn btn-sm btn-outline-primary me-2" onClick={() => handleEditClick(u)} title="Editar">
                                            <i className="bi bi-pencil"></i>
                                        </button>
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(u.id)} title="Eliminar">
                                            <i className="bi bi-trash"></i>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {usuariosFiltrados.length === 0 && (
                                <tr>
                                    <td colSpan="4" className="text-center py-4 text-muted">
                                        No se encontraron usuarios con esos filtros.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AdminUsuarios;
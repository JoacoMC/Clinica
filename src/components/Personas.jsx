import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2'; // Se requiere la librería para las alertas

const Personas = ({ userRole }) => {
  const [formData, setFormData] = useState({
    run: '', 
    nombres: '', 
    apellidos: '', 
    correo: '', 
    telefono: '', 
    rol: 'persona_atendida', 
    vulnerabilidad: ''
  });
  const [listaPersonas, setListaPersonas] = useState([]);

  // Permisos: Solo Admin y Secretaria pueden editar
  const canEdit = ['administrador', 'secretaria'].includes(userRole);

  useEffect(() => {
    fetch('http://localhost:3000/api/personas')
        .then(r => r.json())
        .then(setListaPersonas)
        .catch(err => console.error("Error al cargar personas:", err));
  }, []);

  // --- Lógica de Formateo de RUT (Puntos y Guion) ---
  const formatRut = (value) => {
    // Elimina todo lo que no sea número o K
    let rut = value.replace(/[^\dKk]/g, '').toUpperCase();
    if (rut.length <= 1) return rut;

    let cuerpo = rut.slice(0, -1);
    let dv = rut.slice(-1);

    // Añade puntos cada 3 dígitos
    let cuerpoFormateado = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${cuerpoFormateado}-${dv}`;
  };

  // --- Validación de Dígito Verificador de RUT ---
  const validarRut = (rut) => {
    let valor = rut.replace(/\./g, '').replace(/-/g, '');
    if (valor.length < 8) return false;
    let cuerpo = valor.slice(0, -1);
    let dv = valor.slice(-1).toUpperCase();
    let suma = 0, multiplo = 2;
    for (let i = 1; i <= cuerpo.length; i++) {
      suma = suma + (multiplo * cuerpo.charAt(cuerpo.length - i));
      if (multiplo < 7) { multiplo++; } else { multiplo = 2; }
    }
    let dvEsperado = 11 - (suma % 11);
    let dvRes = (dvEsperado === 11) ? '0' : (dvEsperado === 10) ? 'K' : dvEsperado.toString();
    return dv === dvRes;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'run') {
      setFormData({ ...formData, [name]: formatRut(value) });
    } 
    else if (name === 'telefono') {
      // Solo permite números y limita a 9 dígitos
      const soloNumeros = value.replace(/\D/g, '').slice(0, 9);
      setFormData({ ...formData, [name]: soloNumeros });
    } 
    else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validaciones de seguridad
    if (!validarRut(formData.run)) {
      return Swal.fire('RUT Inválido', 'El formato o el dígito verificador es incorrecto.', 'error');
    }

    if (formData.telefono && formData.telefono.length < 9) {
      return Swal.fire('Teléfono Incompleto', 'El número debe tener 9 dígitos.', 'warning');
    }

    try {
      const response = await fetch('http://localhost:3000/api/personas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        Swal.fire({
          icon: 'success',
          title: '¡Registrado!',
          text: 'Persona guardada exitosamente.',
          timer: 2000,
          showConfirmButton: false
        });
        setFormData({ run: '', nombres: '', apellidos: '', correo: '', telefono: '', rol: 'persona_atendida', vulnerabilidad: '' });
        fetch('http://localhost:3000/api/personas').then(r => r.json()).then(setListaPersonas);
      } else {
        Swal.fire('Error', 'No se pudo registrar la persona.', 'error');
      }
    } catch (error) {
      Swal.fire('Error de Conexión', 'No se pudo contactar al servidor.', 'error');
    }
  };

  return (
    <div className="content-section fade-in">
      <h2 className="mb-4 text-primary fw-bold">Gestión de Personas</h2>
      
      {canEdit ? (
          <div className="card shadow-sm border-primary mb-4">
            <div className="card-header bg-primary text-white fw-bold">
              <i className="bi bi-person-plus-fill me-2"></i> Ingreso de Persona
            </div>
            <div className="card-body bg-light">
              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-md-3">
                    <label className="fw-bold small text-muted">RUN</label>
                    <input 
                      name="run" 
                      className="form-control" 
                      placeholder="12.345.678-K" 
                      required 
                      maxLength="12"
                      value={formData.run} 
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="fw-bold small text-muted">NOMBRES</label>
                    <input name="nombres" className="form-control" required value={formData.nombres} onChange={handleChange}/>
                  </div>
                  <div className="col-md-3">
                    <label className="fw-bold small text-muted">APELLIDOS</label>
                    <input name="apellidos" className="form-control" required value={formData.apellidos} onChange={handleChange}/>
                  </div>
                  <div className="col-md-3">
                    <label className="fw-bold small text-muted">EMAIL</label>
                    <input type="email" name="correo" className="form-control" required value={formData.correo} onChange={handleChange}/>
                  </div>
                  <div className="col-md-3">
                    <label className="fw-bold small text-muted">TELÉFONO (9 dígitos)</label>
                    <input 
                      name="telefono" 
                      className="form-control" 
                      placeholder="9..."
                      inputMode="numeric"
                      value={formData.telefono} 
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="fw-bold small text-muted">ROL</label>
                    <select name="rol" className="form-select" value={formData.rol} onChange={handleChange}>
                      <option value="persona_atendida">Persona Atendida</option>
                      <option value="contraparte">Contraparte</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="fw-bold small text-muted">NOTAS / VULNERABILIDAD</label>
                    <input name="vulnerabilidad" className="form-control" value={formData.vulnerabilidad} onChange={handleChange}/>
                  </div>
                  <div className="col-12 text-end">
                    <button type="submit" className="btn btn-primary px-4 fw-bold shadow-sm">
                      <i className="bi bi-save me-2"></i> GUARDAR
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
      ) : (
          <div className="alert alert-info shadow-sm">
              <i className="bi bi-info-circle me-2"></i> Tu rol ({userRole}) tiene acceso de <strong>solo lectura</strong>.
          </div>
      )}

      <div className="card shadow-sm border-0">
        <div className="card-header bg-white fw-bold text-muted border-bottom">
            Directorio de Personas Registradas
        </div>
        <div className="card-body p-0">
            <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                        <tr>
                            <th className="ps-3">RUN</th>
                            <th>Nombre Completo</th>
                            <th>Email</th>
                            <th>Rol</th>
                        </tr>
                    </thead>
                    <tbody>
                        {listaPersonas.map(p => (
                            <tr key={p.id}>
                                <td className="ps-3 fw-bold">{p.run}</td>
                                <td>{p.nombres} {p.apellidos}</td>
                                <td>{p.correo}</td>
                                <td>
                                    <span className={`badge border ${p.rol === 'persona_atendida' ? 'bg-info text-dark' : 'bg-secondary text-white'}`}>
                                        {p.rol.replace('_', ' ')}
                                    </span>
                                </td>
                            </tr>
                        ))}
                        {listaPersonas.length === 0 && (
                            <tr><td colSpan="4" className="text-center py-4 text-muted">No hay registros disponibles.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Personas;
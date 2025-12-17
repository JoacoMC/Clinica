import React, { useState, useEffect } from 'react';

const Causas = ({ userRole }) => {
  const [causas, setCausas] = useState([]);
  const [personas, setPersonas] = useState([]);
  const [showForm, setShowForm] = useState(false);
  
  const [newCausa, setNewCausa] = useState({ 
      rit: '', 
      tribunalSelect: 'Juzgado de Familia', 
      tribunalCustom: '', 
      materia: '', 
      caratula: '',
      persona_id: '' 
  });

  const canEdit = ['administrador', 'supervisor', 'secretaria'].includes(userRole ? userRole.toLowerCase() : '');

  // LISTA ACTUALIZADA DE TRIBUNALES
  const tribunalesOptions = [
      'Juzgado de Familia', 
      'Juzgado Laboral', 
      'Juzgado de Garantía (Penal)', 
      'Juzgado de Policía Local', 
      'Juzgado Civil',
      'Corte de Apelaciones',
      'Otro'
  ];

  useEffect(() => { fetchCausas(); fetchPersonas(); }, []);
  const fetchCausas = async () => { const r = await fetch('http://localhost:3000/api/causas'); setCausas(await r.json()); };
  const fetchPersonas = async () => { const r = await fetch('http://localhost:3000/api/personas'); setPersonas(await r.json()); };

  const handleCreate = async (e) => {
    e.preventDefault();
    const user = JSON.parse(localStorage.getItem('clinicaUser'));
    const tribunalFinal = newCausa.tribunalSelect === 'Otro' ? newCausa.tribunalCustom : newCausa.tribunalSelect;
    
    await fetch('http://localhost:3000/api/causas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            rit: newCausa.rit,
            tribunal: tribunalFinal,
            materia: newCausa.materia,
            caratula: newCausa.caratula,
            persona_id: newCausa.persona_id,
            userId: user ? user.id : null
        })
    });
    alert('Causa ingresada correctamente');
    setShowForm(false);
    fetchCausas();
    setNewCausa({ rit: '', tribunalSelect: 'Juzgado de Familia', tribunalCustom: '', materia: '', caratula: '', persona_id: '' });
  };

  return (
    <div className="content-section">
      <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="text-primary fw-bold">Causas Judiciales</h2>
          {canEdit && (
              <button className="btn btn-primary shadow-sm fw-bold" onClick={() => setShowForm(!showForm)}>
                <i className={`bi ${showForm ? 'bi-x-lg' : 'bi-plus-lg'} me-2`}></i>
                {showForm ? 'Cancelar' : 'Nueva Causa'}
              </button>
          )}
      </div>

      {!canEdit && <div className="alert alert-secondary border-0 shadow-sm"><i className="bi bi-eye me-2"></i>Modo Lectura</div>}

      {showForm && canEdit && (
          <div className="card mb-4 border-0 shadow">
              <div className="card-header bg-primary text-white">Ingreso de Causa Judicial</div>
              <div className="card-body bg-light">
                  <form onSubmit={handleCreate} className="row g-3">
                      <div className="col-md-6">
                          <label className="form-label fw-bold small text-muted">PERSONA ASOCIADA</label>
                          <select className="form-select" required value={newCausa.persona_id} onChange={e=>setNewCausa({...newCausa, persona_id:e.target.value})}>
                              <option value="">-- Seleccione Cliente --</option>
                              {personas.map(p => <option key={p.id} value={p.id}>{p.run} - {p.nombres} {p.apellidos}</option>)}
                          </select>
                      </div>

                      <div className="col-md-3">
                          <label className="form-label fw-bold small text-muted">RIT / RUC</label>
                          <input className="form-control" placeholder="Ej: C-1234-2025" required value={newCausa.rit} onChange={e=>setNewCausa({...newCausa, rit:e.target.value})} />
                      </div>

                      <div className="col-md-3">
                          <label className="form-label fw-bold small text-muted">MATERIA</label>
                          <input className="form-control" required value={newCausa.materia} onChange={e=>setNewCausa({...newCausa, materia:e.target.value})} />
                      </div>
                      
                      {/* SELECTOR DE TRIBUNAL */}
                      <div className="col-md-4">
                          <label className="form-label fw-bold small text-muted">TRIBUNAL</label>
                          <select className="form-select" value={newCausa.tribunalSelect} onChange={e=>setNewCausa({...newCausa, tribunalSelect:e.target.value})}>
                              {tribunalesOptions.map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                      </div>
                      
                      {/* CAMPO EXTRA SI ES 'OTRO' */}
                      {newCausa.tribunalSelect === 'Otro' && (
                          <div className="col-md-4">
                              <label className="form-label fw-bold small text-muted">ESPECIFIQUE TRIBUNAL</label>
                              <input className="form-control" required placeholder="Nombre del tribunal" value={newCausa.tribunalCustom} onChange={e=>setNewCausa({...newCausa, tribunalCustom:e.target.value})} />
                          </div>
                      )}

                      <div className="col-md-4">
                          <label className="form-label fw-bold small text-muted">CARÁTULA</label>
                          <input className="form-control" placeholder="Ej: Pérez con González" required value={newCausa.caratula} onChange={e=>setNewCausa({...newCausa, caratula:e.target.value})} />
                      </div>
                      
                      <div className="col-12 text-end pt-2">
                          <button type="submit" className="btn btn-success fw-bold px-4">Guardar Causa</button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      <div className="card shadow-sm border-0">
        <div className="card-body p-0">
            <table className="table table-hover mb-0 align-middle">
                <thead className="bg-light">
                  <tr>
                    <th className="py-3 ps-3">RIT</th>
                    <th className="py-3">Cliente</th>
                    <th className="py-3">Tribunal</th>
                    <th className="py-3">Materia</th>
                    <th className="py-3">Carátula</th>
                  </tr>
                </thead>
                <tbody>
                  {causas.map(c => (
                      <tr key={c.id}>
                        <td className="ps-3 fw-bold text-primary">{c.rit}</td>
                        <td>{c.p_nombres ? `${c.p_nombres} ${c.p_apellidos}` : <span className="text-muted fst-italic">--</span>}</td>
                        <td><span className="badge bg-light text-dark border">{c.tribunal}</span></td>
                        <td>{c.materia}</td>
                        <td className="text-muted small">{c.caratula}</td>
                      </tr>
                  ))}
                  {causas.length === 0 && <tr><td colSpan="5" className="text-center py-5 text-muted">No hay causas registradas.</td></tr>}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default Causas;
import React, { useState } from 'react';
import Swal from 'sweetalert2';  // Importamos SweetAlert2
import logo from '../assets/balanza.png';

const Login = ({ onLogin }) => {
    const [step, setStep] = useState('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [newPass, setNewPass] = useState('');
    const [confirmPass, setConfirmPass] = useState('');
    const [tempUserId, setTempUserId] = useState(null);
    const [tempUserData, setTempUserData] = useState(null);

    // --- Validaciones Auxiliares ---
    
    const validarRut = (rut) => {
        // Limpia puntos y guion
        let valor = rut.replace(/\./g, '').replace(/-/g, '');
        if (valor.length < 8) return false;
        let cuerpo = valor.slice(0, -1);
        let dv = valor.slice(-1).toUpperCase();
        let suma = 0;
        let multiplo = 2;
        for (let i = 1; i <= cuerpo.length; i++) {
            suma = suma + (multiplo * valor.charAt(cuerpo.length - i));
            if (multiplo < 7) { multiplo++; } else { multiplo = 2; }
        }
        let dvEsperado = 11 - (suma % 11);
        dv = (dv === 'K') ? 10 : (dv === '0') ? 11 : dv;
        return parseInt(dv) === dvEsperado;
    };

    const validarTelefono = (tel) => {
        // Valida formato chileno (9 dígitos, usualmente empieza con 9)
        const regex = /^(\+?56)?\s?9\d{8}$/;
        return regex.test(tel.replace(/\s/g, ''));
    };

    const validarPassword = (pass) => {
        // Mínimo 8 caracteres, una mayúscula, un número y un símbolo
        const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+={}\[\]:;<>?./\\|,-]).{8,}$/;
        return regex.test(pass);
    };

    // --- Handlers ---

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('http://localhost:3000/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            if (res.ok) {
                const data = await res.json();
                if (data.mustChangePassword) {
                    setTempUserId(data.user.id);
                    setTempUserData(data);
                    setStep('change_password');
                } else {
                    onLogin(data.user);
                }
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Error de Acceso',
                    text: 'Credenciales incorrectas. Intente nuevamente.',
                    confirmButtonColor: '#1a2b49'
                });
            }
        } catch (error) {
            Swal.fire('Error', 'No se pudo conectar con el servidor', 'error');
        }
    };

    const handleChangePasswordSubmit = async (e) => {
        e.preventDefault();
        
        if (newPass !== confirmPass) {
            return Swal.fire('Atención', 'Las contraseñas no coinciden', 'warning');
        }
        
        // Nueva validación de complejidad
        const passRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+={}\[\]:;<>?./\\|,-]).{8,}$/;
        if (!passRegex.test(newPass)) {
            return Swal.fire({
                title: 'Contraseña Débil',
                html: 'La clave debe tener al menos 8 caracteres, incluir una <b>mayúscula</b>, un <b>número</b> y un <b>símbolo</b>.',
                icon: 'info'
            });
        }

        try {
            const res = await fetch('http://localhost:3000/api/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: tempUserId, newPassword: newPass })
            });

            if (res.ok) {
                Swal.fire({
                    icon: 'success',
                    title: '¡Seguridad Actualizada!',
                    text: 'Su contraseña cumple con los nuevos estándares.',
                    timer: 2000,
                    showConfirmButton: false
                });
                onLogin(tempUserData.user);
            } else {
                Swal.fire('Error', 'No se pudo actualizar la contraseña', 'error');
            }
        } catch (error) {
            Swal.fire('Error de conexión', 'Inténtelo más tarde', 'error');
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <div className="text-center mb-4">
                    <img src={logo} alt="Logo" className="rounded-circle mb-3 border border-3 border-light shadow" style={{width:'90px', height:'90px', objectFit:'cover'}} />
                    <h3 style={{color: '#1a2b49', fontWeight: 'bold'}}>Clínica Jurídica</h3>
                    <p className="text-muted small">Acceso al Sistema de Gestión</p>
                </div>

                {step === 'login' ? (
                    <form onSubmit={handleLoginSubmit}>
                        <div className="mb-3">
                            <label className="form-label text-muted small fw-bold">CORREO ELECTRÓNICO</label>
                            <input 
                                type="email" 
                                className="form-control" 
                                required 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)} 
                                placeholder="usuario@clinica.cl"
                            />
                        </div>
                        <div className="mb-4">
                            <label className="form-label text-muted small fw-bold">CONTRASEÑA</label>
                            <input 
                                type="password" 
                                className="form-control" 
                                required 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)} 
                                placeholder="••••••••"
                            />
                        </div>
                        <button type="submit" className="btn btn-primary w-100 py-2 fw-bold" style={{backgroundColor: '#1a2b49', border:'none'}}>INGRESAR</button>
                    </form>
                ) : (
                    <form onSubmit={handleChangePasswordSubmit}>
                        <div className="alert alert-warning small mb-3">
                            Por seguridad, debe cambiar su clave inicial.
                        </div>
                        <div className="mb-3">
                            <label className="form-label text-muted small fw-bold">NUEVA CONTRASEÑA</label>
                            <input type="password" placeholder="Mínimo 8 caracteres, Mayúscula, Número y Símbolo" className="form-control" required value={newPass} onChange={(e) => setNewPass(e.target.value)} />
                        </div>
                        <div className="mb-4">
                            <label className="form-label text-muted small fw-bold">CONFIRMAR CONTRASEÑA</label>
                            <input type="password" placeholder="Repita la contraseña" className="form-control" required value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} />
                        </div>
                        <button type="submit" className="btn btn-success w-100 py-2 fw-bold">ACTUALIZAR E INGRESAR</button>
                    </form>
                )}
                
                <div className="text-center mt-4">
                    <small className="text-muted">© 2025 Clínica Jurídica USS</small>
                </div>
            </div>
        </div>
    );
};

export default Login;
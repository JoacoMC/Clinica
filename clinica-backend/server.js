// UBICACIÓN: clinica-backend/server.js

const express = require('express');
const mysql = require('mysql2/promise'); // IMPORTANTE: Versión con Promesas
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');
const PDFDocument = require('pdfkit');

const app = express();

// --- MIDDLEWARES ---
app.use(cors());
app.use(bodyParser.json());
// Permitir acceso público a la carpeta de descargas
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- CONFIGURACIÓN MULTER (Subida de archivos) ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = 'uploads/';
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Nombre único: timestamp + nombre original
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });

// --- CONFIGURACIÓN CORREO (NODEMAILER) ---
// CAMBIAR POR TUS CREDENCIALES REALES
const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: {
        user: 'tu_usuario_ethereal@ethereal.email', 
        pass: 'tu_password'
    }
});

const enviarCorreo = async (destinatario, asunto, texto) => {
    try {
        if (!destinatario) return;
        await transporter.sendMail({
            from: '"Clínica Jurídica" <notificaciones@clinica.cl>',
            to: destinatario,
            subject: asunto,
            text: texto
        });
        console.log(`📧 Correo enviado a ${destinatario}`);
    } catch (error) {
        console.error('Error enviando correo:', error);
    }
};

// --- BASE DE DATOS (POOL DE CONEXIONES) ---
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '', // <--- ¡VERIFICA QUE ESTA SEA TU CONTRASEÑA DE WORKBENCH!
    database: 'clinica_juridica',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

const db = mysql.createPool(dbConfig);

// Validar conexión al inicio (Para que veas en consola si conecta o falla)
(async () => {
    try {
        const connection = await db.getConnection();
        console.log('✅ Conectado a MySQL exitosamente (Modo Promesas)');
        connection.release();
    } catch (error) {
        console.error('❌ Error FATAL conectando a MySQL:', error.message);
        console.error('   -> Verifica usuario, contraseña y que el servicio MySQL esté corriendo.');
    }
})();

const SECRET_KEY = 'secreto_super_seguro_clinica';

// --- HELPER: AUDITORÍA ---
const registrarAuditoria = async (usuario_id, accion, detalle) => {
    try {
        const sql = 'INSERT INTO auditoria (usuario_id, accion, detalle) VALUES (?, ?, ?)';
        await db.query(sql, [usuario_id || null, accion, detalle]);
    } catch (err) {
        console.error('Error auditoría:', err.message);
    }
};

// ==========================================
//                 RUTAS (API)
// ==========================================

// --- 1. LOGIN (CON CAMBIO DE CLAVE FORZADO) ---
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const [results] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        
        if (results.length === 0) return res.status(401).send('Usuario no encontrado');
        
        const user = results[0];
        let valid = false;
        
        // Compatibilidad: Texto plano '123456' o Hash Bcrypt
        if (password === '123456' && user.password.startsWith('$2b$')) {
             valid = true; 
        } else {
             valid = await bcrypt.compare(password, user.password);
        }

        if (!valid) return res.status(401).send('Contraseña incorrecta');

        // DETECTAR SI ES LA CLAVE POR DEFECTO ('123456')
        const mustChangePassword = (password === '123456');

        await registrarAuditoria(user.id, 'LOGIN', `Inicio de sesión: ${user.email}`);

        const token = jwt.sign(
            { id: user.id, rol: user.rol, nombre: user.nombre }, 
            SECRET_KEY, 
            { expiresIn: '8h' }
        );

        res.json({ 
            token, 
            mustChangePassword, // Bandera para el Frontend
            user: { id: user.id, nombre: user.nombre, rol: user.rol, email: user.email } 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error en servidor');
    }
});

// --- 2. CAMBIAR CONTRASEÑA ---
app.post('/api/change-password', async (req, res) => {
    try {
        const { userId, newPassword } = req.body;
        
        // Encriptar nueva clave
        const hash = await bcrypt.hash(newPassword, 10);
        
        await db.query('UPDATE usuarios SET password = ? WHERE id = ?', [hash, userId]);
        await registrarAuditoria(userId, 'CAMBIO_CLAVE', 'Usuario actualizó su contraseña obligatoria.');
        
        res.send('Contraseña actualizada correctamente');
    } catch (err) {
        res.status(500).send(err.message);
    }
});



// --- 3. GESTIÓN DE PERSONAS (CON USUARIO AUTOMÁTICO) ---
app.get('/api/personas', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM personas');
        res.json(rows);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.post('/api/personas', async (req, res) => {
    try {
        const { run, nombres, apellidos, correo, telefono, rol, vulnerabilidad } = req.body;
        
        // Insertar Persona
        await db.query('INSERT INTO personas (run, nombres, apellidos, correo, telefono, rol, vulnerabilidad) VALUES (?, ?, ?, ?, ?, ?, ?)', 
            [run, nombres, apellidos, correo, telefono, rol, vulnerabilidad]);

        // Si es 'persona_atendida', crear usuario automáticamente (Pass: 123456 encriptada)
        if (rol === 'persona_atendida' && correo) {
            // Nota: Se guarda el hash de '123456' para que el login detecte que es la default
            const hash = await bcrypt.hash('123456', 10);
            const nombreCompleto = `${nombres} ${apellidos}`;
            
            // Verificar duplicados antes de crear usuario
            const [check] = await db.query('SELECT id FROM usuarios WHERE email = ?', [correo]);
            
            if (check.length === 0) {
                await db.query('INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)',
                    [nombreCompleto, correo, hash, 'persona_atendida']);
            }
        }
        res.send('Persona registrada');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// --- 4. CAUSAS (TRIBUNALES) ---
app.get('/api/causas', async (req, res) => {
    try {
        // Asegúrate de que las columnas 'nombres' y 'apellidos' existan en la tabla 'personas'
        const sql = `
            SELECT c.*, p.nombres as p_nombres, p.apellidos as p_apellidos 
            FROM causas c 
            LEFT JOIN personas p ON c.persona_id = p.id 
            ORDER BY c.fecha_ingreso DESC`;
        const [results] = await db.query(sql);
        res.json(results);
    } catch (err) {
        // ESTO MOSTRARÁ EL ERROR REAL EN TU TERMINAL (Ej: "Table 'causas' doesn't exist")
        console.error("❌ Error en GET /api/causas:", err.message); 
        res.status(500).send("Error interno al obtener causas: " + err.message);
    }
});

// NUEVA RUTA: Eliminar causas (Solicitado)
app.delete('/api/causas/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM causas WHERE id = ?', [req.params.id]);
        res.send('Causa eliminada correctamente');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.post('/api/causas', async (req, res) => {
    try {
        const { rit, tribunal, materia, caratula, userId, persona_id } = req.body;
        const pId = (!persona_id || persona_id === "") ? null : persona_id;

        await db.query('INSERT INTO causas (rit, tribunal, materia, caratula, persona_id) VALUES (?, ?, ?, ?, ?)', 
            [rit, tribunal, materia, caratula, pId]);
        
        await registrarAuditoria(userId, 'CREAR_CAUSA', `Causa ${rit} (${tribunal})`);
        res.send('Causa creada');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// --- 5. GESTIÓN DE CASOS (ADMIN / DIRECTOR / SUPERVISOR) ---
app.post('/api/casos', async (req, res) => {
    try {
        const { motivo, descripcion, persona_id } = req.body;
        const [result] = await db.query('INSERT INTO casos (motivo, descripcion, persona_id) VALUES (?, ?, ?)', 
            [motivo, descripcion, persona_id]);
        
        // Generar Folio Incremental
        const folio = `CJ-${new Date().getFullYear()}-${String(result.insertId).padStart(3, '0')}`;
        await db.query('UPDATE casos SET folio = ? WHERE id = ?', [folio, result.insertId]);
        
        res.send({ message: 'Caso creado', folio });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.get('/api/casos', async (req, res) => {
    try {
        const sql = `
            SELECT c.*, p.nombres as p_nombres, p.apellidos as p_apellidos, p.run,
                   u_sup.nombre as supervisor_nombre,
                   u_est.nombre as estudiante_nombre
            FROM casos c
            LEFT JOIN personas p ON c.persona_id = p.id
            LEFT JOIN usuarios u_sup ON c.supervisor_id = u_sup.id
            LEFT JOIN usuarios u_est ON c.estudiante_id = u_est.id
            ORDER BY c.fecha_ingreso DESC
        `;
        const [results] = await db.query(sql);
        res.json(results);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.put('/api/casos/:id', async (req, res) => {
    try {
        const { estado, supervisor_id, estudiante_id, userId } = req.body;
        const sup = (!supervisor_id) ? null : supervisor_id;
        const est = (!estudiante_id) ? null : estudiante_id;
        
        await db.query('UPDATE casos SET estado = ?, supervisor_id = ?, estudiante_id = ? WHERE id = ?', 
            [estado, sup, est, req.params.id]);
        
        await registrarAuditoria(userId, 'GESTION_CASO', `Caso ID ${req.params.id} -> ${estado}`);
        res.send('Actualizado');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.delete('/api/casos/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM casos WHERE id = ?', [req.params.id]);
        res.send('Eliminado');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// --- 6. CASOS ASIGNADOS (ESTUDIANTE / SUPERVISOR) ---
app.get('/api/casos/asignados/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const sql = `
            SELECT c.*, 
                   p.nombres as p_nombres, p.apellidos as p_apellidos, p.run, c.folio
            FROM casos c
            LEFT JOIN personas p ON c.persona_id = p.id
            WHERE c.estudiante_id = ? OR c.supervisor_id = ?
            ORDER BY c.fecha_ingreso DESC
        `;
        const [results] = await db.query(sql, [userId, userId]);
        res.json(results);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// --- 7. CASOS DEL CLIENTE (MIS FOLIOS) ---
app.get('/api/mis-casos', async (req, res) => {
    try {
        const userId = req.query.userId;
        
        // 1. Obtener email del usuario logueado
        const [resUser] = await db.query('SELECT email FROM usuarios WHERE id = ?', [userId]);
        
        if (resUser.length === 0) return res.status(404).send('Usuario no encontrado');
        
        const userEmail = resUser[0].email;
        
        // 2. Buscar casos de la persona que tenga ese email
        const sql = `
            SELECT c.*, p.nombres, p.apellidos, u.nombre as estudiante_nombre
            FROM casos c
            JOIN personas p ON c.persona_id = p.id
            LEFT JOIN usuarios u ON c.estudiante_id = u.id
            WHERE p.correo = ?
            ORDER BY c.fecha_ingreso DESC
        `;
        const [resCasos] = await db.query(sql, [userEmail]);
        res.json(resCasos);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// --- 8. DOCUMENTOS ---
app.post('/api/documentos', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).send('No file uploaded');
        const { caso_id, usuario_id } = req.body;
        
        await db.query('INSERT INTO documentos (nombre_original, nombre_archivo, ruta, caso_id, subido_por) VALUES (?, ?, ?, ?, ?)', 
            [req.file.originalname, req.file.filename, req.file.path, caso_id, usuario_id]);
        res.send('Archivo subido');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.get('/api/documentos/:caso_id', async (req, res) => {
    try {
        const sql = `SELECT d.*, u.nombre as autor, u.rol FROM documentos d LEFT JOIN usuarios u ON d.subido_por = u.id WHERE d.caso_id = ?`;
        const [rows] = await db.query(sql, [req.params.caso_id]);
        res.json(rows);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.put('/api/documentos/:id/aprobar', async (req, res) => {
    try {
        await db.query("UPDATE documentos SET estado = 'aprobado' WHERE id = ?", [req.params.id]);
        res.send('Aprobado');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.get('/api/documentos/download/:filename', (req, res) => {
    const filepath = path.join(__dirname, 'uploads', req.params.filename);
    res.download(filepath);
});

// --- 9. PDF (GENERAR FOLIO) ---
app.get('/api/casos/:id/pdf', async (req, res) => {
    try {
        const casoId = req.params.id;
        const [results] = await db.query(`SELECT c.*, p.nombres, p.apellidos, p.run FROM casos c JOIN personas p ON c.persona_id = p.id WHERE c.id = ?`, [casoId]);
        
        if (results.length === 0) return res.status(404).send('Caso no encontrado');
        const caso = results[0];
        
        const [docs] = await db.query("SELECT * FROM documentos WHERE caso_id = ?", [casoId]);

        const doc = new PDFDocument();
        res.setHeader('Content-disposition', `attachment; filename="Folio_${caso.folio}.pdf"`);
        doc.pipe(res);
        
        doc.fontSize(20).text('CLÍNICA JURÍDICA - REPORTE DE FOLIO', { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).text(`FOLIO: ${caso.folio || 'Pendiente'}`);
        doc.text(`Cliente: ${caso.nombres} ${caso.apellidos} (${caso.run})`);
        doc.text(`Estado: ${caso.estado.toUpperCase()}`);
        doc.moveDown();
        doc.fontSize(12).text(`Motivo: ${caso.motivo}`);
        doc.text(`Descripción: ${caso.descripcion}`);
        doc.moveDown();
        doc.text('Documentos adjuntos:', { underline: true });
        if (docs && docs.length) docs.forEach((d, i) => doc.text(`${i+1}. ${d.nombre_original}`));
        else doc.text('Sin documentos.');
        doc.end();
    } catch (err) {
        console.error(err);
        res.status(500).send('Error generando PDF');
    }
});

// --- 10. AGENDA Y ENTREVISTAS ---
app.post('/api/entrevistas', async (req, res) => {
    try {
        const { fecha_hora, tipo, observaciones, caso_id } = req.body;
        await db.query('INSERT INTO entrevistas (fecha_hora, tipo, observaciones, caso_id) VALUES (?, ?, ?, ?)', 
            [fecha_hora, tipo, observaciones, caso_id]);

        // Notificar cliente por correo
        const sqlEmail = "SELECT p.correo, p.nombres FROM casos c JOIN personas p ON c.persona_id = p.id WHERE c.id = ?";
        const [resEmail] = await db.query(sqlEmail, [caso_id]);
        
        if (resEmail.length > 0) {
            const { correo, nombres } = resEmail[0];
            await enviarCorreo(correo, `Cita Agendada: ${tipo}`, `Hola ${nombres}, se agendó una ${tipo} el ${new Date(fecha_hora).toLocaleString()}.`);
        }
        res.send('Agendado');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.get('/api/entrevistas/:caso_id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM entrevistas WHERE caso_id = ? ORDER BY fecha_hora ASC', [req.params.caso_id]);
        res.json(rows);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// --- 11. DASHBOARD ---
app.get('/api/dashboard/stats', async (req, res) => {
    try {
        const [r1] = await db.query("SELECT COUNT(*) as count FROM casos WHERE estado = 'admisible'");
        const [r2] = await db.query("SELECT COUNT(*) as count FROM entrevistas WHERE fecha_hora >= NOW() AND tipo = 'audiencia'");
        const [r3] = await db.query("SELECT COUNT(*) as count FROM casos WHERE estado = 'pendiente'");
        
        res.json({
            causasActivas: r1[0].count,
            proximasAudiencias: r2[0].count,
            solicitudesNuevas: r3[0].count
        });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

app.get('/api/dashboard/agenda', async (req, res) => {
    try {
        const sql = `SELECT e.id, e.fecha_hora, e.tipo, e.observaciones, c.motivo, p.nombres as p_nombres, p.apellidos as p_apellidos, u.nombre as responsable
                     FROM entrevistas e JOIN casos c ON e.caso_id = c.id JOIN personas p ON c.persona_id = p.id LEFT JOIN usuarios u ON c.estudiante_id = u.id
                     WHERE e.fecha_hora >= NOW() ORDER BY e.fecha_hora ASC LIMIT 5`;
        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// --- 12. OTROS CRUD (USUARIOS, ROLES, AUDITORIA) ---
app.get('/api/usuarios', async (req, res) => {
    try { const [r] = await db.query('SELECT id, nombre, email, rol FROM usuarios'); res.json(r); } catch(e) { res.status(500).send(e); }
});

app.post('/api/usuarios', async (req, res) => {
    try {
        const { nombre, email, password, rol } = req.body;
        const hash = await bcrypt.hash(password, 10);
        await db.query('INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)', [nombre, email, hash, rol]);
        res.send('Ok');
    } catch (e) { res.status(500).send(e.message); }
});

app.put('/api/usuarios/:id', async (req, res) => {
    try {
        const { nombre, email, rol, password } = req.body;
        const id = req.params.id;

        // Si envían contraseña, la actualizamos encriptada. Si no, mantenemos la anterior.
        if (password && password.trim() !== '') {
            const hash = await bcrypt.hash(password, 10);
            await db.query('UPDATE usuarios SET nombre=?, email=?, rol=?, password=? WHERE id=?', 
                [nombre, email, rol, hash, id]);
        } else {
            await db.query('UPDATE usuarios SET nombre=?, email=?, rol=? WHERE id=?', 
                [nombre, email, rol, id]);
        }
        res.send('Usuario actualizado');
    } catch (e) {
        res.status(500).send(e.message);
    }
});

app.delete('/api/usuarios/:id', async (req, res) => {
    try { await db.query('DELETE FROM usuarios WHERE id = ?', [req.params.id]); res.send('Ok'); } catch(e) { res.status(500).send(e); }
});

app.get('/api/usuarios/rol/:rol', async (req, res) => {
    try { const [r] = await db.query('SELECT id, nombre FROM usuarios WHERE rol = ?', [req.params.rol]); res.json(r); } catch(e) { res.status(500).send(e); }
});

app.get('/api/auditoria', async (req, res) => {
    try { const [r] = await db.query('SELECT a.*, u.nombre as usuario_nombre, u.rol FROM auditoria a LEFT JOIN usuarios u ON a.usuario_id = u.id ORDER BY a.fecha DESC LIMIT 100'); res.json(r); } catch(e) { res.status(500).send(e); }
});

app.listen(3000, () => console.log('🚀 Servidor corriendo en puerto 3000 (MySQL Promesas)'));
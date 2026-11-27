const bcrypt = require('bcryptjs');
const Usuario = require('../models/Usuario');

function iniciarSesion(req, res, next, usuario, destino, texto) {
  req.session.regenerate(err => {
    if (err) return next(err);
    req.session.usuario = { id: usuario._id.toString(), nombre: usuario.nombre, rol: usuario.rol };
    req.session.mensaje = { tipo: 'success', texto };
    res.redirect(destino);
  });
}

exports.verLogin = (req, res) => res.render('login');
exports.verRegistro = (req, res) => res.render('registro');

exports.registrar = async (req, res, next) => {
  const nombre = String(req.body.nombre || '').trim();
  const correo = String(req.body.correo || '').toLowerCase().trim();
  const password = String(req.body.password || '');
  const password2 = String(req.body.password2 || '');
  const errores = [];

  if (nombre.length < 2) errores.push('El nombre debe tener al menos 2 caracteres.');
  if (!/^\S+@\S+\.\S+$/.test(correo)) errores.push('Ingresa un correo válido.');
  if (password.length < 6) errores.push('La contraseña debe tener al menos 6 caracteres.');
  if (password !== password2) errores.push('Las contraseñas no coinciden.');
  if (!errores.length && await Usuario.findOne({ correo })) errores.push('Ese correo ya está registrado.');

  if (errores.length) {
    return res.status(400).render('registro', { errores, datos: { nombre, correo } });
  }

  const usuario = await Usuario.create({ nombre, correo, password: await bcrypt.hash(password, 10) });
  iniciarSesion(req, res, next, usuario, '/', '¡Bienvenido a Ecoloop, ' + usuario.nombre + '!');
};

exports.login = async (req, res, next) => {
  const correo = String(req.body.correo || '').toLowerCase().trim();
  const password = String(req.body.password || '');

  const usuario = await Usuario.findOne({ correo });
  const ok = usuario && await bcrypt.compare(password, usuario.password);

  if (!ok) {
    return res.status(401).render('login', { error: 'Correo o contraseña incorrectos.', correo });
  }

  iniciarSesion(req, res, next, usuario, usuario.rol === 'admin' ? '/admin' : '/', 'Sesión iniciada.');
};

exports.logout = (req, res) => {
  req.session.destroy(() => res.redirect('/'));
};
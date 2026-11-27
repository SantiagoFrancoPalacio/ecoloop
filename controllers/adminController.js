const Usuario = require('../models/Usuario');
const Objeto = require('../models/Objeto');
const Solicitud = require('../models/Solicitud');
const { borrarFoto } = require('../middleware/upload');

const conteos = async () => {
  const [pendiente, aprobado, rechazado] = await Promise.all(
    ['pendiente', 'aprobado', 'rechazado'].map(m => Objeto.countDocuments({ moderacion: m }))
  );
  return { pendiente, aprobado, rechazado };
};

exports.panel = async (req, res) => {
  const [usuarios, objetos, conteo, entregados] = await Promise.all([
    Usuario.find().sort({ createdAt: -1 }),
    Objeto.find().sort({ createdAt: -1 }).populate('autor', 'nombre'),
    conteos(),
    Objeto.countDocuments({ estado: 'entregado' })
  ]);
  res.render('admin/panel', { usuarios, objetos, conteo, entregados });
};

exports.moderacion = async (req, res) => {
  const [cola, conteo] = await Promise.all([
    Objeto.find({ moderacion: 'pendiente' }).sort({ createdAt: 1 }).populate('autor', 'nombre'),
    conteos()
  ]);
  res.render('admin/moderacion', { cola, conteo });
};

exports.aprobar = async (req, res) => {
  await Objeto.findByIdAndUpdate(req.params.id, { moderacion: 'aprobado', motivo: '' });
  req.session.mensaje = { tipo: 'success', texto: 'Publicación aprobada.' };
  res.redirect('/admin/moderacion');
};

exports.rechazar = async (req, res) => {
  const motivo = String(req.body?.motivo || '').trim();
  const comentario = String(req.body?.comentario || '').trim();

  if (!motivo) {
    req.session.mensaje = { tipo: 'danger', texto: 'Debes indicar un motivo de rechazo.' };
    return res.redirect('/admin/moderacion');
  }

  const detalle = [motivo, comentario].filter(Boolean).join(' — ').slice(0, 300);
  await Objeto.findByIdAndUpdate(req.params.id, { moderacion: 'rechazado', motivo: detalle });

  req.session.mensaje = { tipo: 'warning', texto: 'Publicación rechazada.' };
  res.redirect('/admin/moderacion');
};

exports.eliminarUsuario = async (req, res) => {
  if (req.params.id === req.session.usuario.id) {
    req.session.mensaje = { tipo: 'danger', texto: 'No puedes eliminar tu propia cuenta.' };
    return res.redirect('/admin');
  }

  const objetos = await Objeto.find({ autor: req.params.id });
  objetos.forEach(o => borrarFoto(o.foto));
  await Solicitud.deleteMany({ $or: [{ solicitante: req.params.id }, { dueno: req.params.id }] });
  await Objeto.deleteMany({ autor: req.params.id });
  await Usuario.findByIdAndDelete(req.params.id);

  req.session.mensaje = { tipo: 'success', texto: 'Usuario eliminado junto con sus publicaciones.' };
  res.redirect('/admin');
};

exports.cambiarRol = async (req, res) => {
  if (req.params.id === req.session.usuario.id) {
    req.session.mensaje = { tipo: 'danger', texto: 'No puedes cambiar tu propio rol.' };
    return res.redirect('/admin');
  }

  const usuario = await Usuario.findById(req.params.id);
  if (usuario) {
    usuario.rol = usuario.rol === 'admin' ? 'ciudadano' : 'admin';
    await usuario.save();
    req.session.mensaje = { tipo: 'success', texto: 'Rol de ' + usuario.nombre + ' cambiado a ' + usuario.rol + '.' };
  }
  res.redirect('/admin');
};
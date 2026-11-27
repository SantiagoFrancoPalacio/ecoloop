const Objeto = require('../models/Objeto');
const Solicitud = require('../models/Solicitud');
const { borrarFoto } = require('../middleware/upload');

const TIPOS = ['donar', 'cambiar'];
const texto = v => String(v || '').trim();
const escapar = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const destino = (req, porDefecto) =>
  ['/admin', '/objetos/mios'].includes(req.body?.volver) ? req.body.volver : porDefecto;

function validar(b) {
  const errores = [];
  if (texto(b.nombre).length < 3 || texto(b.nombre).length > 80) errores.push('El nombre debe tener entre 3 y 80 caracteres.');
  if (texto(b.descripcion).length < 10 || texto(b.descripcion).length > 500) errores.push('La descripción debe tener entre 10 y 500 caracteres.');
  if (!TIPOS.includes(b.tipo)) errores.push('Selecciona si quieres donar o cambiar.');
  if (texto(b.ciudad).length < 2) errores.push('Indica la ciudad.');
  if (texto(b.contacto).length < 5) errores.push('Indica un contacto válido.');
  return errores;
}

const datosLimpios = b => ({
  nombre: texto(b.nombre),
  descripcion: texto(b.descripcion),
  tipo: b.tipo,
  ciudad: texto(b.ciudad),
  contacto: texto(b.contacto)
});

async function cargarConPermiso(req, res) {
  const objeto = await Objeto.findById(req.params.id);
  if (!objeto) {
    res.status(404).render('error', { titulo: 'No encontrado', codigo: 404, texto: 'La publicación no existe.' });
    return null;
  }
  const u = req.session.usuario;
  if (objeto.autor.toString() !== u.id && u.rol !== 'admin') {
    res.status(403).render('error', { titulo: 'Acceso denegado', codigo: 403, texto: 'No puedes modificar esta publicación.' });
    return null;
  }
  return objeto;
}

exports.listar = async (req, res) => {
  const buscar = texto(req.query.buscar);
  const tipo = texto(req.query.tipo);
  const ciudad = texto(req.query.ciudad);

  const filtro = { moderacion: 'aprobado', estado: 'disponible' };
  if (TIPOS.includes(tipo)) filtro.tipo = tipo;
  if (buscar) filtro.nombre = new RegExp(escapar(buscar), 'i');
  if (ciudad) filtro.ciudad = new RegExp(escapar(ciudad), 'i');

  const objetos = await Objeto.find(filtro).sort({ createdAt: -1 });
  res.render('objetos/listado', { objetos, filtros: { buscar, tipo, ciudad } });
};

exports.detalle = async (req, res) => {
  const objeto = await Objeto.findById(req.params.id).populate('autor', 'nombre');
  const u = req.session.usuario;
  const esDueno = !!(u && objeto && objeto.autor && objeto.autor._id.toString() === u.id);
  const esAdmin = !!(u && u.rol === 'admin');

  if (!objeto || (objeto.moderacion !== 'aprobado' && !esDueno && !esAdmin)) {
    return res.status(404).render('error', { titulo: 'No encontrado', codigo: 404, texto: 'La publicación no existe.' });
  }

  let solicitud = null;
  let pendientes = 0;

  if (u && !esDueno) {
    solicitud = await Solicitud.findOne({ objeto: objeto._id, solicitante: u.id });
  }
  if (esDueno) {
    pendientes = await Solicitud.countDocuments({ objeto: objeto._id, estado: 'pendiente' });
  }

  res.render('objetos/detalle', {
    objeto,
    puedeEditar: esDueno || esAdmin,
    esDueno,
    solicitud,
    pendientes,
    verContacto: esDueno || esAdmin || !!(solicitud && solicitud.estado === 'aprobada')
  });
};

exports.nuevo = (req, res) => {
  res.render('objetos/formulario', { titulo: 'Publicar un objeto', objeto: null, action: '/objetos' });
};

exports.crear = async (req, res) => {
  const errores = validar(req.body);
  if (!req.file) errores.push('Debes subir una foto del objeto.');

  if (errores.length) {
    if (req.file) borrarFoto('/uploads/' + req.file.filename);
    return res.status(400).render('objetos/formulario', {
      titulo: 'Publicar un objeto', objeto: { ...req.body }, action: '/objetos', errores
    });
  }

  await Objeto.create({
    ...datosLimpios(req.body),
    foto: '/uploads/' + req.file.filename,
    autor: req.session.usuario.id
  });

  res.redirect('/objetos/enviado');
};

exports.enviado = (req, res) => res.render('objetos/enviado');

exports.misObjetos = async (req, res) => {
  const objetos = await Objeto.find({ autor: req.session.usuario.id }).sort({ createdAt: -1 });
  res.render('objetos/mis-objetos', { objetos });
};

exports.editar = async (req, res) => {
  const objeto = await cargarConPermiso(req, res);
  if (!objeto) return;
  res.render('objetos/formulario', { titulo: 'Editar objeto', objeto, action: '/objetos/' + objeto._id });
};

exports.actualizar = async (req, res) => {
  const objeto = await cargarConPermiso(req, res);
  if (!objeto) {
    if (req.file) borrarFoto('/uploads/' + req.file.filename);
    return;
  }

  const errores = validar(req.body);
  if (errores.length) {
    if (req.file) borrarFoto('/uploads/' + req.file.filename);
    return res.status(400).render('objetos/formulario', {
      titulo: 'Editar objeto',
      objeto: { ...req.body, _id: objeto._id, foto: objeto.foto },
      action: '/objetos/' + objeto._id,
      errores
    });
  }

  Object.assign(objeto, datosLimpios(req.body));

  if (req.file) {
    borrarFoto(objeto.foto);
    objeto.foto = '/uploads/' + req.file.filename;
  }

  const esAdmin = req.session.usuario.rol === 'admin';
  if (!esAdmin) {
    objeto.moderacion = 'pendiente';
    objeto.motivo = '';
  }

  await objeto.save();

  if (esAdmin) {
    req.session.mensaje = { tipo: 'success', texto: 'Publicación actualizada.' };
    return res.redirect('/admin');
  }
  res.redirect('/objetos/enviado');
};

exports.eliminar = async (req, res) => {
  const objeto = await cargarConPermiso(req, res);
  if (!objeto) return;

  borrarFoto(objeto.foto);
  await Solicitud.deleteMany({ objeto: objeto._id });
  await objeto.deleteOne();

  req.session.mensaje = { tipo: 'success', texto: 'Publicación eliminada.' };
  res.redirect(destino(req, '/objetos/mios'));
};

exports.alternarEntregado = async (req, res) => {
  const objeto = await cargarConPermiso(req, res);
  if (!objeto) return;

  objeto.estado = objeto.estado === 'entregado' ? 'disponible' : 'entregado';
  await objeto.save();

  req.session.mensaje = { tipo: 'success', texto: 'Estado actualizado a "' + objeto.estado + '".' };
  res.redirect(destino(req, '/objetos/mios'));
};
const Objeto = require('../models/Objeto');
const Solicitud = require('../models/Solicitud');

const texto = v => String(v || '').trim();

exports.crear = async (req, res) => {
  const usuario = req.session.usuario;
  const objeto = await Objeto.findById(req.params.id);

  if (!objeto || objeto.moderacion !== 'aprobado' || objeto.estado !== 'disponible') {
    req.session.mensaje = { tipo: 'danger', texto: 'Este objeto no está disponible para solicitar.' };
    return res.redirect('/objetos');
  }

  if (objeto.autor.toString() === usuario.id) {
    req.session.mensaje = { tipo: 'warning', texto: 'No puedes solicitar tu propio objeto.' };
    return res.redirect('/objetos/' + objeto._id);
  }

  const motivo = texto(req.body?.motivo);
  if (motivo.length < 10 || motivo.length > 500) {
    req.session.mensaje = { tipo: 'danger', texto: 'El motivo debe tener entre 10 y 500 caracteres.' };
    return res.redirect('/objetos/' + objeto._id);
  }

  if (await Solicitud.exists({ objeto: objeto._id, solicitante: usuario.id })) {
    req.session.mensaje = { tipo: 'warning', texto: 'Ya enviaste una solicitud para este objeto.' };
    return res.redirect('/objetos/' + objeto._id);
  }

  await Solicitud.create({
    objeto: objeto._id,
    solicitante: usuario.id,
    dueno: objeto.autor,
    motivo
  });

  req.session.mensaje = { tipo: 'success', texto: 'Solicitud enviada. El dueño del objeto la va a revisar.' };
  res.redirect('/objetos/' + objeto._id);
};

exports.listar = async (req, res) => {
  const id = req.session.usuario.id;

  const [recibidas, enviadas] = await Promise.all([
    Solicitud.find({ dueno: id }).sort({ createdAt: -1 })
      .populate('objeto', 'nombre foto tipo')
      .populate('solicitante', 'nombre correo'),
    Solicitud.find({ solicitante: id }).sort({ createdAt: -1 })
      .populate('objeto', 'nombre foto tipo')
      .populate('dueno', 'nombre')
  ]);

  res.render('solicitudes/index', {
    recibidas: recibidas.filter(s => s.objeto && s.solicitante),
    enviadas: enviadas.filter(s => s.objeto && s.dueno)
  });
};

async function responder(req, res, estado) {
  const solicitud = await Solicitud.findById(req.params.id);

  if (!solicitud || solicitud.dueno.toString() !== req.session.usuario.id) {
    return res.status(403).render('error', {
      titulo: 'Acceso denegado',
      codigo: 403,
      texto: 'No puedes responder esta solicitud.'
    });
  }

  if (solicitud.estado !== 'pendiente') {
    req.session.mensaje = { tipo: 'warning', texto: 'Esta solicitud ya fue respondida.' };
    return res.redirect('/solicitudes');
  }

  if (estado === 'aprobada') {
    const objeto = await Objeto.findById(solicitud.objeto);

    if (!objeto || objeto.estado !== 'disponible') {
      req.session.mensaje = { tipo: 'warning', texto: 'Este objeto ya no está disponible, no se puede aprobar la solicitud.' };
      return res.redirect('/solicitudes');
    }

    objeto.estado = 'reservado';
    await objeto.save();

    await Solicitud.updateMany(
      { objeto: objeto._id, estado: 'pendiente', _id: { $ne: solicitud._id } },
      { estado: 'rechazada', respuesta: 'Este objeto ya fue asignado a otra persona.' }
    );
  }

  solicitud.estado = estado;
  solicitud.respuesta = texto(req.body?.respuesta).slice(0, 300);
  await solicitud.save();

  req.session.mensaje = {
    tipo: estado === 'aprobada' ? 'success' : 'warning',
    texto: estado === 'aprobada'
      ? 'Solicitud aprobada. El objeto quedó reservado y ya no aparece en la lista. El solicitante ya puede ver tu contacto.'
      : 'Solicitud rechazada.'
  };
  res.redirect('/solicitudes');
}

exports.aprobar = (req, res) => responder(req, res, 'aprobada');
exports.rechazar = (req, res) => responder(req, res, 'rechazada');

exports.cancelar = async (req, res) => {
  await Solicitud.deleteOne({
    _id: req.params.id,
    solicitante: req.session.usuario.id,
    estado: 'pendiente'
  });
  req.session.mensaje = { tipo: 'success', texto: 'Solicitud cancelada.' };
  res.redirect('/solicitudes');
};
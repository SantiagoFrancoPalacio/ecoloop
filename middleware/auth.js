exports.requiereLogin = (req, res, next) => {
  if (!req.session.usuario) {
    req.session.mensaje = { tipo: 'warning', texto: 'Debes iniciar sesión para continuar.' };
    return res.redirect('/login');
  }
  next();
};

exports.requiereAdmin = (req, res, next) => {
  if (!req.session.usuario) {
    req.session.mensaje = { tipo: 'warning', texto: 'Debes iniciar sesión para continuar.' };
    return res.redirect('/login');
  }
  if (req.session.usuario.rol !== 'admin') {
    return res.status(403).render('error', {
      titulo: 'Acceso denegado',
      codigo: 403,
      texto: 'No tienes permiso para ver esta página.'
    });
  }
  next();
};

exports.soloInvitados = (req, res, next) => {
  if (req.session.usuario) return res.redirect('/');
  next();
};
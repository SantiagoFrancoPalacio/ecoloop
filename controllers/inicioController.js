const Objeto = require('../models/Objeto');

exports.inicio = async (req, res) => {
  const visibles = { moderacion: 'aprobado', estado: 'disponible' };

  const [ultimos, total, entregados, ciudades] = await Promise.all([
    Objeto.find(visibles).sort({ createdAt: -1 }).limit(3),
    Objeto.countDocuments(visibles),
    Objeto.countDocuments({ moderacion: 'aprobado', estado: 'entregado' }),
    Objeto.distinct('ciudad', { moderacion: 'aprobado' })
  ]);

  res.render('inicio', {
    ultimos,
    stats: { objetos: total, ciudades: ciudades.length, entregados }
  });
};
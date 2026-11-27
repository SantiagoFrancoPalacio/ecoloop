const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const { requiereAdmin } = require('../middleware/auth');

router.use(requiereAdmin);

router.get('/', ctrl.panel);
router.get('/moderacion', ctrl.moderacion);
router.post('/moderacion/:id/aprobar', ctrl.aprobar);
router.post('/moderacion/:id/rechazar', ctrl.rechazar);
router.post('/usuarios/:id/eliminar', ctrl.eliminarUsuario);
router.post('/usuarios/:id/rol', ctrl.cambiarRol);

module.exports = router;
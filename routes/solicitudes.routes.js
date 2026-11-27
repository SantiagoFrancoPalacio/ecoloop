const router = require('express').Router();
const ctrl = require('../controllers/solicitudesController');
const { requiereLogin } = require('../middleware/auth');

router.use(requiereLogin);

router.get('/', ctrl.listar);
router.post('/:id/aprobar', ctrl.aprobar);
router.post('/:id/rechazar', ctrl.rechazar);
router.post('/:id/cancelar', ctrl.cancelar);

module.exports = router;
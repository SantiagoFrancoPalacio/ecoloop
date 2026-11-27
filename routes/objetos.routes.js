const router = require('express').Router();
const ctrl = require('../controllers/objetosController');
const solicitudes = require('../controllers/solicitudesController');
const { requiereLogin } = require('../middleware/auth');
const { subirFoto } = require('../middleware/upload');

router.get('/', ctrl.listar);
router.get('/nuevo', requiereLogin, ctrl.nuevo);
router.post('/', requiereLogin, subirFoto, ctrl.crear);
router.get('/mios', requiereLogin, ctrl.misObjetos);
router.get('/enviado', requiereLogin, ctrl.enviado);
router.get('/:id', ctrl.detalle);
router.get('/:id/editar', requiereLogin, ctrl.editar);
router.post('/:id', requiereLogin, subirFoto, ctrl.actualizar);
router.post('/:id/eliminar', requiereLogin, ctrl.eliminar);
router.post('/:id/entregado', requiereLogin, ctrl.alternarEntregado);
router.post('/:id/solicitar', requiereLogin, solicitudes.crear);

module.exports = router;
const router = require('express').Router();
const ctrl = require('../controllers/authController');
const { soloInvitados } = require('../middleware/auth');

router.get('/login', soloInvitados, ctrl.verLogin);
router.post('/login', soloInvitados, ctrl.login);
router.get('/registro', soloInvitados, ctrl.verRegistro);
router.post('/registro', soloInvitados, ctrl.registrar);
router.post('/logout', ctrl.logout);

module.exports = router;
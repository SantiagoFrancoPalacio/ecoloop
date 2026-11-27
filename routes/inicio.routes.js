const router = require('express').Router();
const ctrl = require('../controllers/inicioController');

router.get('/', ctrl.inicio);
router.get('/nosotros', (req, res) => res.render('nosotros'));

module.exports = router;
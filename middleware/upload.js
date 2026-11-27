const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const carpeta = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(carpeta, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, carpeta),
    filename: (req, file, cb) =>
      cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase())
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const ok = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) && file.mimetype.startsWith('image/');
    cb(ok ? null : new Error('Solo se permiten imágenes JPG, PNG o WEBP.'), ok);
  }
});

exports.subirFoto = (req, res, next) => {
  upload.single('foto')(req, res, err => {
    if (err) {
      req.session.mensaje = {
        tipo: 'danger',
        texto: err.code === 'LIMIT_FILE_SIZE' ? 'La foto supera los 5 MB.' : err.message
      };
      return res.redirect(req.get('Referrer') || '/objetos/mios');
    }
    next();
  });
};

exports.borrarFoto = ruta => {
  if (!ruta || !ruta.startsWith('/uploads/')) return;
  fs.unlink(path.join(carpeta, path.basename(ruta)), () => {});
};
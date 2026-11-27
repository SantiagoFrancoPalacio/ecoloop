require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const session = require('express-session');
const connectMongo = require('connect-mongo');
const MongoStore = connectMongo.MongoStore || connectMongo.default || connectMongo;
const Usuario = require('./models/Usuario');
const Objeto = require('./models/Objeto');
const Solicitud = require('./models/Solicitud');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 }
}));

app.use(async (req, res, next) => {
  let usuario = null;

  if (req.session.usuario) {
    const u = await Usuario.findById(req.session.usuario.id).select('nombre rol');
    if (u) {
      usuario = { id: u._id.toString(), nombre: u.nombre, rol: u.rol };
      req.session.usuario = usuario;
    } else {
      delete req.session.usuario;
    }
  }

  res.locals.usuario = usuario;
  res.locals.mensaje = req.session.mensaje || null;
  delete req.session.mensaje;

  res.locals.totalPendientes = usuario && usuario.rol === 'admin'
    ? await Objeto.countDocuments({ moderacion: 'pendiente' })
    : 0;

  res.locals.solicitudesPendientes = usuario
    ? await Solicitud.countDocuments({ dueno: usuario.id, estado: 'pendiente' })
    : 0;

  next();
});

app.use('/', require('./routes/inicio.routes'));
app.use('/', require('./routes/auth.routes'));
app.use('/objetos', require('./routes/objetos.routes'));
app.use('/solicitudes', require('./routes/solicitudes.routes'));
app.use('/admin', require('./routes/admin.routes'));

app.use((req, res) => {
  res.status(404).render('error', {
    titulo: 'Página no encontrada',
    codigo: 404,
    texto: 'La página que buscas no existe.'
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  const noEncontrado = err.name === 'CastError';
  res.status(noEncontrado ? 404 : 500).render('error', {
    titulo: noEncontrado ? 'No encontrado' : 'Error del servidor',
    codigo: noEncontrado ? 404 : 500,
    texto: noEncontrado ? 'Lo que buscas no existe.' : 'Ocurrió un problema. Intenta de nuevo.',
    usuario: res.locals.usuario || null,
    totalPendientes: res.locals.totalPendientes || 0,
    solicitudesPendientes: res.locals.solicitudesPendientes || 0,
    mensaje: null
  });
});

const PORT = process.env.PORT || 3000;

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB conectado');
    app.listen(PORT, () => console.log('http://localhost:' + PORT));
  })
  .catch(err => {
    console.error('Error al conectar con MongoDB:', err.message);
    process.exit(1);
  });
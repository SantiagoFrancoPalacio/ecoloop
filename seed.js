require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Usuario = require('./models/Usuario');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const correo = process.env.ADMIN_CORREO.toLowerCase();

  if (await Usuario.findOne({ correo })) {
    console.log('El administrador ya existe');
  } else {
    await Usuario.create({
      nombre: process.env.ADMIN_NOMBRE,
      correo,
      password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10),
      rol: 'admin'
    });
    console.log('Administrador creado:', correo);
  }

  await mongoose.disconnect();
})();
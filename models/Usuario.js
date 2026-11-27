const mongoose = require('mongoose');

const usuarioSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  rol: { type: String, enum: ['ciudadano', 'admin'], default: 'ciudadano' }
}, { timestamps: true });

module.exports = mongoose.model('Usuario', usuarioSchema);
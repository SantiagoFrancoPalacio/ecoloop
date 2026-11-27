const mongoose = require('mongoose');

const objetoSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 80 },
  descripcion: { type: String, required: true, trim: true, maxlength: 500 },
  tipo: { type: String, enum: ['donar', 'cambiar'], required: true },
  ciudad: { type: String, required: true, trim: true, maxlength: 60 },
  contacto: { type: String, required: true, trim: true, maxlength: 80 },
  foto: { type: String, required: true },
  estado: { type: String, enum: ['disponible', 'reservado', 'entregado'], default: 'disponible' },
  moderacion: { type: String, enum: ['pendiente', 'aprobado', 'rechazado'], default: 'pendiente' },
  motivo: { type: String, default: '' },
  autor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Objeto', objetoSchema);
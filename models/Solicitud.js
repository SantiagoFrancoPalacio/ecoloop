const mongoose = require('mongoose');

const solicitudSchema = new mongoose.Schema({
  objeto: { type: mongoose.Schema.Types.ObjectId, ref: 'Objeto', required: true },
  solicitante: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  dueno: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  motivo: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 },
  estado: { type: String, enum: ['pendiente', 'aprobada', 'rechazada'], default: 'pendiente' },
  respuesta: { type: String, default: '', maxlength: 300 }
}, { timestamps: true });

solicitudSchema.index({ objeto: 1, solicitante: 1 }, { unique: true });

module.exports = mongoose.model('Solicitud', solicitudSchema);
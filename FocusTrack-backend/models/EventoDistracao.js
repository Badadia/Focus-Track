const mongoose = require("mongoose")

const eventoSchema = new mongoose.Schema({
  id_sessao_sql: Number,
  timestamp_evento: { type: Date, default: Date.now },
  tipo_gatilho: String,
  leitura_sensores: { graus_inclinacao: Number },
})

module.exports = mongoose.model(
  "EventoDistracao",
  eventoSchema,
  "historico_distracoes",
)

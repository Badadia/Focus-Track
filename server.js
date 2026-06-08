require("dotenv").config()
const mqtt = require("mqtt")
const mongoose = require("mongoose")

const MONGO_URI = process.env.MONGO_URI

const eventoSchema = new mongoose.Schema({
  id_sessao_sql: Number,
  timestamp_evento: { type: Date, default: Date.now },
  tipo_gatilho: String,
  leitura_sensores: {
    graus_inclinacao: Number,
  },
})

const EventoDistracao = mongoose.model(
  "EventoDistracao",
  eventoSchema,
  "historico_distracoes",
)

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("🗄️ Conectado ao MongoDB com sucesso!"))
  .catch((err) => console.log("❌ Erro ao conectar no MongoDB:", err))

const BROKER_URL = "mqtt://broker.hivemq.com"
const TOPICO_SENSOR = "focustrack/alunoX/postura"
const TOPICO_ATUADOR = "focustrack/alunoX/motor"

const client = mqtt.connect(BROKER_URL)

client.on("connect", () => {
  console.log("✅ Conectado ao Broker MQTT!")
  client.subscribe(TOPICO_SENSOR)
})

client.on("message", async (topic, message) => {
  const conteudo = message.toString()
  console.log(`\n📩 [${topic}] Mensagem: ${conteudo}`)

  if (topic === TOPICO_SENSOR) {
    if (conteudo === "CURVADO") {
      console.log(
        "⚠️ Alerta de distração! Ligando motor e SALVANDO NO BANCO...",
      )

      client.publish(TOPICO_ATUADOR, "LIGAR_MOTOR")

      try {
        const novoAlerta = new EventoDistracao({
          id_sessao_sql: 1045,
          tipo_gatilho: "postura_curvada",
          leitura_sensores: { graus_inclinacao: 35.0 },
        })
        await novoAlerta.save()
        console.log(
          "💾 Registro de distração salvo no banco de dados com sucesso!",
        )
      } catch (erro) {
        console.log("Erro ao salvar no banco:", erro)
      }
    } else if (conteudo === "NORMAL") {
      console.log("✅ Postura corrigida! Mandando o ESP32 desligar o motor...")
      client.publish(TOPICO_ATUADOR, "DESLIGAR_MOTOR")
    }
  }
})

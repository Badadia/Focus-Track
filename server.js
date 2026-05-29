const mqtt = require("mqtt")

const BROKER_URL = "mqtt://broker.hivemq.com"
const TOPICO_SENSOR = "focustrack/alunoX/postura"
const TOPICO_ATUADOR = "focustrack/alunoX/motor"

console.log(`Tentando conectar ao broker: ${BROKER_URL}...`)
const client = mqtt.connect(BROKER_URL)

client.on("connect", () => {
  console.log("✅ Conectado ao Broker MQTT com sucesso!")

  client.subscribe(TOPICO_SENSOR, (err) => {
    if (!err) {
      console.log(`🎧 Escutando mensagens no tópico: ${TOPICO_SENSOR}`)
    }
  })

  client.publish(TOPICO_SENSOR, "Iniciando sistema FocusTrack!")
})

client.on("message", (topic, message) => {
  const conteudo = message.toString()
  console.log(`\n📩 [${topic}] Mensagem: ${conteudo}`)

  if (topic === TOPICO_SENSOR) {
    if (conteudo === "CURVADO") {
      console.log("⚠️ Alerta de distração! Mandando o ESP32 vibrar o motor...")
      client.publish(TOPICO_ATUADOR, "LIGAR_MOTOR")
    } else if (conteudo === "NORMAL") {
      console.log("✅ Postura corrigida! Mandando o ESP32 desligar o motor...")
      client.publish(TOPICO_ATUADOR, "DESLIGAR_MOTOR")
    }
  }
})

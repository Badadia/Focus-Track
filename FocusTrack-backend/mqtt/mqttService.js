const mqtt = require("mqtt")

const BROKER_URL = "mqtt://broker.hivemq.com"
const TOPICO_SENSOR = "focustrack/alunoX/postura"
const TOPICO_ATUADOR = "focustrack/alunoX/motor"

const client = mqtt.connect(BROKER_URL)

client.on("connect", () => {
  console.log("✅ Conectado ao Broker MQTT!")
  client.subscribe(TOPICO_SENSOR)
})

module.exports = { client, TOPICO_SENSOR, TOPICO_ATUADOR }

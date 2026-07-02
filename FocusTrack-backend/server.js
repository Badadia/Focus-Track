require("dotenv").config()
const http = require("http")
const express = require("express")
const cors = require("cors")
const { Server } = require("socket.io")
const mqtt = require("mqtt")
const prisma = require("./database/prismaConnection")

// Conexões
const conectarMongo = require("./database/mongoConnection")
const { client, TOPICO_SENSOR, TOPICO_ATUADOR } = require("./mqtt/mqttService")
const EventoDistracao = require("./models/EventoDistracao")

// Rotas
const materiaRoutes = require("./routes/materiaRoutes")
const sessaoRoutes = require("./routes/sessaoRoutes")
const dashboardRoutes = require("./routes/dashboardRoutes")
const { getSessaoAtualId } = require("./controllers/sessaoController")

// Inicialização
conectarMongo()
const app = express()
app.use(cors())
app.use(express.json())

const server = http.createServer(app)
const io = new Server(server, { cors: { origin: "*" } })

io.on("connection", (socket) => {
  console.log("📱 Frontend (React) conectado ao WebSocket!")
})

// Usando as Rotas API
app.use("/api/materias", materiaRoutes)
app.use("/api/sessao", sessaoRoutes)
app.use("/api/dashboard", dashboardRoutes)
app.use("/api/sessoes", sessaoRoutes) // Histórico

// --- A ÚNICA REGRA DE NEGÓCIO QUE FICA AQUI ---
client.on("message", async (topic, message) => {
  const conteudo = message.toString()

  if (topic === TOPICO_SENSOR) {
    if (conteudo === "CURVADO") {
      console.log("⚠️ Alerta! Ligando motor e salvando...")
      io.emit("alerta_hardware", { status: "DISTRAIDO" })

      try {
        const idSessao = getSessaoAtualId() // Pega o ID lá do controller!
        if (idSessao) {
          const novoAlerta = new EventoDistracao({
            id_sessao_sql: idSessao,
            tipo_gatilho: "postura_curvada",
            leitura_sensores: { graus_inclinacao: 35.0 },
          })
          await novoAlerta.save()
        }
      } catch (erro) {
        console.log("Erro Mongo:", erro)
      }
    } else if (conteudo === "NORMAL") {
      console.log("✅ Postura corrigida!")
      io.emit("alerta_hardware", { status: "FOCADO" })
    }
  }
})

// Ligar Servidor
server.listen(3000, () => {
  console.log("🌐 Servidor API (MVC) rodando em http://localhost:3000")
})

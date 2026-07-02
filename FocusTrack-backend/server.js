require("dotenv").config()
const http = require("http")
const { Server } = require("socket.io")
const mqtt = require("mqtt")
const mongoose = require("mongoose")
const { Pool } = require("pg")
const { PrismaPg } = require("@prisma/adapter-pg")
const { PrismaClient } = require("@prisma/client")

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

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
      console.log("⚠️ Alerta de distração!")

      client.publish(TOPICO_ATUADOR, "LIGAR_MOTOR")

      io.emit("alerta_hardware", { status: "DISTRAIDO" })

      try {
        const novoAlerta = new EventoDistracao({
          id_sessao_sql: sessaoAtualId,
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
      io.emit("alerta_hardware", { status: "FOCADO" })
    }
  }
})

// =============
// 4. A API WEB
// =============
const express = require("express")
const cors = require("cors")

const app = express()
app.use(cors())
app.use(express.json())

const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: "*" },
})

io.on("connection", (socket) => {
  console.log("📱 Frontend (React) conectado ao WebSocket!")
})

// --- CRUD DE MATÉRIAS ---

app.post("/api/usuarios", async (req, res) => {
  try {
    const novoUsuario = await prisma.usuario.create({
      data: {
        nome: "Aluno Teste",
        email: "aluno@teste.com",
        senha_hash: "123456",
      },
    })
    res.status(201).json(novoUsuario)
  } catch (error) {
    res
      .status(500)
      .json({ erro: "Erro ao criar usuário", detalhe: error.message })
  }
})

app.get("/api/materias", async (req, res) => {
  try {
    const materias = await prisma.materia.findMany()
    res.json(materias)
  } catch (error) {
    res.status(500).json({ erro: "Erro ao buscar matérias" })
  }
})

app.post("/api/materias", async (req, res) => {
  try {
    const { nome, cor_tag } = req.body
    const novaMateria = await prisma.materia.create({
      data: {
        nome: nome,
        cor_tag: cor_tag,
        usuarioId: 1,
      },
    })
    res.status(201).json(novaMateria)
  } catch (error) {
    res.status(500).json({ erro: "Erro ao criar matéria" })
  }
})

app.delete("/api/materias/:id", async (req, res) => {
  try {
    const idMateria = parseInt(req.params.id)
    await prisma.materia.delete({
      where: { id: idMateria },
    })
    res.json({ mensagem: "Matéria excluída com sucesso!" })
  } catch (error) {
    res.status(400).json({
      erro: "Não é possível excluir uma matéria que já possui sessões de estudo vinculadas.",
    })
  }
})

app.post("/api/sessao/iniciar", async (req, res) => {
  try {
    const { materiaId } = req.body
    const novaSessao = await prisma.sessaoEstudo.create({
      data: { usuarioId: 1, materiaId: materiaId, status: "EM_ANDAMENTO" },
    })

    sessaoAtualId = novaSessao.id

    console.log("☁️ Avisando o ESP32 para INICIAR monitoramento...")
    client.publish(TOPICO_ATUADOR, "LIGAR_SESSAO")

    res.json({ mensagem: "Sessão iniciada!", sessao: novaSessao })
  } catch (error) {
    res.status(500).json({ erro: "Erro ao iniciar sessão" })
  }
})

app.put("/api/sessao/finalizar", async (req, res) => {
  try {
    if (!sessaoAtualId)
      return res.status(400).json({ erro: "Nenhuma sessão em andamento." })

    const totalAlertas = await EventoDistracao.countDocuments({
      id_sessao_sql: sessaoAtualId,
    })

    const sessaoFinalizada = await prisma.sessaoEstudo.update({
      where: { id: sessaoAtualId },
      data: {
        data_hora_fim: new Date(),
        status: "CONCLUIDA",
        qtd_alertas: totalAlertas,
      },
    })

    sessaoAtualId = null
    console.log(`☁️ Sessão encerrada! Total de distrações: ${totalAlertas}`)
    client.publish(TOPICO_ATUADOR, "DESLIGAR_SESSAO")

    res.json({
      mensagem: "Sessão finalizada com sucesso!",
      sessao: sessaoFinalizada,
    })
  } catch (error) {
    res.status(500).json({ erro: "Erro ao finalizar sessão" })
  }
})

app.get("/api/sessoes", async (req, res) => {
  try {
    const historico = await prisma.sessaoEstudo.findMany({
      where: { status: "CONCLUIDA" },
      include: { materia: true },
      orderBy: { data_hora_fim: "desc" },
    })
    res.json(historico)
  } catch (error) {
    res.status(500).json({ erro: "Erro ao buscar histórico" })
  }
})

let sessaoAtualId = null

app.post("/api/sessao/iniciar", async (req, res) => {
  try {
    const { materiaId } = req.body

    const novaSessao = await prisma.sessaoEstudo.create({
      data: {
        usuarioId: 1,
        materiaId: materiaId,
        status: "EM_ANDAMENTO",
      },
    })

    sessaoAtualId = novaSessao.id

    res.json({ mensagem: "Sessão iniciada!", sessao: novaSessao })
  } catch (error) {
    res.status(500).json({ erro: "Erro ao iniciar sessão" })
  }
})

app.put("/api/sessao/finalizar", async (req, res) => {
  try {
    if (!sessaoAtualId) {
      return res.status(400).json({ erro: "Nenhuma sessão em andamento." })
    }

    const sessaoFinalizada = await prisma.sessaoEstudo.update({
      where: { id: sessaoAtualId },
      data: {
        data_hora_fim: new Date(),
        status: "CONCLUIDA",
      },
    })

    sessaoAtualId = null
    res.json({
      mensagem: "Sessão finalizada com sucesso!",
      sessao: sessaoFinalizada,
    })
  } catch (error) {
    res.status(500).json({ erro: "Erro ao finalizar sessão" })
  }
})

app.get("/api/dashboard", async (req, res) => {
  try {
    const sessoes = await prisma.sessaoEstudo.findMany({
      include: { materia: true },
    })

    const distracoes = await EventoDistracao.find()

    const placar = {}

    distracoes.forEach((distracao) => {
      const sessao = sessoes.find((s) => s.id === distracao.id_sessao_sql)
      if (sessao && sessao.materia) {
        const nomeMateria = sessao.materia.nome
        placar[nomeMateria] = (placar[nomeMateria] || 0) + 1
      }
    })

    res.json({
      labels: Object.keys(placar),
      valores: Object.values(placar),
    })
  } catch (erro) {
    console.error(erro)
    res.status(500).json({ erro: "Erro ao gerar dados do gráfico" })
  }
})

server.listen(3000, () => {
  console.log("🌐 Servidor API + WebSockets rodando em http://localhost:3000")
})

const prisma = require("../database/prismaConnection")
const EventoDistracao = require("../models/EventoDistracao")
const { client, TOPICO_ATUADOR } = require("../mqtt/mqttService")

let sessaoAtualId = null

const iniciarSessao = async (req, res) => {
  try {
    const usuarioId = parseInt(req.headers["usuario-id"])
    const { materiaId } = req.body
    const novaSessao = await prisma.sessaoEstudo.create({
      data: { usuarioId, materiaId, status: "EM_ANDAMENTO" },
    })

    sessaoAtualId = novaSessao.id
    console.log("☁️ Avisando o ESP32 para INICIAR monitoramento...")
    client.publish(TOPICO_ATUADOR, "LIGAR_SESSAO")

    res.json({ mensagem: "Sessão iniciada!", sessao: novaSessao })
  } catch (error) {
    res.status(500).json({ erro: "Erro ao iniciar sessão" })
  }
}

const finalizarSessao = async (req, res) => {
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
}

const listarSessoes = async (req, res) => {
  try {
    const usuarioId = parseInt(req.headers["usuario-id"])
    const historico = await prisma.sessaoEstudo.findMany({
      where: { usuarioId, status: "CONCLUIDA" },
      include: { materia: true },
      orderBy: { data_hora_fim: "desc" },
    })
    res.json(historico)
  } catch (error) {
    res.status(500).json({ erro: "Erro ao buscar histórico" })
  }
}

const getSessaoAtualId = () => sessaoAtualId

module.exports = {
  iniciarSessao,
  finalizarSessao,
  listarSessoes,
  getSessaoAtualId,
}

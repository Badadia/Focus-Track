const prisma = require("../database/prismaConnection")
const EventoDistracao = require("../models/EventoDistracao")

const obterDashboard = async (req, res) => {
  try {
    const usuarioId = parseInt(req.headers["usuario-id"])
    const sessoes = await prisma.sessaoEstudo.findMany({
      where: { usuarioId },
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

    res.json({ labels: Object.keys(placar), valores: Object.values(placar) })
  } catch (erro) {
    console.error(erro)
    res.status(500).json({ erro: "Erro ao gerar dados do gráfico" })
  }
}

module.exports = { obterDashboard }

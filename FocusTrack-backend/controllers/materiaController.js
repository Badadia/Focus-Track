const prisma = require("../database/prismaConnection")

const listarMaterias = async (req, res) => {
  try {
    const materias = await prisma.materia.findMany()
    res.json(materias)
  } catch (error) {
    res.status(500).json({ erro: "Erro ao buscar matérias" })
  }
}

const criarMateria = async (req, res) => {
  try {
    const { nome, cor_tag } = req.body
    const novaMateria = await prisma.materia.create({
      data: { nome, cor_tag, usuarioId: 1 }, // Usuário 1 fixo para o MVP
    })
    res.status(201).json(novaMateria)
  } catch (error) {
    res.status(500).json({ erro: "Erro ao criar matéria" })
  }
}

const excluirMateria = async (req, res) => {
  try {
    const idMateria = parseInt(req.params.id)
    await prisma.materia.delete({ where: { id: idMateria } })
    res.json({ mensagem: "Matéria excluída com sucesso!" })
  } catch (error) {
    res.status(400).json({
      erro: "Não é possível excluir uma matéria que já possui sessões vinculadas.",
    })
  }
}

module.exports = { listarMaterias, criarMateria, excluirMateria }

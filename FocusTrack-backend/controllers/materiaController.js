const prisma = require("../database/prismaConnection")

const listarMaterias = async (req, res) => {
  try {
    const usuarioId = parseInt(req.headers["usuario-id"])
    const materias = await prisma.materia.findMany({ where: { usuarioId } })
    res.json(materias)
  } catch (error) {
    res.status(500).json({ erro: "Erro" })
  }
}

const criarMateria = async (req, res) => {
  try {
    const usuarioId = parseInt(req.headers["usuario-id"])
    const { nome, cor_tag } = req.body
    const novaMateria = await prisma.materia.create({
      data: { nome, cor_tag, usuarioId },
    })
    res.status(201).json(novaMateria)
  } catch (error) {
    res.status(500).json({ erro: "Erro" })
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

const editarMateria = async (req, res) => {
  try {
    const idMateria = parseInt(req.params.id)
    const { nome, cor_tag } = req.body

    const materiaAtualizada = await prisma.materia.update({
      where: { id: idMateria },
      data: { nome, cor_tag },
    })

    res.json(materiaAtualizada)
  } catch (error) {
    res.status(500).json({ erro: "Erro ao atualizar matéria" })
  }
}

module.exports = { listarMaterias, criarMateria, excluirMateria, editarMateria }

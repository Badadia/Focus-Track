const prisma = require("../database/prismaConnection")

const login = async (req, res) => {
  try {
    const { email, senha } = req.body
    const usuario = await prisma.usuario.findUnique({ where: { email } })

    if (!usuario || usuario.senha_hash !== senha) {
      return res.status(401).json({ erro: "E-mail ou senha incorretos!" })
    }

    res.json({ id: usuario.id, nome: usuario.nome, email: usuario.email })
  } catch (error) {
    res.status(500).json({ erro: "Erro no servidor ao fazer login." })
  }
}

const cadastro = async (req, res) => {
  try {
    const { nome, email, senha } = req.body

    const usuarioExistente = await prisma.usuario.findUnique({
      where: { email },
    })
    if (usuarioExistente) {
      return res.status(400).json({ erro: "Esse e-mail já está cadastrado!" })
    }

    const novoUsuario = await prisma.usuario.create({
      data: {
        nome: nome,
        email: email,
        senha_hash: senha,
      },
    })

    res.status(201).json({
      id: novoUsuario.id,
      nome: novoUsuario.nome,
      email: novoUsuario.email,
    })
  } catch (error) {
    res.status(500).json({ erro: "Erro ao cadastrar usuário." })
  }
}

module.exports = { login, cadastro }

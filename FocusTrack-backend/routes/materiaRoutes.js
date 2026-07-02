const express = require("express")
const router = express.Router()
const materiaController = require("../controllers/materiaController")

// Quando alguém acessar /api/materias, ele chama a função certa no controller
router.get("/", materiaController.listarMaterias)
router.post("/", materiaController.criarMateria)
router.delete("/:id", materiaController.excluirMateria)

module.exports = router

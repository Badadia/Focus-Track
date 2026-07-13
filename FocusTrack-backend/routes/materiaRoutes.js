const express = require("express")
const router = express.Router()
const materiaController = require("../controllers/materiaController")

router.get("/", materiaController.listarMaterias)
router.post("/", materiaController.criarMateria)
router.delete("/:id", materiaController.excluirMateria)
router.put("/:id", materiaController.editarMateria)

module.exports = router

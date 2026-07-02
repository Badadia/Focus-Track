const express = require("express")
const router = express.Router()
const sessaoController = require("../controllers/sessaoController")

router.post("/iniciar", sessaoController.iniciarSessao)
router.put("/finalizar", sessaoController.finalizarSessao)
router.get("/", sessaoController.listarSessoes)

module.exports = router

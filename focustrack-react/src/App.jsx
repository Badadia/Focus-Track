import { useState, useEffect } from "react"
import { BrowserRouter } from "react-router-dom"
import io from "socket.io-client"
import "./index.css"

import Sidebar from "./components/Sidebar"
import RoutesApp from "./routes/RoutesApp"

const socket = io("http://localhost:3000")

function App() {
  // O Status do Aluno fica aqui no topo, porque o WebSocket precisa estar sempre ouvindo, independente da tela
  const [statusAluno, setStatusAluno] = useState("FOCADO")

  useEffect(() => {
    socket.on("alerta_hardware", (dados) => {
      console.log("Status recebido do ESP32:", dados.status)
      setStatusAluno(dados.status)
    })

    return () => socket.off("alerta_hardware")
  }, [])

  return (
    <BrowserRouter>
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          {/* Aqui as páginas vão se alternar! */}
          <RoutesApp statusAluno={statusAluno} />
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App

import { useState, useEffect } from "react"
import { BrowserRouter } from "react-router-dom"
import io from "socket.io-client"
import "./index.css"

import Sidebar from "./components/Sidebar"
import RoutesApp from "./routes/RoutesApp"
import Login from "./pages/Login"

const socket = io("http://localhost:3000")

function App() {
  const [statusAluno, setStatusAluno] = useState("FOCADO")

  const [usuarioLogado, setUsuarioLogado] = useState(() => {
    const salvo = localStorage.getItem("usuarioFocusTrack")
    return salvo ? JSON.parse(salvo) : null
  })

  useEffect(() => {
    socket.on("alerta_hardware", (dados) => {
      setStatusAluno(dados.status)
    })
    return () => socket.off("alerta_hardware")
  }, [])

  const handleLogout = () => {
    localStorage.removeItem("usuarioFocusTrack")
    setUsuarioLogado(null)
  }

  if (!usuarioLogado) {
    return <Login onLoginSucesso={(user) => setUsuarioLogado(user)} />
  }

  return (
    <BrowserRouter>
      <div className="app-container">
        <Sidebar usuario={usuarioLogado} onLogout={handleLogout} />
        <main className="main-content">
          <RoutesApp statusAluno={statusAluno} />
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App

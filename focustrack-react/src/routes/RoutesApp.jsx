import { Routes, Route } from "react-router-dom"

import Dashboard from "../pages/Dashboard"
import ModoFoco from "../pages/ModoFoco"
import Materias from "../pages/Materias"

function RoutesApp({ statusAluno }) {
  return (
    <Routes>
      <Route path="/" element={<Dashboard statusAluno={statusAluno} />} />
      <Route path="/foco" element={<ModoFoco statusAluno={statusAluno} />} />
      <Route path="/materias" element={<Materias />} />
    </Routes>
  )
}

export default RoutesApp

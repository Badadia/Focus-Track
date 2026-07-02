import { Link, useLocation } from "react-router-dom"

function Sidebar() {
  const location = useLocation()

  return (
    <aside className="sidebar">
      <div className="logo">
        <span>🧠</span> FocusTrack
      </div>
      <ul className="nav-links">
        <li className={location.pathname === "/" ? "active" : ""}>
          <Link
            to="/"
            style={{
              textDecoration: "none",
              color: "inherit",
              display: "flex",
              gap: "10px",
              width: "100%",
            }}
          >
            <span>📊</span> Dashboard
          </Link>
        </li>
        <li className={location.pathname === "/foco" ? "active" : ""}>
          <Link
            to="/foco"
            style={{
              textDecoration: "none",
              color: "inherit",
              display: "flex",
              gap: "10px",
              width: "100%",
            }}
          >
            <span>⏱️</span> Modo Foco
          </Link>
        </li>
        <li className={location.pathname === "/materias" ? "active" : ""}>
          <Link
            to="/materias"
            style={{
              textDecoration: "none",
              color: "inherit",
              display: "flex",
              gap: "10px",
              width: "100%",
            }}
          >
            <span>📚</span> Matérias
          </Link>
        </li>
      </ul>
      <div className="user-profile">
        <div className="user-info">
          <span className="user-name">Aluno Teste</span>
          <span className="user-status">
            <div className="status-dot online"></div> Online
          </span>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar

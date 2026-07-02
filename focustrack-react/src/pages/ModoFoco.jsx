import { useState, useEffect, useRef, memo } from "react"
import { useNavigate } from "react-router-dom"

const ModoFoco = memo(function ModoFoco({ statusAluno }) {
  const [materias, setMaterias] = useState([])
  const [materiaSelecionada, setMateriaSelecionada] = useState("")
  const [sessaoAtiva, setSessaoAtiva] = useState(false)
  const [tempoSegundos, setTempoSegundos] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const timerRef = useRef(null)
  const fetchedRef = useRef(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (fetchedRef.current) return
    fetchedRef.current = true
    fetch("http://localhost:3000/api/materias")
      .then((res) => res.json())
      .then((dados) => {
        setMaterias(dados)
        if (dados.length > 0) setMateriaSelecionada(String(dados[0].id))
        setCarregando(false)
      })
  }, [])

  const iniciarSessao = async () => {
    if (!materiaSelecionada) return alert("Selecione uma matéria!")
    try {
      await fetch("http://localhost:3000/api/sessao/iniciar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ materiaId: parseInt(materiaSelecionada) }),
      })
      setSessaoAtiva(true)
      timerRef.current = setInterval(
        () => setTempoSegundos((prev) => prev + 1),
        1000,
      )
    } catch (erro) {
      console.error(erro)
    }
  }

  const pararSessao = async () => {
    try {
      await fetch("http://localhost:3000/api/sessao/finalizar", {
        method: "PUT",
      })
      setSessaoAtiva(false)
      clearInterval(timerRef.current)
      alert(`Sessão finalizada! Tempo: ${formatarTempo(tempoSegundos)}`)
      setTempoSegundos(0)
      navigate("/")
    } catch (erro) {
      console.error(erro)
    }
  }

  const formatarTempo = (total) => {
    return `${Math.floor(total / 60)
      .toString()
      .padStart(2, "0")}:${(total % 60).toString().padStart(2, "0")}`
  }

  return (
    <>
      <div className="page-header">
        <h1>Modo Foco</h1>
        <p>Inicie sua sessão para ativar os sensores</p>
      </div>

      {carregando ? (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginTop: "5rem",
          }}
        >
          <p style={{ color: "var(--text-muted)" }}>
            Preparando o cronômetro...
          </p>
        </div>
      ) : (
        <div className="focus-container">
          <select
            style={{
              marginBottom: "2rem",
              width: "250px",
              padding: "10px",
              borderRadius: "8px",
            }}
            value={materiaSelecionada}
            onChange={(e) => setMateriaSelecionada(e.target.value)}
            disabled={sessaoAtiva || materias.length === 0}
          >
            <option value="" disabled>
              -- Selecione a Matéria --
            </option>
            {materias.map((m) => (
              <option key={m.id} value={String(m.id)}>
                {m.nome}
              </option>
            ))}
          </select>

          <div
            className="timer-circle"
            style={{
              borderColor:
                statusAluno === "DISTRAIDO"
                  ? "#EF4444"
                  : "rgba(139, 92, 246, 0.3)",
            }}
          >
            <div className="time-display">{formatarTempo(tempoSegundos)}</div>
            <div className="timer-label">
              {sessaoAtiva ? "Sessão em Andamento" : "Pronto para Estudar"}
            </div>
          </div>

          <div className="focus-controls">
            {!sessaoAtiva ? (
              <button
                className="btn-circle"
                onClick={iniciarSessao}
                style={{ background: "var(--status-success)", color: "#fff" }}
              >
                ▶
              </button>
            ) : (
              <button
                className="btn-circle"
                onClick={pararSessao}
                style={{ background: "var(--status-danger)", color: "#fff" }}
              >
                ⏹
              </button>
            )}
          </div>

          {sessaoAtiva && (
            <div className="live-sensors" style={{ marginTop: "2rem" }}>
              <div
                className="live-sensor-badge"
                style={{
                  borderColor:
                    statusAluno === "DISTRAIDO"
                      ? "#EF4444"
                      : "var(--border-glass)",
                }}
              >
                <span>{statusAluno === "DISTRAIDO" ? "⚠️" : "✅"}</span>
                <span>Monitoramento Ativo</span>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
})

export default ModoFoco

import { useState, useEffect, useRef } from "react"
import io from "socket.io-client"
import "./index.css"

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js"
import { Bar } from "react-chartjs-2"

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

const socket = io("http://localhost:3000")

function App() {
  const [materias, setMaterias] = useState([])
  const [statusAluno, setStatusAluno] = useState("FOCADO")

  // --- NOVOS ESTADOS PARA O MODO FOCO ---
  const [abaAtiva, setAbaAtiva] = useState("DASHBOARD") // Navegação
  const [materiaSelecionada, setMateriaSelecionada] = useState("")
  const [sessaoAtiva, setSessaoAtiva] = useState(false)
  const [tempoSegundos, setTempoSegundos] = useState(0)
  const [dadosGrafico, setDadosGrafico] = useState(null)
  const [novaMateria, setNovaMateria] = useState({
    nome: "",
    cor_tag: "#8B5CF6",
  })
  const [historicoSessoes, setHistoricoSessoes] = useState([])
  const timerRef = useRef(null)

  useEffect(() => {
    // 1. BUSCA AS MATÉRIAS
    fetch("http://localhost:3000/api/materias")
      .then((res) => res.json())
      .then((dados) => {
        setMaterias(dados)
        if (dados.length > 0) setMateriaSelecionada(String(dados[0].id))
      })
      .catch((erro) => console.error("Erro ao buscar matérias:", erro))

    // 2. FUNÇÃO QUE BUSCA O GRÁFICO (Separamos para poder chamar várias vezes)
    const atualizarGrafico = () => {
      fetch("http://localhost:3000/api/dashboard")
        .then((res) => res.json())
        .then((dados) => {
          if (dados.labels && dados.labels.length > 0) {
            setDadosGrafico({
              labels: dados.labels,
              datasets: [
                {
                  label: "Alertas de Distração",
                  data: dados.valores,
                  backgroundColor: "rgba(139, 92, 246, 0.6)",
                  borderColor: "rgba(139, 92, 246, 1)",
                  borderWidth: 1,
                  borderRadius: 6,
                },
              ],
            })
          }
        })
        .catch((erro) => console.error("Erro no gráfico:", erro))
    }

    // Chama o gráfico a primeira vez que a tela carrega
    atualizarGrafico()

    const atualizarHistorico = () => {
      fetch("http://localhost:3000/api/sessoes")
        .then((res) => res.json())
        .then((dados) => setHistoricoSessoes(dados))
        .catch((erro) => console.error("Erro no histórico:", erro))
    }

    // Chame a função quando a tela carregar (logo abaixo de onde chama o atualizarGrafico())
    atualizarHistorico()

    // 3. ESCUTA O HARDWARE EM TEMPO REAL
    socket.on("alerta_hardware", (dados) => {
      console.log("Status recebido do ESP32:", dados.status)
      setStatusAluno(dados.status)

      // A MÁGICA AQUI: Se distraiu, manda o gráfico se atualizar sozinho!
      if (dados.status === "DISTRAIDO") {
        // Espera 500ms (meio segundo) pra dar tempo do Node.js salvar no Mongo
        setTimeout(() => {
          atualizarGrafico()
        }, 500)
      }
    })

    return () => socket.off("alerta_hardware")
  }, [])

  // --- FUNÇÕES DO CRONÔMETRO E API ---
  const iniciarSessao = async () => {
    if (!materiaSelecionada) return alert("Selecione uma matéria primeiro!")

    try {
      // Avisa a API que a sessão começou
      await fetch("http://localhost:3000/api/sessao/iniciar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ materiaId: parseInt(materiaSelecionada) }),
      })

      setSessaoAtiva(true)
      // Inicia o relógio na tela
      timerRef.current = setInterval(() => {
        setTempoSegundos((prev) => prev + 1)
      }, 1000)
    } catch (erro) {
      console.error("Erro ao iniciar sessão", erro)
    }
  }

  const pararSessao = async () => {
    try {
      // Avisa a API que a sessão acabou
      await fetch("http://localhost:3000/api/sessao/finalizar", {
        method: "PUT",
      })

      setSessaoAtiva(false)
      clearInterval(timerRef.current)
      alert(`Sessão finalizada! Tempo total: ${formatarTempo(tempoSegundos)}`)
      setTempoSegundos(0) // Zera o relógio

      window.location.reload()
    } catch (erro) {
      console.error("Erro ao finalizar sessão", erro)
    }
  }

  // --- FUNÇÕES DO CRUD DE MATÉRIAS ---
  const criarMateria = async (e) => {
    e.preventDefault() // Impede a página de recarregar
    if (!novaMateria.nome) return alert("Digite o nome da matéria!")

    try {
      const res = await fetch("http://localhost:3000/api/materias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(novaMateria),
      })
      const materiaCriada = await res.json()

      // Adiciona a matéria nova na lista da tela sem precisar recarregar a página
      setMaterias([...materias, materiaCriada])
      setNovaMateria({ nome: "", cor_tag: "#8B5CF6" }) // Limpa o formulário
    } catch (erro) {
      console.error("Erro ao criar matéria:", erro)
    }
  }

  const excluirMateria = async (id) => {
    if (!window.confirm("Tem certeza que deseja excluir esta matéria?")) return

    try {
      const res = await fetch(`http://localhost:3000/api/materias/${id}`, {
        method: "DELETE",
      })

      if (res.ok) {
        // Remove a matéria da tela
        setMaterias(materias.filter((m) => m.id !== id))
      } else {
        const erro = await res.json()
        alert(erro.erro) // Mostra o aviso se a matéria já tiver sessões
      }
    } catch (erro) {
      console.error("Erro ao excluir matéria:", erro)
    }
  }

  // Formata os segundos para MM:SS
  const formatarTempo = (totalSegundos) => {
    const minutos = Math.floor(totalSegundos / 60)
      .toString()
      .padStart(2, "0")
    const segundos = (totalSegundos % 60).toString().padStart(2, "0")
    return `${minutos}:${segundos}`
  }

  return (
    <div className="app-container">
      {/* MENU LATERAL */}
      <aside className="sidebar">
        <div className="logo">
          <span>🧠</span> FocusTrack
        </div>
        <ul className="nav-links">
          <li
            className={abaAtiva === "DASHBOARD" ? "active" : ""}
            onClick={() => setAbaAtiva("DASHBOARD")}
          >
            <span>📊</span> Dashboard
          </li>
          <li
            className={abaAtiva === "FOCO" ? "active" : ""}
            onClick={() => setAbaAtiva("FOCO")}
          >
            <span>⏱️</span> Modo Foco
          </li>
          <li
            className={abaAtiva === "MATERIAS" ? "active" : ""}
            onClick={() => setAbaAtiva("MATERIAS")}
          >
            <span>📚</span> Matérias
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

      <main className="main-content">
        {/* =========================================
            TELA 1: DASHBOARD
        ========================================== */}
        {abaAtiva === "DASHBOARD" && (
          <>
            <div className="page-header">
              <h1>Dashboard Geral</h1>
              <p>Acompanhe seu desempenho e níveis de distração</p>
            </div>
            <div className="dashboard-grid">
              <div
                className="stat-card glass-card"
                style={{
                  gridColumn: "span 12",
                  backgroundColor:
                    statusAluno === "DISTRAIDO"
                      ? "rgba(239, 68, 68, 0.2)"
                      : "rgba(16, 185, 129, 0.1)",
                }}
              >
                <h2>Status do Sensor (IoT)</h2>
                <div className="sensor-item">
                  <div className="sensor-info">
                    <span className="sensor-icon">👀</span>
                    <span
                      className="sensor-value"
                      style={{
                        color:
                          statusAluno === "DISTRAIDO" ? "#EF4444" : "#10B981",
                      }}
                    >
                      {statusAluno === "DISTRAIDO"
                        ? "⚠️ POSTURA INCORRETA DETECTADA!"
                        : "✅ Focado e com boa postura"}
                    </span>
                  </div>
                </div>
              </div>

              {/* O GRÁFICO REAL */}
              <div
                className="glass-card chart-card"
                style={{ gridColumn: "span 12" }}
              >
                <h2>Frequência de Distrações por Matéria</h2>
                <div
                  style={{
                    height: "250px",
                    display: "flex",
                    justifyContent: "center",
                    marginTop: "20px",
                  }}
                >
                  {dadosGrafico ? (
                    <Bar
                      data={dadosGrafico}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: {
                          y: { beginAtZero: true, ticks: { color: "#94A3B8" } },
                          x: { ticks: { color: "#94A3B8" } },
                        },
                      }}
                    />
                  ) : (
                    <p style={{ color: "var(--text-muted)" }}>
                      Nenhum dado de distração registrado ainda.
                    </p>
                  )}
                </div>
              </div>
            </div>
            {/* HISTÓRICO DE ESTUDOS */}
            <div
              className="glass-card"
              style={{ gridColumn: "span 12", marginTop: "1.5rem" }}
            >
              <div className="crud-header">
                <h2>Histórico de Sessões</h2>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Disciplina</th>
                      <th>Status / Alertas de Foco</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historicoSessoes.length === 0 ? (
                      <tr>
                        <td
                          colSpan="3"
                          style={{ textAlign: "center", padding: "2rem" }}
                        >
                          Nenhuma sessão concluída ainda.
                        </td>
                      </tr>
                    ) : (
                      historicoSessoes.map((sessao) => {
                        // Formatar a data para ficar bonita (Ex: 23/06/2026 14:30)
                        const dataFim = new Date(
                          sessao.data_hora_fim,
                        ).toLocaleString("pt-BR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                        return (
                          <tr key={sessao.id}>
                            <td>{dataFim}</td>
                            <td>
                              <span
                                className="badge"
                                style={{
                                  backgroundColor:
                                    sessao.materia.cor_tag + "33",
                                  color: sessao.materia.cor_tag,
                                  border: `1px solid ${sessao.materia.cor_tag}`,
                                }}
                              >
                                {sessao.materia.nome}
                              </span>
                            </td>
                            <td>
                              {sessao.qtd_alertas === 0 ? (
                                <span
                                  style={{
                                    color: "#10B981",
                                    fontWeight: "bold",
                                  }}
                                >
                                  🎯 Foco Perfeito (0 alertas)
                                </span>
                              ) : (
                                <span style={{ color: "#EF4444" }}>
                                  ⚠️ {sessao.qtd_alertas} interrupções
                                  registradas
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* =========================================
            TELA 2: MODO FOCO
        ========================================== */}
        {abaAtiva === "FOCO" && (
          <>
            <div className="page-header">
              <h1>Modo Foco</h1>
              <p>Inicie sua sessão para ativar os sensores</p>
            </div>

            <div className="focus-container">
              {/* Seletor de Matérias */}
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

              {/* Cronômetro Visual */}
              <div
                className="timer-circle"
                style={{
                  borderColor:
                    statusAluno === "DISTRAIDO"
                      ? "#EF4444"
                      : "rgba(139, 92, 246, 0.3)",
                }}
              >
                <div className="time-display">
                  {formatarTempo(tempoSegundos)}
                </div>
                <div className="timer-label">
                  {sessaoAtiva ? "Sessão em Andamento" : "Pronto para Estudar"}
                </div>
              </div>

              {/* Botões de Controle */}
              <div className="focus-controls">
                {!sessaoAtiva ? (
                  <button
                    className="btn-circle"
                    onClick={iniciarSessao}
                    style={{
                      background: "var(--status-success)",
                      color: "#fff",
                    }}
                  >
                    ▶
                  </button>
                ) : (
                  <button
                    className="btn-circle"
                    onClick={pararSessao}
                    style={{
                      background: "var(--status-danger)",
                      color: "#fff",
                    }}
                  >
                    ⏹
                  </button>
                )}
              </div>

              {/* Indicador ao Vivo */}
              {sessaoAtiva && (
                <div className="live-sensors">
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
          </>
        )}

        {/* =========================================
            TELA 3: GESTÃO DE MATÉRIAS (CRUD)
        ========================================== */}
        {abaAtiva === "MATERIAS" && (
          <>
            <div className="page-header">
              <h1>Minhas Matérias</h1>
              <p>Gerencie as disciplinas do seu edital ou semestre</p>
            </div>

            <div className="dashboard-grid">
              {/* FORMULÁRIO DE CADASTRO */}
              <div
                className="glass-card"
                style={{ gridColumn: "span 4", height: "fit-content" }}
              >
                <h2>Nova Matéria</h2>
                <form onSubmit={criarMateria} style={{ marginTop: "1.5rem" }}>
                  <div className="form-group">
                    <label>Nome da Disciplina</label>
                    <input
                      type="text"
                      placeholder="Ex: Direito Constitucional"
                      value={novaMateria.nome}
                      onChange={(e) =>
                        setNovaMateria({ ...novaMateria, nome: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Cor de Identificação</label>
                    <input
                      type="color"
                      value={novaMateria.cor_tag}
                      onChange={(e) =>
                        setNovaMateria({
                          ...novaMateria,
                          cor_tag: e.target.value,
                        })
                      }
                      style={{
                        height: "50px",
                        cursor: "pointer",
                        padding: "5px",
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{
                      width: "100%",
                      marginTop: "1rem",
                      justifyContent: "center",
                    }}
                  >
                    <span>➕</span> Adicionar
                  </button>
                </form>
              </div>

              {/* TABELA DE MATÉRIAS */}
              <div className="glass-card" style={{ gridColumn: "span 8" }}>
                <div className="crud-header">
                  <h2>Disciplinas Cadastradas</h2>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Disciplina</th>
                        <th>Tag Visual</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {materias.length === 0 ? (
                        <tr>
                          <td
                            colSpan="4"
                            style={{ textAlign: "center", padding: "2rem" }}
                          >
                            Nenhuma matéria cadastrada.
                          </td>
                        </tr>
                      ) : (
                        materias.map((materia) => (
                          <tr key={materia.id}>
                            <td>#{materia.id}</td>
                            <td style={{ fontWeight: "500" }}>
                              {materia.nome}
                            </td>
                            <td>
                              <span
                                className="badge"
                                style={{
                                  backgroundColor: materia.cor_tag + "33",
                                  color: materia.cor_tag,
                                  border: `1px solid ${materia.cor_tag}`,
                                }}
                              >
                                {materia.cor_tag}
                              </span>
                            </td>
                            <td>
                              <div className="action-btns">
                                {/* Botão de Excluir */}
                                <button
                                  className="btn-icon delete"
                                  onClick={() => excluirMateria(materia.id)}
                                  title="Excluir"
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default App

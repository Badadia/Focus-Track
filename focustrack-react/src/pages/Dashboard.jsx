import { useState, useEffect } from "react"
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

function Dashboard({ statusAluno }) {
  const [dadosGrafico, setDadosGrafico] = useState(null)
  const [historicoSessoes, setHistoricoSessoes] = useState([])

  const usuario = JSON.parse(localStorage.getItem("usuarioFocusTrack"))

  const atualizarGrafico = () => {
    fetch("http://localhost:3000/api/dashboard", {
      headers: { "usuario-id": usuario.id },
    })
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
        } else {
          setDadosGrafico(null)
        }
      })
      .catch((erro) => console.error("Erro no gráfico:", erro))
  }

  const atualizarHistorico = () => {
    fetch("http://localhost:3000/api/sessoes", {
      headers: { "usuario-id": usuario.id },
    })
      .then((res) => res.json())
      .then((dados) => setHistoricoSessoes(dados))
      .catch((erro) => console.error("Erro no histórico:", erro))
  }

  useEffect(() => {
    atualizarGrafico()
    atualizarHistorico()
  }, [])

  useEffect(() => {
    if (statusAluno === "DISTRAIDO") {
      setTimeout(() => atualizarGrafico(), 500)
    }
  }, [statusAluno])

  return (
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
                  color: statusAluno === "DISTRAIDO" ? "#EF4444" : "#10B981",
                }}
              >
                {statusAluno === "DISTRAIDO"
                  ? "⚠️ POSTURA INCORRETA DETECTADA!"
                  : "✅ Focado e com boa postura"}
              </span>
            </div>
          </div>
        </div>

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
                }}
              />
            ) : (
              <p style={{ color: "var(--text-muted)" }}>
                Nenhum dado de distração registrado ainda.
              </p>
            )}
          </div>
        </div>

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
                  <th>Status / Alertas</th>
                </tr>
              </thead>
              <tbody>
                {historicoSessoes.length === 0 ? (
                  <tr>
                    <td
                      colSpan="3"
                      style={{ textAlign: "center", padding: "2rem" }}
                    >
                      Nenhuma sessão concluída.
                    </td>
                  </tr>
                ) : (
                  historicoSessoes.map((sessao) => (
                    <tr key={sessao.id}>
                      <td>
                        {new Date(sessao.data_hora_fim).toLocaleString(
                          "pt-BR",
                          { dateStyle: "short", timeStyle: "short" },
                        )}
                      </td>
                      <td>
                        <span
                          className="badge"
                          style={{
                            backgroundColor: sessao.materia.cor_tag + "33",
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
                            style={{ color: "#10B981", fontWeight: "bold" }}
                          >
                            🎯 Foco Perfeito (0 alertas)
                          </span>
                        ) : (
                          <span style={{ color: "#EF4444" }}>
                            ⚠️ {sessao.qtd_alertas} interrupções registradas
                          </span>
                        )}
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
  )
}

export default Dashboard

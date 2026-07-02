import { useState, useEffect } from "react"

function Materias() {
  const [materias, setMaterias] = useState([])
  const [novaMateria, setNovaMateria] = useState({
    nome: "",
    cor_tag: "#8B5CF6",
  })

  useEffect(() => {
    fetch("http://localhost:3000/api/materias")
      .then((res) => res.json())
      .then((dados) => setMaterias(dados))
  }, [])

  const criarMateria = async (e) => {
    e.preventDefault()
    if (!novaMateria.nome) return alert("Digite o nome da matéria!")
    try {
      const res = await fetch("http://localhost:3000/api/materias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(novaMateria),
      })
      const materiaCriada = await res.json()
      setMaterias([...materias, materiaCriada])
      setNovaMateria({ nome: "", cor_tag: "#8B5CF6" })
    } catch (erro) {
      console.error(erro)
    }
  }

  const excluirMateria = async (id) => {
    if (!window.confirm("Excluir matéria?")) return
    try {
      const res = await fetch(`http://localhost:3000/api/materias/${id}`, {
        method: "DELETE",
      })
      if (res.ok) {
        setMaterias(materias.filter((m) => m.id !== id))
      } else {
        const erro = await res.json()
        alert(erro.erro)
      }
    } catch (erro) {
      console.error(erro)
    }
  }

  return (
    <>
      <div className="page-header">
        <h1>Minhas Matérias</h1>
        <p>Gerencie as disciplinas do seu edital ou semestre</p>
      </div>

      <div className="dashboard-grid">
        {/* Formulário */}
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
                placeholder="Ex: Física"
                value={novaMateria.nome}
                onChange={(e) =>
                  setNovaMateria({ ...novaMateria, nome: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Cor</label>
              <input
                type="color"
                value={novaMateria.cor_tag}
                onChange={(e) =>
                  setNovaMateria({ ...novaMateria, cor_tag: e.target.value })
                }
                style={{ height: "50px", cursor: "pointer", padding: "5px" }}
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

        {/* Tabela */}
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
                      <td style={{ fontWeight: "500" }}>{materia.nome}</td>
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
                        <button
                          className="btn-icon delete"
                          onClick={() => excluirMateria(materia.id)}
                          title="Excluir"
                        >
                          🗑️
                        </button>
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

export default Materias

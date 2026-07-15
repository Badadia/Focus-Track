import { useState } from "react"

function Login({ onLoginSucesso }) {
  const [isModoLogin, setIsModoLogin] = useState(true)

  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErro("")

    const url = isModoLogin
      ? "http://localhost:3000/api/auth/login"
      : "http://localhost:3000/api/auth/cadastro"

    const payload = isModoLogin ? { email, senha } : { nome, email, senha }

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        const usuario = await res.json()
        localStorage.setItem("usuarioFocusTrack", JSON.stringify(usuario))
        onLoginSucesso(usuario)
      } else {
        const dadosErro = await res.json()
        setErro(dadosErro.erro)
      }
      // eslint-disable-next-line no-unused-vars
    } catch (error) {
      setErro("Falha ao conectar com o servidor.")
    }
  }

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        width: "100vw",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        className="glass-card"
        style={{ width: "400px", padding: "2rem", textAlign: "center" }}
      >
        <div
          className="logo"
          style={{
            justifyContent: "center",
            fontSize: "2rem",
            marginBottom: "1rem",
          }}
        >
          <span>🧠</span> FocusTrack
        </div>
        <p style={{ color: "var(--text-secondary)", marginBottom: "2rem" }}>
          {isModoLogin
            ? "Faça login para continuar"
            : "Crie sua conta gratuitamente"}
        </p>

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
        >
          {!isModoLogin && (
            <div className="form-group" style={{ textAlign: "left" }}>
              <label>Nome Completo</label>
              <input
                type="text"
                placeholder="Seu nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group" style={{ textAlign: "left" }}>
            <label>E-mail</label>
            <input
              type="email"
              placeholder="aluno@teste.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ textAlign: "left" }}>
            <label>Senha</label>
            <input
              type="password"
              placeholder="******"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </div>

          {erro && (
            <p style={{ color: "#EF4444", fontSize: "0.875rem" }}>{erro}</p>
          )}

          <button
            type="submit"
            className="btn-primary"
            style={{ justifyContent: "center", marginTop: "1rem" }}
          >
            {isModoLogin ? "Entrar no Sistema" : "Criar Conta e Entrar"}
          </button>
        </form>

        <div style={{ marginTop: "1.5rem", fontSize: "0.875rem" }}>
          <span style={{ color: "var(--text-secondary)" }}>
            {isModoLogin ? "Ainda não tem conta? " : "Já possui uma conta? "}
          </span>
          <button
            type="button"
            onClick={() => {
              setIsModoLogin(!isModoLogin)
              setErro("")
            }}
            style={{
              color: "var(--accent-primary)",
              fontWeight: "bold",
              textDecoration: "underline",
            }}
          >
            {isModoLogin ? "Cadastre-se" : "Faça Login"}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Login

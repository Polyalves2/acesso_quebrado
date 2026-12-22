const app = document.getElementById("app");

let currentUser = null;
let logs = [];

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function navigate(path) {
  location.hash = path;
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  let data = {};

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  return {
    status: response.status,
    data
  };
}

function showLoading() {
  app.innerHTML = `
    <section class="page">
      <div class="card">
        <p>Carregando...</p>
      </div>
    </section>
  `;
}

function homeScreen() {
  return `
    <section class="page">
      <div class="card">
        <span class="eyebrow">Laboratório de segurança</span>
        <h1>Portal de demonstração</h1>
        <p>Escolha qual versão deseja testar.</p>

        <button class="full" id="startVulnerable">
          Iniciar demonstração vulnerável
        </button>

        <button class="secondary full" id="startCorrected">
          Iniciar demonstração corrigida
        </button>
      </div>
    </section>
  `;
}

function loginScreen(mode) {
  const corrected = mode === "corrigido";

  return `
    <section class="page">
      <div class="card">
        <span class="eyebrow">
          ${corrected ? "Versão protegida" : "Versão vulnerável"}
        </span>

        <h1>Bem-vinda ao Portal</h1>
        <p>Digite o e-mail e a senha da usuária que deseja testar.</p>

        <form id="loginForm">
          <label for="emailInput">E-mail</label>
          <input id="emailInput" type="email"
            placeholder="Digite o e-mail" required>

          <label for="passwordInput">Senha</label>
          <input id="passwordInput" type="password"
            placeholder="Digite sua senha" required>

          <button class="full" type="submit">
            Entrar na minha conta
          </button>
        </form>

        <p style="font-size:12px">
          Contas fictícias para teste:<br>
          Maria: maria@gmail.com <br>
          Ana: ana@gmail.com 
        </p>

        <button class="secondary full" id="backHome">
          Voltar ao início
        </button>

        <p id="loginError" role="alert"></p>
      </div>
    </section>
  `;
}

function profileRows(person) {
  const fields = [
    ["Nome", person.name],
    ["CPF fictício", person.cpf],
    ["Nascimento", person.birth],
    ["E-mail", person.email],
    ["Endereço fictício", person.address]
  ];

  return fields.map(([label, value]) => `
    <div class="data-row">
      <small>${label}</small>
      <strong>${escapeHTML(value)}</strong>
    </div>
  `).join("");
}

function profileScreen(mode, user) {
  const otherId = user.id === 1 ? 2 : 1;
  const otherName = user.id === 1 ? "Ana Souza" : "Maria Oliveira";

  return `
    <section class="page">
      <div class="card wide">
        <span class="eyebrow">Área do cliente</span>

        <div class="profile-header">
          <div class="avatar">${escapeHTML(user.name.charAt(0))}</div>
          <div>
            <h2>Olá, ${escapeHTML(user.name)}!</h2>
            <p>Sua conta está conectada • ID ${user.id}</p>
          </div>
        </div>

        <h3>Meu perfil</h3>
        ${profileRows(user)}

        <div class="notice ${mode === "corrigido" ? "success" : "warning"}">
          ${
            mode === "corrigido"
              ? "Sistema com verificação de autorização no servidor."
              : "Sistema vulnerável: demonstração de falha de autorização."
          }
        </div>

        <h3>Consultar outro perfil</h3>

        <p>
          Você está conectada como ${escapeHTML(user.name)},
          ID ${user.id}. O próximo teste solicitará o perfil
          de ${otherName}, ID ${otherId}.
        </p>

        <button class="full" id="accessOther">
          Acessar perfil ID ${otherId}
        </button>

        <button class="secondary full" id="backendButton">
          Ver registros técnicos
        </button>

        <button class="secondary full" id="logoutButton">
          Sair da conta
        </button>
      </div>
    </section>
  `;
}

function otherProfileScreen(requester, target) {
  return `
    <section class="page">
      <div class="card wide">
        <span class="eyebrow">Área do cliente</span>

        <div class="profile-header">
          <div class="avatar">${escapeHTML(target.name.charAt(0))}</div>
          <div>
            <h2>Perfil de ${escapeHTML(target.name)}</h2>
            <p>Identificador do perfil: ID ${target.id}</p>
          </div>
        </div>

        ${profileRows(target)}

        <div class="notice warning">
          <strong>Falha de segurança demonstrada!</strong>
          <p>
            ${escapeHTML(requester.name)}, autenticada com ID
            ${requester.id}, conseguiu visualizar os dados de
            ${escapeHTML(target.name)}, ID ${target.id},
            sem autorização.
          </p>
        </div>

        <button class="full" id="backToProfile">
          Voltar ao meu perfil
        </button>

        <button class="secondary full" id="backendButton">
          Ver registros técnicos
        </button>

        <button class="secondary full" id="logoutButton">
          Sair da conta
        </button>
      </div>
    </section>
  `;
}

function deniedScreen(requester, targetId, message) {
  return `
    <section class="page">
      <div class="card">
        <span class="eyebrow">Sistema protegido</span>

        <div class="status-code">403</div>
        <h1>Acesso negado</h1>

        <div class="notice error">
          <strong>Forbidden — Você não tem permissão.</strong>

          <p>
            Usuária autenticada:
            ${escapeHTML(requester.name)}, ID ${requester.id}.
          </p>

          <p>Perfil solicitado: ID ${targetId}.</p>

          ${escapeHTML(message)}
        </div>

        <button class="full" id="backToProfile">
          Voltar ao meu perfil
        </button>

        <button class="secondary full" id="backendButton">
          Ver registros técnicos
        </button>

        <button class="secondary full" id="logoutButton">
          Sair da conta
        </button>
      </div>
    </section>
  `;
}

function backendScreen() {
  return `
    <section class="page">
      <div class="card wide">
        <span class="eyebrow">Painel do servidor</span>
        <h1>Registros do Backend</h1>

        <p>
          Usuária conectada: ${escapeHTML(currentUser.name)}
          • ID ${currentUser.id}
        </p>

        <div class="terminal">
          ${
            logs.length
              ? logs.map(item => `<p>${escapeHTML(item)}</p>`).join("")
              : "<p>Aguardando requisições...</p>"
          }
        </div>

        <button class="secondary full" id="backToProfile">
          Voltar ao meu perfil
        </button>

        <button class="secondary full" id="logoutButton">
          Sair da conta
        </button>
      </div>
    </section>
  `;
}

function bindCommonEvents(mode) {
  const backToProfile = document.getElementById("backToProfile");

  if (backToProfile) {
    backToProfile.addEventListener("click", () => {
      navigate(`/${mode}/perfil`);
    });
  }

  const backendButton = document.getElementById("backendButton");

  if (backendButton) {
    backendButton.addEventListener("click", () => {
      navigate(`/${mode}/backend`);
    });
  }

  const logoutButton = document.getElementById("logoutButton");

  if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
      await api("/api/logout", { method: "POST" });
      currentUser = null;
      navigate("/inicio");
    });
  }
}

function bindHomeEvents() {
  document.getElementById("startVulnerable")
    ?.addEventListener("click", () => {
      navigate("/vulneravel/login");
    });

  document.getElementById("startCorrected")
    ?.addEventListener("click", () => {
      navigate("/corrigido/login");
    });
}

function bindLoginEvents(mode) {
  document.getElementById("backHome")
    ?.addEventListener("click", () => navigate("/inicio"));

  document.getElementById("loginForm")
    ?.addEventListener("submit", async event => {
      event.preventDefault();

      const email = document.getElementById("emailInput").value;
      const password = document.getElementById("passwordInput").value;
      const errorElement = document.getElementById("loginError");

      const result = await api("/api/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });

      if (result.status !== 200) {
        errorElement.textContent = result.data.error || "Falha no login.";
        return;
      }

      currentUser = result.data.user;
      navigate(`/${mode}/perfil`);
    });
}

function bindProfileEvents(mode) {
  document.getElementById("accessOther")
    ?.addEventListener("click", () => {
      const targetId = currentUser.id === 1 ? 2 : 1;

      // A tela de destino fará a requisição HTTP ao servidor.
      navigate(`/${mode}/usuario/${targetId}`);
    });
}

async function loadBackendLogs() {
  const result = await api("/api/logs");

  if (result.status === 200) {
    logs = result.data.logs || [];
  }
}

async function render() {
  const route = location.hash.replace(/^#/, "") || "/inicio";
  const parts = route.split("/").filter(Boolean);

  if (parts[0] === "inicio") {
    currentUser = null;
    app.innerHTML = homeScreen();
    bindHomeEvents();
    return;
  }

  const mode = parts[0];
  const page = parts[1];
  const targetId = Number(parts[2]);

  if (!["vulneravel", "corrigido"].includes(mode)) {
    navigate("/inicio");
    return;
  }

  if (page === "login") {
    app.innerHTML = loginScreen(mode);
    bindLoginEvents(mode);
    return;
  }

  showLoading();

  const me = await api("/api/me");

  if (me.status !== 200) {
    currentUser = null;
    navigate(`/${mode}/login`);
    return;
  }

  currentUser = me.data;

  if (page === "perfil") {
    const result = await api(
      `/api/${mode}/usuarios/${currentUser.id}`
    );

    if (result.status !== 200) {
      app.innerHTML = deniedScreen(
        currentUser,
        currentUser.id,
        result.data.error || "Não foi possível carregar o perfil."
      );
      bindCommonEvents(mode);
      return;
    }

    app.innerHTML = profileScreen(mode, result.data);
    bindProfileEvents(mode);
    bindCommonEvents(mode);
    return;
  }

  if (page === "usuario" && Number.isInteger(targetId) && targetId > 0) {
    const result = await api(
      `/api/${mode}/usuarios/${targetId}`
    );

    if (result.status === 403) {
      app.innerHTML = deniedScreen(
        currentUser,
        targetId,
        result.data.error
      );
      bindCommonEvents(mode);
      return;
    }

    if (result.status === 200) {
      app.innerHTML = otherProfileScreen(
        currentUser,
        result.data
      );
      bindCommonEvents(mode);
      return;
    }

    app.innerHTML = deniedScreen(
      currentUser,
      targetId,
      result.data.error || "Não foi possível localizar o perfil."
    );
    bindCommonEvents(mode);
    return;
  }

  if (page === "backend") {
    await loadBackendLogs();
    app.innerHTML = backendScreen();
    bindCommonEvents(mode);
    return;
  }

  navigate(`/${mode}/perfil`);
}

window.addEventListener("hashchange", render);
render();

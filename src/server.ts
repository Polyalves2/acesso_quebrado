import express, { Request, Response, NextFunction } from "express";
import session from "express-session";
import path from "path";

const app = express();
const PORT = 3000;

// ==========================================
// DADOS FICTÍCIOS
// Permanecem no servidor, não no navegador.
// ==========================================

type User = {
  id: number;
  name: string;
  cpf: string;
  birth: string;
  email: string;
  address: string;
  password: string;
};

const people: Record<number, User> = {
  1: {
    id: 1,
    name: "Maria Oliveira",
    cpf: "123.924.562-01",
    birth: "12/04/1995",
    email: "maria@gmail.com",
    address: "Rua das Acácias, 100 ",
    password: "Maria123!"
  },
  2: {
    id: 2,
    name: "Ana Souza",
    cpf: "123.526.356-02",
    birth: "23/09/1992",
    email: "ana@gmail.com",
    address: "Rua das Palmeiras, 250",
    password: "Ana123!"
  }
};

// ==========================================
// REGISTROS DO SERVIDOR
// ==========================================

const logs: string[] = [];

function addLog(message: string) {
  const entry = `${new Date().toLocaleString("pt-BR")} — ${message}`;
  logs.unshift(entry);

  if (logs.length > 100) {
    logs.pop();
  }

  console.log(entry);
}

// ==========================================
// CONFIGURAÇÕES
// ==========================================

app.use(express.json());

app.use(
  session({
    name: "portal.sid",
    secret: "troque-esta-chave-por-uma-chave-aleatoria",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "strict",
      secure: false,
      maxAge: 30 * 60 * 1000
    }
  })
);

app.use(express.static(path.join(__dirname, "public")));

// ==========================================
// IDENTIDADE DA SESSÃO
// ==========================================

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.session.userId || !people[req.session.userId]) {
    return res.status(401).json({
      error: "Não autenticada. Faça login."
    });
  }

  next();
}

// ==========================================
// LOGIN REAL NO SERVIDOR
// ==========================================

app.post("/api/login", (req: Request, res: Response) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  const user = Object.values(people).find(
    person => person.email === email
  );

  if (!user || user.password !== password) {
    addLog(`401 Unauthorized — Tentativa de login recusada para ${email}.`);

    return res.status(401).json({
      error: "E-mail ou senha incorretos."
    });
  }

  req.session.userId = user.id;

  addLog(`Login realizado: ${user.name}, ID ${user.id}.`);

  return res.json({
    message: "Login realizado com sucesso.",
    user: {
      id: user.id,
      name: user.name,
      email: user.email
    }
  });
});

// ==========================================
// CONSULTAR USUÁRIA AUTENTICADA
// ==========================================

app.get("/api/me", requireAuth, (req: Request, res: Response) => {
  const user = people[req.session.userId!];

  return res.json({
    id: user.id,
    name: user.name,
    email: user.email
  });
});

// ==========================================
// FUNÇÃO PARA RETIRAR A SENHA DOS DADOS
// ==========================================

function publicUser(user: User) {
  const { password, ...safeData } = user;
  return safeData;
}

// ==========================================
// BACKEND VULNERÁVEL
// Erro proposital: não verifica se a
// usuária pode acessar o perfil solicitado.
// ==========================================

app.get(
  "/api/vulneravel/usuarios/:id",
  requireAuth,
  (req: Request, res: Response) => {
    const requestedId = Number(req.params.id);
    const authenticatedUser = people[req.session.userId!];
    const requestedUser = people[requestedId];

    addLog(
      `GET /api/vulneravel/usuarios/${requestedId} — ` +
      `${authenticatedUser.name}, ID ${authenticatedUser.id}.`
    );

    if (!requestedUser) {
      return res.status(404).json({
        error: "Usuária não encontrada."
      });
    }

    // FALHA PROPOSITAL:
    // O servidor não verifica a autorização.

    addLog(
      `200 OK — Falha demonstrada: dados de ${requestedUser.name} entregues sem verificar autorização.`
    );

    return res.status(200).json(publicUser(requestedUser));
  }
);

// ==========================================
// BACKEND CORRIGIDO
// Verifica a autorização ANTES de entregar
// qualquer dado do perfil solicitado.
// ==========================================

app.get(
  "/api/corrigido/usuarios/:id",
  requireAuth,
  (req: Request, res: Response) => {
    const requestedId = Number(req.params.id);
    const authenticatedUser = people[req.session.userId!];
    const requestedUser = people[requestedId];

    addLog(
      `GET /api/corrigido/usuarios/${requestedId} — ` +
      `${authenticatedUser.name}, ID ${authenticatedUser.id}.`
    );

    if (!requestedUser) {
      return res.status(404).json({
        error: "Usuária não encontrada."
      });
    }

    // VERIFICAÇÃO DE AUTORIZAÇÃO NO SERVIDOR

    if (authenticatedUser.id !== requestedUser.id) {
      addLog(
        `403 Forbidden — ${authenticatedUser.name} tentou acessar o perfil de ${requestedUser.name}.`
      );

      return res.status(403).json({
        error: "Acesso negado. Você não tem permissão para acessar este perfil."
      });
    }

    addLog(
      `200 OK — Acesso autorizado ao perfil de ${requestedUser.name}.`
    );

    return res.status(200).json(publicUser(requestedUser));
  }
);

// ==========================================
// CONSULTAR REGISTROS DO SERVIDOR
// ==========================================

app.get("/api/logs", requireAuth, (req: Request, res: Response) => {
  return res.json({ logs });
});

// ==========================================
// LOGOUT
// ==========================================

app.post("/api/logout", requireAuth, (req: Request, res: Response) => {
  const user = people[req.session.userId!];

  req.session.destroy(error => {
    if (error) {
      return res.status(500).json({
        error: "Não foi possível encerrar a sessão."
      });
    }

    addLog(`Sessão encerrada: ${user.name}.`);

    res.clearCookie("portal.sid");

    return res.json({
      message: "Sessão encerrada."
    });
  });
});

// ==========================================
// INICIALIZAÇÃO DO SERVIDOR
// ==========================================

app.listen(PORT, () => {
  console.log("----------------------------------");
  console.log("PORTAL DE CLIENTES");
  console.log(`Servidor: http://localhost:${PORT}`);
  console.log("----------------------------------");
  console.log("Usuárias de demonstração:");
  console.log("Maria: maria@gmail.com / Maria123!");
  console.log("Ana: ana@gmail.com / Ana123!");
});

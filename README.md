
# Portal de Clientes — Broken Access Control

## 1. Sobre o projeto

Este projeto foi desenvolvido para demonstrar uma vulnerabilidade de segurança classificada como Broken Access Control (Controle de Acesso Quebrado).

A vulnerabilidade ocorre porque o backend autentica a usuária, mas não verifica se ela possui autorização para acessar o perfil solicitado. Essa falha caracteriza Broken Access Control, especificamente um caso de IDOR (Insecure Direct Object Reference).

A aplicação apresenta dois cenários:

- **Backend vulnerável**: permite consultar o perfil de outra usuária sem verificar a autorização.
- **Backend corrigido**: implementa uma verificação de autorização no servidor antes de disponibilizar os dados.

O objetivo é demonstrar a diferença entre autenticação e autorização e compreender a importância da validação de permissões no backend.

**Autenticação**: verifica quem é a pessoa usuária. Exemplo: confirmar e-mail e senha.

**Autorização**: verifica o que essa pessoa tem permissão para acessar ou fazer.

## 2. Tecnologias utilizadas

- Node.js
- TypeScript
- Express
- Express Session
- HTML, CSS e JavaScript (interface, utilizados no projeto)

## 3. Requisitos

Antes de executar o projeto, instale:

- Node.js (versão LTS recomendada)
- npm (instalado junto com o Node.js)
- Git (para clonar o repositório)

## 4. Como baixar o projeto

Clone o repositório:

```bash
git clone https://github.com/Polyalves2/acesso_quebrado.git
```

Entre na pasta:

```bash
cd acesso_quebrado
```

## 5. Instalação

Instale as dependências:

```bash
npm install
```
## 6. Executando o projeto

Para iniciar o servidor em modo de desenvolvimento, execute:

```bash
npm run dev
```

A aplicação estará disponível em:

```text
http://localhost:3000
```

## 7. Usuárias fictícias para demonstração

| Usuária | E-mail | Senha |
|---|---|---|
| Maria Oliveira | [maria@gmail.com](mailto:maria@gmail.com) | Maria123! |
| Ana Souza | [ana@gmail.com](mailto:ana@gmail.com) | Ana123! |

As credenciais são exclusivamente fictícias e destinadas ao ambiente do sistema.

## 8. Demonstração da vulnerabilidade

### Cenário 1 — Backend vulnerável

Endpoint:

```http
GET /api/vulneravel/usuarios/2
```

Maria está autenticada, mas consegue consultar o perfil de Ana porque o backend não verifica se ela possui autorização para acessar o recurso solicitado.

Resultado esperado:

```http
200 OK
```

### Cenário 2 — Backend corrigido

Endpoint:

```http
GET /api/corrigido/usuarios/2
```

O backend compara o identificador da usuária autenticada com o identificador do perfil solicitado.

Como a usuária não possui autorização para acessar o perfil da outra usuária, o servidor bloqueia a requisição.

Resultado esperado:

```http
403 Forbidden
```

## 9. Testes

Para testar, faça login como Maria e mantenha a sessão autenticada.

Depois, envie as requisições:

**Rota vulnerável:**

```bash
curl -i -b cookies.txt http://localhost:3000/api/vulneravel/usuarios/2
```

**Rota corrigida:**

```bash
curl -i -b cookies.txt http://localhost:3000/api/corrigido/usuarios/2
```

Para obter o arquivo de sessão, primeiro faça login e salve o cookie:

```bash
curl -i -c cookies.txt -H "Content-Type: application/json" -d "{\"email\":\"maria@gmail.com\",\"password\":\"Maria123!\"}" http://localhost:3000/api/login
```

## 10. Conclusão

O laboratório demonstra que autenticar uma usuária não significa conceder acesso irrestrito aos recursos da aplicação.

A ausência de verificações de autorização pode permitir acesso indevido a informações de outros usuários.

A implementação de controles de autorização no backend é essencial para proteger os recursos e os dados da aplicação.

## 11. Aviso de segurança

Projeto desenvolvido exclusivamente para a disciplina de segurança, em ambiente local e com dados fictícios.

Não utilizar a implementação vulnerável em ambientes de produção.

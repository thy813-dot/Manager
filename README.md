# Engenharia Clínica

Plataforma para centralizar a gestão de equipamentos médico-hospitalares em hospitais e clínicas. O nome do produto será definido depois.

## MVP disponível

- Autenticação com perfis de administrador e técnico
- Inventário de equipamentos com busca, filtros e paginação
- Manutenções preventivas e corretivas com agendamento, execução, histórico e custos
- Ordens de serviço com prioridade, andamento e encerramento
- Inspeções técnicas com checklist e não conformidades
- Administração de usuários
- Layout responsivo para computador e celular

Dashboards, QR Code, calibrações, estoque, documentos, fornecedores, contratos, relatórios e inteligência artificial ficam para etapas posteriores.

## Stack

- Frontend: React, Vite e TypeScript
- Backend: FastAPI, SQLAlchemy e PostgreSQL
- Banco local alternativo: SQLite
- Container local: Docker Compose somente para PostgreSQL

## Preview integrado

O FastAPI serve a API e o frontend compilado na mesma URL local.

```bash
cd frontend
npm ci
npm run build
cd ../backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Abra o **[preview integrado](http://127.0.0.1:8000)**. A API fica em `/api` e a documentação em `/docs`. Os modos separados abaixo continuam disponíveis para desenvolvimento.

## Executar o backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

A API fica disponível na **[API local](http://localhost:8000)** e a documentação interativa na **[documentação local](http://localhost:8000/docs)**.

## Executar o frontend

```bash
cd frontend
npm install
npm run dev
```

O frontend de desenvolvimento fica disponível no **[frontend local](http://localhost:5173)**.

## Usar PostgreSQL

Crie um arquivo de ambiente e defina uma senha forte para o PostgreSQL:

```bash
cp .env.example .env
# Edite .env e preencha POSTGRES_PASSWORD com uma senha aleatória forte.
docker compose up -d postgres
```

O PostgreSQL será publicado somente em `127.0.0.1:5432`. Configure o backend antes de iniciar a API:

```bash
cd backend
source .venv/bin/activate
read -rsp "Senha do PostgreSQL: " POSTGRES_PASSWORD; echo
export POSTGRES_PASSWORD
export DATABASE_URL="postgresql+psycopg://postgres:${POSTGRES_PASSWORD}@localhost:5432/clinical_engineering"
export JWT_SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')"
export COOKIE_SECURE="false"
python -m app.migrate
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Use `COOKIE_SECURE=true` quando a aplicação estiver acessível por HTTPS. O comando `app.migrate` é explícito e não executa DDL automaticamente em bancos que não usam SQLite.

Sem `DATABASE_URL`, a API usa SQLite local e cria as tabelas automaticamente. Defina `JWT_SECRET_KEY` com uma chave aleatória longa para manter as sessões após reiniciar a API.

## Primeiro acesso

1. Inicie o backend e o frontend.
2. Execute o bootstrap por CLI:

   ```bash
   cd backend
   .venv/bin/python -m app.bootstrap
   ```

3. Informe nome, e-mail e uma senha forte quando solicitado. O comando cria somente o primeiro administrador e recusará nova configuração.
4. Abra o **[login do preview integrado](http://127.0.0.1:8000/login)**. Não existe registro público de usuários.
5. Depois do primeiro acesso, administradores poderão criar outros usuários na tela **Usuários**.

## Segurança

- Senhas são armazenadas com Argon2 e exigem pelo menos 12 caracteres, com letras e números.
- O bootstrap inicial é exclusivo por CLI, com lock transacional no SQLite e lock advisório no PostgreSQL.
- Tokens JWT usam HS256 com emissor, audiência, ID do usuário, `jti` e validade de 60 minutos.
- Logout e troca de senha revogam tokens anteriores de forma persistente na tabela `revoked_tokens`.
- O frontend usa cookie `httpOnly` com `SameSite=Strict`; `Secure` é ativado por padrão fora do SQLite e deve ser mantido em HTTPS. Clientes de API ainda podem usar Bearer.
- Login e troca de senha possuem rate limiting persistido na tabela `rate_limit_buckets`, compartilhado entre processos.
- Listagens possuem paginação padrão de 100 registros e máximo de 200 por requisição.
- CORS não aceita curingas. As respostas da API e do frontend incluem CSP, HSTS, `no-store` e demais cabeçalhos de segurança.
- Erros de validação removem valores de entrada e contexto sensível das respostas.
- A troca de senha está disponível na tela **Minha senha**.

## Validações

```bash
cd backend
.venv/bin/pytest -q
.venv/bin/ruff check app tests
.venv/bin/pip-audit -r requirements.txt
.venv/bin/bandit -r app -q

cd ../frontend
npm run typecheck
npm run build
npm audit --audit-level=high
```

## Estrutura

```text
backend/app        API, frontend estático, modelos, esquemas, autenticação e rotas
backend/tests      Testes de API, segurança, paginação e entrega do frontend
docker-compose.yml PostgreSQL local
```

## Etapas seguintes

- Dashboards e indicadores
- Identificação por QR Code
- Calibrações e testes elétricos
- Estoque de peças e componentes
- Manuais, laudos e certificados
- Fornecedores, garantias e contratos
- Relatórios de custos, disponibilidade e desempenho
- Inteligência artificial para análise de falhas e consulta de documentos

# Engenharia Clínica

Plataforma para centralizar a gestão de equipamentos médico-hospitalares em hospitais e clínicas. O nome do produto será definido depois.

## MVP disponível

- Autenticação com perfis de administrador e técnico
- Inventário de equipamentos com busca e filtros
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
- Container local: Docker Compose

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
uvicorn app.main:app --reload --port 8000
```

A API ficará disponível em `http://localhost:8000` e a documentação interativa em `http://localhost:8000/docs`.

## Executar o frontend

```bash
cd frontend
npm install
npm run dev
```

O frontend ficará disponível em `http://localhost:5173`.

## Usar PostgreSQL

```bash
cp .env.example .env
docker compose up -d postgres
```

O PostgreSQL será publicado somente em `127.0.0.1:5432`. Configure o backend antes de iniciar a API:

```bash
export DATABASE_URL="postgresql+psycopg://postgres:postgres@localhost:5432/clinical_engineering"
export JWT_SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')"
```

Sem `DATABASE_URL`, a API usa SQLite local. Nesse modo, uma chave JWT temporária é gerada quando `JWT_SECRET_KEY` não é informada; defina a variável para manter as sessões após reiniciar a API.

## Primeiro acesso

1. Inicie o backend e o frontend.
2. Abra o [preview integrado](http://127.0.0.1:8000/register) ou, no modo separado, o [frontend de desenvolvimento](http://localhost:5173/register).
3. Crie o primeiro usuário, que terá perfil de administrador.
4. Depois do primeiro acesso, administradores poderão criar outros usuários na tela **Usuários**.

## Segurança

- Senhas são armazenadas com Argon2 e exigem pelo menos 12 caracteres, com letras e números.
- Tokens JWT usam HS256 com emissor, audiência, ID do usuário e validade de 60 minutos. Ao trocar a senha, os tokens anteriores são revogados.
- Login, cadastro e troca de senha possuem rate limiting em memória. Em produção com múltiplos workers, utilize um store compartilhado, como Redis.
- CORS é restritivo e as respostas da API incluem headers de segurança, CSP e `Cache-Control: no-store`.
- O token é mantido em `sessionStorage` e removido do `localStorage` para reduzir sua persistência.
- A troca de senha está disponível na tela **Minha senha**.

## Validações

```bash
cd backend
.venv/bin/pytest -q
.venv/bin/ruff check app tests

cd ../frontend
npm run typecheck
npm run build
npm audit
```

## Estrutura

```text
backend/app        API, models, schemas, autenticação e rotas
backend/tests      Testes de API
frontend/src       Interface React, páginas, componentes e estilos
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

# Engenharia Clínica

Plataforma para centralizar a gestão de equipamentos médico-hospitalares em hospitais e clínicas. O nome do produto será definido depois.

## MVP

- Inventário de equipamentos
- Manutenções preventivas e corretivas
- Ordens de serviço
- Inspeções técnicas e não conformidades
- Autenticação e controle de acesso

Dashboards, inteligência artificial, estoque, documentos, fornecedores e calibrações ficam para etapas posteriores.

## Stack

- Frontend: React, Vite e TypeScript
- Backend: FastAPI e SQLAlchemy
- Banco de dados: PostgreSQL
- Desenvolvimento local: SQLite quando nenhuma URL de banco for informada
- Container local: Docker Compose

## Executar a base

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

A API ficará disponível em `http://localhost:8000` e a documentação interativa em `http://localhost:8000/docs`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

O frontend ficará disponível em `http://localhost:5173`.

### PostgreSQL

```bash
cp .env.example .env
docker compose up -d postgres
```

Para usar o PostgreSQL no backend, exporte a variável antes de iniciar a API:

```bash
export DATABASE_URL="postgresql+psycopg://postgres:postgres@localhost:5432/clinical_engineering"
```

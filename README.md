# Sender

Chat e chamadas em tempo real — inspirado no Discord + Google Meet.

## Stack

| Camada   | Tecnologia                                                |
| -------- | --------------------------------------------------------- |
| Frontend | Next.js 14, React 18, TypeScript, TailwindCSS, shadcn/ui  |
| Backend  | NestJS 10, Node.js 22, TypeScript 5.7                     |
| Banco    | PostgreSQL 16 + Drizzle ORM 0.36                          |
| Realtime | Socket.IO 4.8 (chat) + LiveKit SFU (voz/vídeo via WebRTC) |
| Infra    | Docker + Docker Compose                                   |

## Estrutura

```
sender/
├── backend/          ← NestJS API (deploy: VPS)
├── frontend/         ← Next.js App (deploy: Vercel) — usa shadcn/ui
├── livekit/          ← Configs LiveKit SFU
├── docker-compose.yml        ← Dev local completo
└── docker-compose.prod.yml   ← Só backend + infra (VPS)
```

## Rodando localmente

```bash
# 1. Copie os arquivos de ambiente
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. Suba tudo com Docker
docker compose up --build

# Acesse:
# Frontend → http://localhost:3000
# Backend  → http://localhost:3001/api
# LiveKit  → ws://localhost:7880
```

### Rodando sem Docker (desenvolvimento local)

```bash
# Backend
cd backend
npm install
npm run start:dev

# Frontend (outra aba)
cd frontend
npm install
npm run dev
```

## Deploy

### Backend (VPS Saturnia Hub)

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### Frontend (Vercel)

```bash
cd frontend
vercel deploy
# Configure as env vars apontando para sua VPS
```

## Variáveis de ambiente

### Backend `.env`

```
DATABASE_URL=postgresql://sender:senha@postgres:5432/sender_db
JWT_SECRET=troque_em_producao
JWT_REFRESH_SECRET=troque_em_producao_2
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
LIVEKIT_API_KEY=devkey
LIVEKIT_API_SECRET=devsecret
LIVEKIT_URL=ws://livekit:7880
PORT=3001
CORS_ORIGINS=http://localhost:3000,https://seu-app.vercel.app
```

### Frontend `.env`

```
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001
NEXT_PUBLIC_LIVEKIT_URL=ws://localhost:7880
```

## Makefile (usar sem Node instalado)

Se você não tem Node instalado localmente, os Makefiles fornecem atalhos que usam Docker/Docker Compose.

No root do repositório:

```bash
# Subir todo o ambiente (backend, frontend, postgres, livekit)
make up

# Parar tudo
make down

# Rodar apenas o backend ou frontend via docker-compose
make backend
make frontend

# Ver logs
make logs

# Rodar migrations (usa container backend)
make migrate

# Abrir um shell psql no container postgres
make db-shell
```

Dentro de `backend/` e `frontend/` há Makefiles com alvos para build/run/exec/logs:

```bash
cd backend && make build
cd backend && make run
cd frontend && make build
cd frontend && make run
```

Esses targets constroem e executam as imagens em contêineres, portanto não exigem Node.js/PM instalados na máquina host.

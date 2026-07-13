# FocusTrack

Sistema de monitoramento de foco e postura para estudantes, integrando hardware IoT com uma aplicação web em tempo real.

## Como funciona

Um dispositivo ESP32 com sensores de postura (MPU6050) e batimento cardíaco (MAX30102) monitora o aluno durante sessões de estudo. Quando uma distração é detectada (postura curvada ou BPM baixo por mais de 3 segundos), o hardware envia um alerta via MQTT. O backend recebe esse alerta, salva o evento e notifica o frontend em tempo real via WebSocket.

```
[ESP32 + Sensores] --MQTT--> [Backend Node.js] --WebSocket--> [Frontend React]
                                    |                  |
                               [PostgreSQL]        [MongoDB]
                             (sessões/matérias)   (eventos de distração)
```

## Estrutura do Repositório

```
FocusTrack/
├── FocusTrack-backend/     # API REST + MQTT + WebSocket (Node.js)
│   └── firmware.cpp        # Código do ESP32 (Arduino/C++)
└── focustrack-react/       # Interface web (React + Vite)
```

## Tecnologias

**Backend:** Node.js, Express, Prisma (PostgreSQL), Mongoose (MongoDB), MQTT, Socket.IO

**Frontend:** React 19, Vite, React Router, Chart.js, Recharts, Socket.IO Client

**Hardware:** ESP32, MPU6050 (giroscópio/acelerômetro), MAX30102 (batimento cardíaco)

**Broker MQTT:** HiveMQ (público)

## Pré-requisitos

- Node.js 18+
- PostgreSQL
- MongoDB (Atlas ou local)
- Arduino IDE com as bibliotecas: `Adafruit MPU6050`, `MAX3010x`, `PubSubClient`

## Configuração e Execução

### Backend

```bash
cd FocusTrack-backend
npm install
```

Crie o arquivo `.env` com base no `.env.example`:

```env
DATABASE_URL="postgresql://<usuario>:<senha>@<host>:<porta>/<banco>"
MONGO_URI="mongodb+srv://<usuario>:<senha>@<cluster>.mongodb.net/"
```

```bash
npx prisma migrate dev
node server.js
```

O servidor sobe em `http://localhost:3000`.

### Frontend

```bash
cd focustrack-react
npm install
npm run dev
```

A interface sobe em `http://localhost:5173`.

### Firmware (ESP32)

Abra `FocusTrack-backend/firmware.cpp` na Arduino IDE, preencha as credenciais de Wi-Fi e faça o upload para o ESP32:

```cpp
const char* ssid = "SEU_WIFI";
const char* password = "SUA_SENHA";
```

## Funcionalidades

- Cadastro de matérias com cor personalizada
- Início/fim de sessões de estudo vinculadas a uma matéria
- Detecção de distração por postura e batimento cardíaco
- Alerta em tempo real no frontend via WebSocket
- Dashboard com histórico de sessões e eventos de distração

## Banco de Dados

- **PostgreSQL (via Prisma):** usuários, matérias e sessões de estudo
- **MongoDB:** eventos de distração com detalhes dos sensores (tipo de gatilho, leitura dos sensores, timestamp)

# TEEO Core & Telemetry Gateway

Sistema de monitoramento, armazenamento e predição de telemetria para turbinas eólicas, composto por serviços de ingestão de dados, persistência relacional, processamento preditivo baseado em IA e visualização em tempo real.

---

## Visão Geral

O ecossistema TEEO foi projetado para receber dados operacionais de turbinas eólicas, armazená-los em um banco PostgreSQL, gerar previsões de potência utilizando modelos SARIMAX e disponibilizar informações em tempo real através de um dashboard web.

### Principais Componentes

* **IoT Simulator**: geração de dados elétricos e climáticos para testes e demonstrações.
* **FastAPI Telemetry Gateway**: API responsável pela ingestão, normalização e exposição dos dados.
* **PostgreSQL**: armazenamento centralizado dos dados históricos e predições.
* **SARIMAX Worker**: processamento assíncrono para previsão de geração energética.
* **React Dashboard**: interface de monitoramento em tempo real.

---

## Arquitetura

```text
+-----------------------------------------------------------------------+
|                         IoT Simulator Module                          |
|          High-frequency electrical and climate data generator         |
+-----------------------------------------------------------------------+
                                   |
                                   v (HTTP POST)
+-----------------------------------------------------------------------+
|                    FastAPI Telemetry Gateway Backend                  |
|                 Data normalization and API layer                      |
+-----------------------------------------------------------------------+
                                   |
                                   v (psycopg2)
+-----------------------------------------------------------------------+
|                         PostgreSQL Database                           |
|                     Centralized persistence layer                     |
+-----------------------------------------------------------------------+
              ^                                           |
              | Historical Reads                          | Live Reads
              |                                           v
+----------------------------+             +----------------------------+
|      React Dashboard       |             |      AI SARIMAX Worker     |
|    Visualization Layer     |             |   Forecasting Engine       |
+----------------------------+             +----------------------------+
```

---

## Fluxo de Dados

1. O simulador envia dados via HTTP para o Gateway.
2. O Gateway valida e normaliza os dados recebidos.
3. Os registros são persistidos no PostgreSQL.
4. O Worker SARIMAX consome dados históricos.
5. As previsões são gravadas na base de dados.
6. O Dashboard consulta os dados periodicamente para atualização da interface.

---

# Banco de Dados

## Extensões Necessárias

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

---

## Tabela: `inverter_readings`

Armazena medições provenientes dos inversores.

| Campo       | Tipo        | Descrição                      |
| ----------- | ----------- | ------------------------------ |
| id          | BIGINT      | Chave primária autoincremental |
| timestamp   | TIMESTAMPTZ | Data/hora da leitura           |
| p_out       | NUMERIC     | Potência ativa (W)             |
| g_freq      | NUMERIC     | Frequência da rede             |
| e_today     | NUMERIC     | Energia acumulada diária (Wh)  |
| e_all       | NUMERIC     | Energia acumulada total        |
| topic       | VARCHAR     | Tópico MQTT de origem          |
| turbine_id  | UUID        | Identificador da turbina       |
| battery_soc | NUMERIC     | Estado de carga da bateria (%) |

---

## Tabela: `sensor_data`

Armazena informações climáticas e mecânicas.

| Campo              | Tipo        | Descrição                             |
| ------------------ | ----------- | ------------------------------------- |
| id                 | UUID        | Chave primária                        |
| timestamp          | TIMESTAMPTZ | Data/hora do registro                 |
| windspeed_ref      | NUMERIC     | Velocidade do vento (m/s)             |
| rpm                | NUMERIC     | Rotação do rotor                      |
| turbine_id         | UUID        | Identificador da turbina              |
| power_pred_sarimax | NUMERIC     | Potência prevista pelo modelo SARIMAX |

---

# API REST

Todos os endpoints utilizam o prefixo:

```text
/api/telemetry
```

Todos os timestamps trafegam em:

```text
America/Sao_Paulo (ISO 8601)
```

---

## Gerar Dados Simulados

### Endpoint

```http
POST /api/telemetry/simulator
```

### Query Parameters

| Nome    | Tipo | Padrão |
| ------- | ---- | ------ |
| records | int  | 20     |

### Exemplo

```bash
curl -X POST \
"http://localhost:8005/api/telemetry/simulator?records=30"
```

### Comportamento

* Remove registros de demonstração existentes.
* Gera nova série temporal.
* Intervalo de 10 segundos entre amostras.

---

## Histórico de Telemetria

### Endpoint

```http
GET /api/telemetry/history
```

### Exemplo de Resposta

```json
{
  "sensor_history": [
    {
      "timestamp": "2026-06-04T11:20:07-03:00",
      "command_type": "INVERTER_DATA",
      "turbine_id": "6411866a-da71-4dda-a7d9-464c89bbba8e",
      "p_out_watts": 263.2,
      "battery_soc_percent": 73.3,
      "e_today_wh": 12539.2,
      "sarimax_forecast_watts": 100.86
    }
  ]
}
```

### Compatibilidade Frontend

O endpoint executa internamente:

* `LEFT JOIN` tolerante a diferenças temporais de até 30 segundos.
* Duplicação lógica de registros por tipo:

```text
INVERTER_DATA
SENSOR_DATA
```

Esse comportamento garante compatibilidade com a estratégia de desestruturação utilizada pelo Dashboard React.

---

# Migração do Banco de Dados

Caso seja necessário adequar uma base existente ao modelo atual:

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE SEQUENCE IF NOT EXISTS inverter_readings_id_seq;

SELECT setval(
    'inverter_readings_id_seq',
    COALESCE(MAX(id), 0) + 1
)
FROM inverter_readings;

ALTER TABLE inverter_readings
ALTER COLUMN id
SET DEFAULT nextval('inverter_readings_id_seq');

ALTER SEQUENCE inverter_readings_id_seq
OWNED BY inverter_readings.id;

ALTER TABLE sensor_data
ALTER COLUMN id
SET DEFAULT uuid_generate_v4();

ALTER TABLE predictions
ALTER COLUMN id
SET DEFAULT uuid_generate_v4();

ALTER TABLE turbines
ALTER COLUMN id
SET DEFAULT uuid_generate_v4();

DROP SEQUENCE IF EXISTS sensor_data_id_seq CASCADE;
DROP SEQUENCE IF EXISTS predictions_id_seq CASCADE;
DROP SEQUENCE IF EXISTS turbines_id_seq CASCADE;
```

---

# Instalação

## Pré-requisitos

* Python 3.9+
* PostgreSQL
* Docker
* Acesso SSH à VPS

---

## Variáveis de Ambiente

Arquivo `.env`:

```env
DB_HOST=127.0.0.1
DB_NAME=teeo_db
DB_USER=postgres
DB_PASS=postgres
DB_PORT=5433
```

---

## Instalação de Dependências

```bash
pip install \
fastapi \
uvicorn \
psycopg2-binary \
python-dotenv
```

---

# Execução

## Inicializar API

```bash
uvicorn demo_api:app \
  --host 0.0.0.0 \
  --port 8005 \
  --reload
```

---

## Popular Banco com Dados Simulados

```bash
curl -X POST \
"http://localhost:8005/api/telemetry/simulator?records=30" \
-H "accept: application/json"
```

---

## Dashboard

Com a API em execução e dados disponíveis no banco:

1. Inicie a aplicação React.
2. A interface consumirá automaticamente:

```http
GET /api/telemetry/history
```

3. Os módulos de monitoramento serão atualizados via polling periódico.

---

# Tecnologias Utilizadas

## Backend

* FastAPI
* Uvicorn
* Psycopg2
* Python

## Banco de Dados

* PostgreSQL
* UUID OSSP Extension

## Frontend

* React
* TypeScript

## Inteligência Artificial

* SARIMAX
* Statsmodels

---

# Estrutura Recomendada do Projeto

```text
teeo-core/
├── backend/
│   ├── demo_api.py
│   ├── services/
│   ├── repositories/
│   └── models/
│
├── worker/
│   ├── sarimax_worker.py
│   └── forecasting/
│
├── frontend/
│   ├── src/
│   └── public/
│
├── database/
│   ├── migrations/
│   └── scripts/
│
├── docs/
│   └── architecture.md
│
├── .env
├── requirements.txt
└── README.md
```

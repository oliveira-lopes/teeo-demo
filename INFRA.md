## Especificações de Infraestrutura e Conexões Remotas

### 1. Parâmetros de Acesso à VPS
- **Endereço SSH:** ssh teeo@projetos.labnuven.cloud -p 2204
- **IP Público Dedicado (IPv4):** 31.97.151.221

### 2. Parâmetros do Banco de Dados Relacional (VPS)
- **Engine:** PostgreSQL 15-Alpine (Container: `teeo_postgres`)
- **Host Remoto:** 31.97.151.221
- **Porta:** 5432
- **Database:** teeo_db
- **User:** postgres
- **Password:** postgres

### 3. Topologia de Containers (Docker Engine VPS)
O ecossistema opera distribuído através de quatro instâncias ativas isoladas por mapeamento de portas:
- `teeo_backend` (Porta 8000 -> 8000): Motor API em FastAPI.
- `teeo_mqtt` (Portas 1883 e 9001): Broker Mosquitto para mensageria de telemetria dos sensores.
- `teeo_postgres` (Porta 5432 -> 5432): Base de dados relacional PostgreSQL.
- `teeo_frontend` (Porta 8080 -> 80): Servidor Nginx servindo a interface compilada.

### 4. Parâmetros de Mensageria (MQTT)
- **Broker Host:** projetos.labnuven.cloud (IP: 31.97.151.221)
- **Porta:** 1883
- **Tópico Padrão Escutado:** teeo/#
- **ID da Turbina de Referência:** a281896b-426a-4df0-84ea-e97c402b754d
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

# 1. Configurações do teu container Docker Local
# AJUSTE A SENHA SE DEFINIU OUTRA NO SEU DOCKER RUN / COMPOSE
DB_CONFIG = {
    "host": "localhost",
    "database": "postgres", # Usamos o banco default do container para o teste inicial
    "user": "postgres",
    "password": "postgres", # <- Ajuste aqui se a senha for diferente
    "port": 5432
}

def inicializar_banco():
    try:
        print("Tentando conectar ao PostgreSQL local (Docker)...")
        conn = psycopg2.connect(**DB_CONFIG)
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cursor = conn.cursor()
        
        # 2. Ativar extensão para manipulação nativa de UUIDs (padrão de arquitetura robusto)
        print("Ativando extensão uuid-ossp...")
        cursor.execute('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";')
        
        # 3. Criar a Tabela Unificada de Telemetria (Time-Series Linear)
        print("Criando tabela de telemetria linear: telemetria_turbina...")
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS telemetria_turbina (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                turbine_id UUID NOT NULL,
                timestamp TIMESTAMPTZ NOT NULL,
                windspeed DOUBLE PRECISION,
                rpm DOUBLE PRECISION,
                p_out INTEGER,
                battery_soc DOUBLE PRECISION,
                e_today DOUBLE PRECISION
            );
        ''')
        
        # 4. Criar a Tabela de Predições da IA
        print("Criando tabela de predições da IA: predicoes_ia...")
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS predicoes_ia (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                turbine_id UUID NOT NULL,
                timestamp_previsao TIMESTAMPTZ NOT NULL,
                timestamp_alvo TIMESTAMPTZ NOT NULL,
                geracao_prevista_kwh DOUBLE PRECISION,
                variacao_esperada_percent DOUBLE PRECISION
            );
        ''')
        
        # 5. Criar Índices Compostos de Alta Performance (Crucial para IoT)
        # O gráfico vai buscar dados ordenados por tempo decrescente filtrados por turbina
        print("⚡ Criando índices de performance temporal...")
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_telemetria_turbine_time ON telemetria_turbina(turbine_id, timestamp DESC);')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_predicoes_turbine_time ON predicoes_ia(turbine_id, timestamp_alvo DESC);')
        
        print("[SUCESSO] O banco de dados da DEMO foi estruturado sem gambiarras!")
        cursor.close()
        conn.close()
        
    except psycopg2.OperationalError as e:
        print("\n[ERRO DE CONEXÃO] Não foi possível conectar ao Postgres local.")
        print("Verifique se o usuário ou a senha estão corretos no dicionário DB_CONFIG.")
        print(f"Detalhes técnicos: {e}")
    except Exception as e:
        print(f"\n❌ Ocorreu um erro inesperado: {e}")

if __name__ == "__main__":
    inicializar_banco()
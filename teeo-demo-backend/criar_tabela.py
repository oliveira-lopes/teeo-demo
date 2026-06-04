import psycopg2

# Usando exatamente os parâmetros que descobrimos no seu arquivo anterior
DB_PARAMS = "dbname=teeo_db user=postgres password=postgres host=127.0.0.1 port=5432"

try:
    print("🔄 Conectando ao banco através do túnel...")
    connection = psycopg2.connect(DB_PARAMS)
    cursor = connection.cursor()

    # O comando SQL para criar a tabela nova
    sql = """
    DROP TABLE IF EXISTS eolic_metrics_demo;

    CREATE TABLE eolic_metrics_demo (
        id BIGSERIAL PRIMARY KEY,
        timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
        turbine_mac VARCHAR(50) NOT NULL,
        power_watts REAL,
        frequency_hz REAL,
        energy_today_wh REAL,
        energy_all_wh REAL,
        battery_level_percent REAL,
        status INT,
        wind_speed_ms REAL,
        rpm REAL,
        sarimax_forecast_watts REAL
    );

    CREATE INDEX idx_eolic_mac_time ON eolic_metrics_demo(turbine_mac, timestamp DESC);
    """

    print("🛠️ Criando a tabela eolic_metrics_demo...")
    cursor.execute(sql)
    connection.commit()
    
    print("✅ [SUCESSO] Tabela criada perfeitamente no banco de dados!")

except Exception as e:
    print(f"❌ Erro ao criar tabela: {e}")

finally:
    if 'connection' in locals():
        cursor.close()
        connection.close()


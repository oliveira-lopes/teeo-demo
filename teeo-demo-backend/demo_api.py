import os
import time
import math
import random
from datetime import datetime
import zoneinfo  # Nativo do Python 3.9+ para lidar com Timezones
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="TEEO Real Production & Demo Gateway")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_NAME = os.getenv("DB_NAME", "teeo_db")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASS = os.getenv("DB_PASS", "postgres")
DB_PORT = os.getenv("DB_PORT", "5433") # Porta do túnel SSH local
TURBINE_ID = "6411866a-da71-4dda-a7d9-464c89bbba8e"

# Define o fuso horário correto do Brasil para sincronizar com o Frontend
BR_ZONE = zoneinfo.ZoneInfo("America/Sao_Paulo")

def get_db_connection():
    try:
        return psycopg2.connect(
            host=DB_HOST, database=DB_NAME, user=DB_USER, password=DB_PASS, port=DB_PORT,
            cursor_factory=RealDictCursor
        )
    except Exception as e:
        print(f"Erro na conexão PostgreSQL: {e}")
        return None

@app.get("/api/telemetry/history")
def get_telemetry_history():
    """Consome o banco e gera o payload duplicado esperado pelo front (INVERTER_DATA e SENSOR_DATA)."""
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Database connection missing")
    try:
        with conn.cursor() as cur:
            # Query limpa trazendo os dados das tabelas oficiais casadas
            cur.execute("""
                SELECT 
                    i.timestamp,
                    i.turbine_id,
                    i.p_out as p_out_watts,
                    i.battery_soc as battery_soc_percent,
                    i.e_today as e_today_wh,
                    COALESCE(s.windspeed_ref, 0.0) as windspeed_ms,
                    COALESCE(s.rpm, 0.0) as rpm,
                    COALESCE(s.power_pred_sarimax, 0.0) as sarimax_forecast_watts
                FROM inverter_readings i
                LEFT JOIN sensor_data s ON 
                    s.turbine_id = i.turbine_id 
                    AND abs(extract(epoch from i.timestamp) - extract(epoch from s.timestamp)) < 30
                ORDER BY i.timestamp DESC
                LIMIT 40;
            """)
            rows = cur.fetchall()
            
            formatted_history = []
            
            for r in rows:
                if not r['timestamp']:
                    continue
                    
                iso_time = r['timestamp'].astimezone(BR_ZONE).isoformat()
                
                # 1. Cria o objeto elétrico que o Front espera no bloco INVERTER_DATA
                inverter_packet = {
                    "timestamp": iso_time,
                    "command_type": "INVERTER_DATA",
                    "turbine_id": r["turbine_id"],
                    "p_out_watts": r["p_out_watts"],
                    "battery_soc_percent": r["battery_soc_percent"],
                    "e_today_wh": r["e_today_wh"],
                    "sarimax_forecast_watts": r["sarimax_forecast_watts"]
                }
                
                # 2. Cria o objeto climático que o Front espera no bloco SENSOR_DATA
                sensor_packet = {
                    "timestamp": iso_time,
                    "command_type": "SENSOR_DATA",
                    "turbine_id": r["turbine_id"],
                    "windspeed_ms": r["windspeed_ms"],
                    "rpm": r["rpm"],
                    "sarimax_forecast_watts": r["sarimax_forecast_watts"]
                }
                
                # Injeta os dois no histórico (o Front vai processar ambos no mesmo timestamp)
                formatted_history.append(inverter_packet)
                formatted_history.append(sensor_packet)

            # Retorna mantendo a ordenação cronológica exigida pelo gráfico
            return {"sensor_history": list(reversed(formatted_history))}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()

@app.post("/api/telemetry/simulator")
def run_telemetry_simulator(records: int = 20):
    """Insere dados simulados nas tabelas oficiais com carimbo de hora do Brasil (GMT-3)."""
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Database unreachable")
    
    try:
        with conn.cursor() as cur:
            # Limpa dados anteriores para evitar misturar fusos horários conflitantes na DEMO
            cur.execute("TRUNCATE TABLE inverter_readings, sensor_data, predictions CASCADE;")
            
            # Base de tempo calculada a partir do momento atual do Brasil
            now_br = datetime.now(BR_ZONE)
            base_timestamp = int(now_br.timestamp()) - (records * 10)
            
            # Ajustando escalas: Se seu front espera kWh, vamos gerar números maiores de Wh para fazer sentido
            accumulated_energy = 12500.0  # 12.5 kWh iniciais
            battery_soc = 45.0  # 45% (se o front pedir de 0 a 1, mude para 0.45)
            
            for i in range(records):
                # Incrementa de 10 em 10 segundos anexando a timezone brasileira
                timestamp = datetime.fromtimestamp(base_timestamp + (i * 10), tz=BR_ZONE)
                
                # Física geradora
                wind = round(7.2 + math.sin(i * 0.2) * 2.5 + random.uniform(-0.3, 0.3), 1)
                rpm = round(wind * 140.5 + random.uniform(-10, 10), 1) if wind > 3.0 else 0.0
                power = round(max(0.0, (wind ** 3) * 1.2 + random.uniform(-20, 20)), 1) if wind > 3.5 else 0.0
                
                # Simulação incremental coerente
                battery_soc = min(100.0, round(battery_soc + (power * 0.002), 1))
                accumulated_energy += round(power * (10 / 3600), 2)
                
                # 1. Inserção Inversor
                cur.execute("""
                    INSERT INTO inverter_readings (timestamp, p_out, g_freq, e_today, e_all, topic, turbine_id, battery_soc)
                    VALUES (%s, %s, 60, %s, 150, 'dev/teeo/demo/inverter', %s, %s);
                """, (timestamp, power, accumulated_energy, TURBINE_ID, battery_soc))
                
                # 2. Inserção Sensores Climáticos
                cur.execute("""
                    INSERT INTO sensor_data (timestamp, windspeed_ref, rpm, turbine_id)
                    VALUES (%s, %s, %s, %s);
                """, (timestamp, wind, rpm, TURBINE_ID))
                
            conn.commit()
            return {"status": "success", "inserted_records": records, "timezone": "America/Sao_Paulo"}
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()
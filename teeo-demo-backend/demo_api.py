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
DB_PORT = os.getenv("DB_PORT", "5433") # Porta correta do Docker / Túnel SSH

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

# CORREÇÃO: Removemos o bloco fixo DB_CONFIG antigo que quebrava a rota na porta 5432

@app.get("/api/turbines")
def get_all_turbines():
    # CORREÇÃO: Agora usa a função global get_db_connection() na porta 5433!
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Database connection missing")
    try:
        with conn.cursor() as cursor:
            cursor.execute("SELECT id, mac_address, name FROM turbines;")
            rows = cursor.fetchall()
            
            turbines_list = []
            for row in rows:
                # Como usamos RealDictCursor, acessamos por chave/string em vez de índice numérico
                id_uuid = str(row["id"])
                mac_val = row["mac_address"]
                name_val = row["name"] if row["name"] else f"Turbina - {mac_val}"
                
                turbines_list.append({
                    "id": id_uuid,
                    "mac": mac_val,
                    "name": name_val
                })
                
            return turbines_list
    except Exception as e:
        print(f"Erro ao buscar turbinas na API: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()

@app.get("/api/telemetry/history")
def get_telemetry_history(mac: str = None): # CORREÇÃO: Parâmetro dinâmico vindo do Front-end
    """Consome o banco filtrando pelo MAC escolhido e gera o payload esperado pelo front."""
    if not mac:
        raise HTTPException(status_code=400, detail="O parâmetro 'mac' é obrigatório")

    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Database connection missing")
    try:
        with conn.cursor() as cur:
            # CORREÇÃO: Adicionado o JOIN com a tabela 'turbines' para buscar apenas os dados
            # do mac_address selecionado no Dropdown da tela!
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
                INNER JOIN turbines t ON t.id = i.turbine_id
                LEFT JOIN sensor_data s ON 
                    s.turbine_id = i.turbine_id 
                    AND abs(extract(epoch from i.timestamp) - extract(epoch from s.timestamp)) < 30
                WHERE t.mac_address = %s
                ORDER BY i.timestamp DESC
                LIMIT 40;
            """, (mac,))
            rows = cur.fetchall()
            
            formatted_history = []
            
            for r in rows:
                if not r['timestamp']:
                    continue
                    
                iso_time = r['timestamp'].astimezone(BR_ZONE).isoformat()
                
                # 1. Bloco INVERTER_DATA
                inverter_packet = {
                    "timestamp": iso_time,
                    "command_type": "INVERTER_DATA",
                    "turbine_id": str(r["turbine_id"]),
                    "p_out_watts": r["p_out_watts"],
                    "battery_soc_percent": r["battery_soc_percent"],
                    "e_today_wh": r["e_today_wh"],
                    "sarimax_forecast_watts": r["sarimax_forecast_watts"]
                }
                
                # 2. Bloco SENSOR_DATA
                sensor_packet = {
                    "timestamp": iso_time,
                    "command_type": "SENSOR_DATA",
                    "turbine_id": str(r["turbine_id"]),
                    "windspeed_ms": r["windspeed_ms"],
                    "rpm": r["rpm"],
                    "sarimax_forecast_watts": r["sarimax_forecast_watts"]
                }
                
                formatted_history.append(inverter_packet)
                formatted_history.append(sensor_packet)

            return {"sensor_history": list(reversed(formatted_history))}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()

@app.post("/api/telemetry/simulator")
def run_telemetry_simulator(mac: str, records: int = 20): # CORREÇÃO: Agora pede o MAC por parâmetro
    """Insere dados simulados nas tabelas oficiais descobrindo o UUID a partir do MAC informado."""
    conn = get_db_connection()
    if not conn:
        raise HTTPException(status_code=500, detail="Database unreachable")
    
    try:
        with conn.cursor() as cur:
            # 1. Busca o UUID real da turbina usando o MAC fornecido
            cur.execute("SELECT id FROM turbines WHERE mac_address = %s;", (mac,))
            turbine = cur.fetchone()
            
            if not turbine:
                raise HTTPException(status_code=44, detail=f"Turbina com o MAC {mac} nao encontrada no banco.")
                
            # Recupera o UUID correto (como usamos RealDictCursor, acessamos pela chave 'id')
            target_turbine_id = str(turbine["id"])

            # 2. Limpa dados anteriores daquela turbina específica para fins de demonstração limpa
            cur.execute("DELETE FROM inverter_readings WHERE turbine_id = %s;", (target_turbine_id,))
            cur.execute("DELETE FROM sensor_data WHERE turbine_id = %s;", (target_turbine_id,))
            
            now_br = datetime.now(BR_ZONE)
            base_timestamp = int(now_br.timestamp()) - (records * 10)
            
            accumulated_energy = 12500.0  
            battery_soc = 45.0  
            
            for i in range(records):
                timestamp = datetime.fromtimestamp(base_timestamp + (i * 10), tz=BR_ZONE)
                
                wind = round(7.2 + math.sin(i * 0.2) * 2.5 + random.uniform(-0.3, 0.3), 1)
                rpm = round(wind * 140.5 + random.uniform(-10, 10), 1) if wind > 3.0 else 0.0
                power = round(max(0.0, (wind ** 3) * 1.2 + random.uniform(-20, 20)), 1) if wind > 3.5 else 0.0
                
                battery_soc = min(100.0, round(battery_soc + (power * 0.002), 1))
                accumulated_energy += round(power * (10 / 3600), 2)
                
                # 3. Inserção Inversor usando o ID dinâmico encontrado
                cur.execute("""
                    INSERT INTO inverter_readings (timestamp, p_out, g_freq, e_today, e_all, topic, turbine_id, battery_soc)
                    VALUES (%s, %s, 60, %s, 150, 'dev/teeo/demo/inverter', %s, %s);
                """, (timestamp, power, accumulated_energy, target_turbine_id, battery_soc))
                
                # 4. Inserção Sensores Climáticos usando o ID dinâmico encontrado
                cur.execute("""
                    INSERT INTO sensor_data (timestamp, windspeed_ref, rpm, turbine_id)
                    VALUES (%s, %s, %s, %s);
                """, (timestamp, wind, rpm, target_turbine_id))
                
            conn.commit()
            return {
                "status": "success", 
                "mac_simulado": mac, 
                "uuid_utilizado": target_turbine_id, 
                "inserted_records": records
            }
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()
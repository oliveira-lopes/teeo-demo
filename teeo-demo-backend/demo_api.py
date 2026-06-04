import psycopg2
from psycopg2.extras import RealDictCursor
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta
import random

app = FastAPI(title="TEEO Dynamic DEMO API - Atualizada")

# Libera o CORS para que o seu frontend em React acesse os dados localmente ou via VPS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Parâmetros de conexão que descobrimos que funcionam através do túnel
DB_PARAMS = "dbname=teeo_db user=postgres password=postgres host=127.0.0.1 port=5432"

@app.get("/api/demo/data")
def get_demo_dashboard_data():
    try:
        conn = psycopg2.connect(DB_PARAMS)
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # Busca os registros do banco de dados
        cursor.execute("""
            SELECT 
                timestamp, 
                turbine_mac, 
                power_watts, 
                frequency_hz, 
                energy_today_wh, 
                energy_all_wh, 
                battery_level_percent, 
                status, 
                wind_speed_ms, 
                rpm
            FROM eolic_metrics_demo 
            ORDER BY timestamp ASC LIMIT 150;
        """)
        db_rows = cursor.fetchall()
        
        sensor_history = []
        
        # TRANSFORMAÇÃO: Converte cada linha do banco no formato duplo do simulador (JSON)
        for row in db_rows:
            # Formata o timestamp para string
            ts_str = row['timestamp'].isoformat() if isinstance(row['timestamp'], datetime) else str(row['timestamp'])
            
            # 1. Cria o registro de INVERTER_DATA (Igual ao JSON do Simulador)
            inverter_log = {
                "timestamp": ts_str,
                "turbine_mac": row['turbine_mac'] or "60BECC477994",
                "command_type": "INVERTER_DATA",
                "p_out_watts": int(row['power_watts']) if row['power_watts'] is not None else "",
                "g_freq_hz": float(row['frequency_hz']) if row['frequency_hz'] is not None else "",
                "e_today_wh": int(row['energy_today_wh']) if row['energy_today_wh'] is not None else "",
                "e_all_wh": int(row['energy_all_wh']) if row['energy_all_wh'] is not None else "",
                "battery_soc_percent": float(row['battery_level_percent']) if row['battery_level_percent'] is not None else "",
                "status": row['status'] if row['status'] is not None else 1,
                "windspeed_ms": "", # Fica vazio no inverter_data do JSON
                "rpm": "",          # Fica vazio no inverter_data do JSON
                "created_at": ts_str
            }
            
            # 2. Cria o registro de SENSOR_DATA (Igual ao JSON do Simulador)
            # Nota: O simulador costuma tirar os milissegundos ou atrasar sutilmente o tempo do sensor
            sensor_ts = ts_str.split(".")[0].replace("T", " ") 
            
            sensor_log = {
                "timestamp": sensor_ts,
                "turbine_mac": row['turbine_mac'] or "60BECC477994",
                "command_type": "SENSOR_DATA",
                "p_out_watts": "",
                "g_freq_hz": "",
                "e_today_wh": "",
                "e_all_wh": "",
                "battery_soc_percent": "",
                "status": "",
                "windspeed_ms": float(row['wind_speed_ms']) if row['wind_speed_ms'] is not None else 0.0,
                "rpm": float(row['rpm']) if row['rpm'] is not None else 0.0,
                "created_at": ts_str
            }
            
            # Adiciona os dois registros separados na lista de histórico, simulando o arquivo original
            sensor_history.append(inverter_log)
            sensor_history.append(sensor_log)
            
        # Descobre os MACs presentes para alimentar os seletores
        distinct_turbines = list(set([row['turbine_mac'] for row in db_rows if row['turbine_mac']]))
        if not distinct_turbines:
            distinct_turbines = ["60BECC477994"]
            
        mock_parks = [{
            "id": "park-demo-01",
            "name": "Parque Eólico Demo - Ceará"
        }]
        
        mock_turbines = [{
            "id": str(t_id),
            "name": f"Turbina Real ({t_id})" if t_id == "60BECC477994" else f"Turbina Simulada",
            "model": "TEEO-X100",
            "park_id": "park-demo-01",
            "created_at": datetime.now().isoformat()
        } for t_id in distinct_turbines]
        
        mock_alerts = [{
            "id": "alert-1",
            "message": "Dados convertidos para o formato original do simulador com sucesso.",
            "severity": "success" if sensor_history else "info",
            "triggered_at": datetime.now().isoformat(),
            "turbine_id": distinct_turbines[0]
        }]
        
        cursor.close()
        conn.close()
        
        return {
            "parks": mock_parks,
            "turbines": mock_turbines,
            "alerts": mock_alerts,
            "sensor_history": sensor_history # Agora contém o array alternado identico ao JSON
        }
        
    except Exception as e:
        return {
            "parks": [], "turbines": [], "alerts": [], "sensor_history": [],
            "error": str(e)
        }

# ROTA INVISÍVEL MOCK: Alimenta o banco de dados sem precisar do simulador do sistema!
@app.post("/api/demo/mock")
def generate_mock_data(count: int = 50):
    try:
        conn = psycopg2.connect(DB_PARAMS)
        cursor = conn.cursor()
        
        base_time = datetime.now() - timedelta(minutes=count)
        mac_real = "B4E62D699438"
        
        # Simulando dados eólicos realistas sequenciais
        energia_acumulada_hoje = 1500.0
        
        for i in range(count):
            current_time = base_time + timedelta(minutes=i)
            wind = round(random.uniform(5.0, 14.0), 2)  # vento entre 5 e 14 m/s
            rpm = round(wind * 12.5, 1)
            power = round((wind ** 3) * 0.45, 2)  # fórmula física aproximada de potência eólica
            forecast = round(power * random.uniform(0.96, 1.04), 2) # SARIMAX simulado flutuando perto do real
            bateria = max(0.0, min(100.0, 85.0 - (i * 0.1))) # bateria descarregando devagar
            energia_acumulada_hoje += (power / 60.0) # adiciona wh gerado nesse minuto
            
            cursor.execute("""
                INSERT INTO eolic_metrics_demo (
                    timestamp, turbine_mac, power_watts, frequency_hz, 
                    energy_today_wh, energy_all_wh, battery_level_percent, 
                    status, wind_speed_ms, rpm, sarimax_forecast_watts
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
            """, (
                current_time, mac_real, power, 60.0, 
                energia_acumulada_hoje, 450000.0 + energia_acumulada_hoje,
                bateria, 1, wind, rpm, forecast
            ))
            
        conn.commit()
        cursor.close()
        conn.close()
        return {"status": "success", "message": f"Injetadas {count} linhas de dados eólicos históricos no banco para teste!"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

if __name__ == "__main__":
    import uvicorn
    # Roda a API localmente na porta 8005
    print("🔋 Iniciando Servidor de API Backend da DEMO...")
    uvicorn.run(app, host="127.0.0.1", port=8005)
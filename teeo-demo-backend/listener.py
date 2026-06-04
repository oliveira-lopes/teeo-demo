import json
import psycopg2
from datetime import datetime
import paho.mqtt.client as mqtt

MQTT_BROKER = "localhost"
MQTT_PORT = 1885  
MQTT_TOPIC = "teeo/test" 

DB_CONFIG = {
    "host": "localhost",
    "database": "teeo_db", # <-- Atualizado para o seu banco real da teco_db
    "user": "postgres",
    "password": "postgres", 
    "port": 5432
}

def resolver_turbine_id(cursor, payload_bruto, data):
    """
    Tenta mapear quem enviou a mensagem dinamicamente.
    Se o simulador mandar um 'mac_address' ou 'turbine_id' no JSON, usa ele.
    Caso contrário, busca a primeira cadastrada ou resolve pelo padrão.
    """
    # 1. Tenta buscar campos explícitos enviados no JSON
    id_origem = data.get("turbine_id") or data.get("id")
    mac_origem = data.get("mac_address") or data.get("mac")
    
    if id_origem:
        cursor.execute("SELECT id FROM turbines WHERE id = %s;", (id_origem,))
        row = cursor.fetchone()
        if row: return row[0]

    if mac_origem:
        cursor.execute("SELECT id FROM turbines WHERE mac_address = %s;", (mac_origem,))
        row = cursor.fetchone()
        if row: return row[0]

    # 2. Fallback Industrial: Se o simulador for legado e não enviar id no JSON,
    # pegamos o primeiro ID da tabela de turbinas para não perder o dado de telemetria
    cursor.execute("SELECT id FROM turbines ORDER BY id LIMIT 1;")
    row = cursor.fetchone()
    if row:
        return row[0]
        
    return None

def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print(f"Ligado ao Broker MQTT com sucesso na porta {MQTT_PORT}!")
        client.subscribe(MQTT_TOPIC)
        print(f"Escutando o tópico: {MQTT_TOPIC}")
    else:
        print(f"Erro de conexão ao MQTT. Código de retorno: {rc}")

def on_message(client, userdata, msg):
    try:
        # Decodifica o envelope principal
        payload_bruto = json.loads(msg.payload.decode("utf-8"))
        command = payload_bruto.get("command")
        data = payload_bruto.get("data", {})
        
        print(f"\n[MQTT] Comando Detectado: {command}")
        
        # Conecta ao PostgreSQL
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        # Resolve o ID de forma totalmente dinâmica consultando a tabela 'turbines'
        turbine_id = resolver_turbine_id(cursor, payload_bruto, data)
        
        if not turbine_id:
            print("⚠️ Nenhuma turbina correspondente cadastrada no banco. Descartando pacote.")
            cursor.close()
            conn.close()
            return

        timestamp = data.get("timestamp") or datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        # Processa dados baseados no tipo de comando do dispositivo
        if command == "CMD_SEND_INVERTER_DATA":
            p_out = data.get("p_out")
            battery_soc = data.get("battery") or data.get("battery_soc")
            e_today = data.get("e_today") or data.get("e_all")
            
            insert_query = """
                INSERT INTO telemetria_turbina (
                    turbine_id, timestamp, p_out, battery_soc, e_today, command_type
                ) VALUES (%s, %s, %s, %s, %s, 'INVERTER_DATA');
            """
            cursor.execute(insert_query, (turbine_id, timestamp, p_out, battery_soc, e_today))
            print(f"[POSTGRES] Inversor salvo para ID {turbine_id} (p_out={p_out}W)")

        elif command == "CMD_SEND_SENSOR_DATA":
            windspeed = data.get("windspeed")
            rpm = data.get("rpm")
            
            insert_query = """
                INSERT INTO telemetria_turbina (
                    turbine_id, timestamp, windspeed, rpm, command_type
                ) VALUES (%s, %s, %s, %s, 'SENSOR_DATA');
            """
            cursor.execute(insert_query, (turbine_id, timestamp, windspeed, rpm))
            print(f"[POSTGRES] Sensores salvos para ID {turbine_id} (Vento={windspeed} m/s)")
            
        conn.commit()
        cursor.close()
        conn.close()
        
    except json.JSONDecodeError:
        print("Erro ao decodificar payload: Não é um JSON válido.")
    except psycopg2.Error as db_error:
        print(f"Erro de banco de dados (PostgreSQL): {db_error}")
    except Exception as e:
        print(f"Erro inesperado no processamento: {e}")

def iniciar_listener():
    client = mqtt.Client()
    client.on_connect = on_connect
    client.on_message = on_message

    print("Tentando ligar ao Broker MQTT local...")
    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        client.loop_forever()
    except KeyboardInterrupt:
        print("\nListener interrompido. Fechando conexões...")
    except Exception as e:
        print(f"Falha crítica ao iniciar o listener: {e}")

if __name__ == "__main__":
    iniciar_listener()
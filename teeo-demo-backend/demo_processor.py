import json
import psycopg2
import paho.mqtt.client as mqtt
from datetime import datetime

# Conecta no Postgres da VPS usando o túnel ativo do VSCode
DB_PARAMS = "dbname=teeo_db user=postgres password=postgres host=127.0.0.1 port=5432"
MQTT_BROKER = "31.97.151.221"
MQTT_PORT = 1883
MQTT_TOPIC = "#"

# UUID Válido extraído do log do seu simulador
DEFAULT_TURBINE_UUID = "23b662e2-eb4e-454a-b578-eb20fd9e028f"

def on_connect(client, userdata, flags, rc):
    print(f"🟢 Conectado ao Broker MQTT da VPS com código {rc}")
    client.subscribe(MQTT_TOPIC)
    print(f"📥 Escutando o tópico: {MQTT_TOPIC}...")

def on_message(client, userdata, msg):
    global connection, cursor 

    try:
        if not msg.payload:
            return

        payload = json.loads(msg.payload.decode('utf-8'))
        mac = payload.get('turbine_mac')
        tipo = payload.get('command_type')
        
        if not mac or not tipo:
            return

        # 'buffer_turbinas' precisa ser iniciado globalmente se não existir
        if 'buffer_turbinas' not in globals():
            global buffer_turbinas
            buffer_turbinas = {}

        if mac not in buffer_turbinas:
            buffer_turbinas[mac] = {}

        # Guarda dados dependendo do tipo de pacote
        if tipo == "INVERTER_DATA":
            buffer_turbinas[mac].update({
                'timestamp': payload.get('timestamp'),
                'power_watts': payload.get('p_out_watts'),
                'frequency_hz': payload.get('g_freq_hz'),
                'energy_today_wh': payload.get('e_today_wh'),
                'energy_all_wh': payload.get('e_all_wh'),
                'battery': payload.get('battery_soc_percent'),
                'status': payload.get('status')
            })
            print(f"📥 [Cache] Guardados dados do Inversor para MAC {mac}")

        elif tipo == "SENSOR_DATA":
            buffer_turbinas[mac].update({
                'wind_speed': payload.get('windspeed_ms'),
                'rpm': payload.get('rpm')
            })
            print(f"📥 [Cache] Guardados dados do Sensor para MAC {mac}")

        # Se temos ambos os pacotes na memória, junta e envia para o banco
        dados_completos = buffer_turbinas[mac]
        if 'power_watts' in dados_completos and 'wind_speed' in dados_completos:
            
            # Cálculo simulado da sua IA baseada no vento atual
            vento_atual = dados_completos['wind_speed']
            valor_previsto_ia = float(dados_completos['power_watts']) * 1.05 
            
            sql_query = """
                INSERT INTO eolic_metrics_demo (
                    timestamp, turbine_mac, power_watts, frequency_hz, 
                    energy_today_wh, energy_all_wh, battery_level_percent, 
                    status, wind_speed_ms, rpm, sarimax_forecast_watts
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
            """
            
            # Executa a inserção puxando o cursor que já está conectado no seu script original
            if 'cursor' not in globals() or cursor is None:
                # Se o cursor global sumir, criamos um aqui
                cursor = connection.cursor()

            cursor.execute(sql_query, (
                dados_completos['timestamp'],
                mac,
                dados_completos['power_watts'],
                dados_completos['frequency_hz'],
                dados_completos['energy_today_wh'],
                dados_completos['energy_all_wh'],
                dados_completos['battery'],
                dados_completos['status'],
                dados_completos['wind_speed'],
                dados_completos['rpm'],
                float(valor_previsto_ia)
            ))
            
            connection.commit()
            print(f"✅ [SUCESSO] Linha unificada salva no banco de dados!")
            print(f"📊 MAC: {mac} | Vento: {vento_atual} m/s | Bateria: {dados_completos['battery']}% | Previsão IA: {valor_previsto_ia:.2f} W\n")
            
            # Limpa o cache para o próximo ciclo
            buffer_turbinas[mac] = {}

    except Exception as erro:
        print(f"❌ Erro ao processar dados: {erro}")
        if 'connection' in globals() and connection:
            connection.rollback()

client = mqtt.Client()
client.on_connect = on_connect
client.on_message = on_message

print("🚀 Iniciando o Processador de IA da DEMO...")
client.connect(MQTT_BROKER, MQTT_PORT, 60)
client.loop_forever()

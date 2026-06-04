import paho.mqtt.client as mqtt
import json

BROKER = "localhost"  # Altere para o IP do seu broker
TOPICO = "turbinas/+/dados"  # Altere para o padrão de tópicos que o simulador usa

def ao_receber_mensagem(client, userdata, message):
    try:
        # Decodifica o payload enviado pelo simulador
        dados_brutos = message.payload.decode("utf-8")
        json_dados = json.loads(dados_brutos)
        
        print("\n===== PACOTE DETECTADO NO SIMULADOR =====")
        print(f"Tópico original: {message.topic}")
        print("Estrutura JSON recebida:")
        print(json.dumps(json_dados, indent=4, ensure_ascii=False))
        print("=========================================\n")
        
        # Opcional: interrompe após ler o primeiro para análise estática
        client.disconnect()
    except Exception as e:
        print(f"Erro ao ler pacote: {e}. Dado bruto: {message.payload}")

client = mqtt.Client()
client.on_message = ao_receber_mensagem
client.connect(BROKER, 1883, 60)
client.subscribe(TOPICO)

print(f"Escutando o simulador no tópico '{TOPICO}'... Envie dados para capturar a estrutura.")
client.loop_forever()
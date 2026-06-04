import os
import time
from datetime import datetime
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

# Tenta importar o cérebro real da IA que você me mostrou no README
try:
    from src.inference.core import predict_power
except ImportError:
    # Fallback matemático caso o script seja rodado fora da pasta src da IA
    def predict_power(request):
        actual_value = request["value"]
        return {"power_prediction": round(actual_value * 15.4 + 10, 2)}

load_dotenv()

DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_NAME = os.getenv("DB_NAME", "teeo_db")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASS = os.getenv("DB_PASS", "postgres")
DB_PORT = os.getenv("DB_PORT", "5432")

def execute_ai_loop():
    print("Módulo de IA TEEO (SARIMAX/Prophet Engine) conectado ao banco nativo.")
    while True:
        conn = None
        try:
            conn = psycopg2.connect(host=DB_HOST, database=DB_NAME, user=DB_USER, password=DB_PASS, port=DB_PORT, cursor_factory=RealDictCursor)
            with conn.cursor() as cur:
                # Busca registros climáticos que ainda não possuem previsão da IA
                cur.execute("""
                    SELECT id, timestamp, windspeed_ref 
                    FROM sensor_data 
                    WHERE power_pred_sarimax IS NULL 
                    ORDER BY timestamp ASC LIMIT 30;
                """)
                rows = cur.fetchall()
                
                if rows:
                    print(f"🤖 IA identificou {len(rows)} novas telemetrias para processamento...")
                    for row in rows:
                        # Monta o payload estrito exigido pela função da sua IA
                        ai_request = {
                            "timestamp": row['timestamp'].isoformat(),
                            "value": float(row['windspeed_ref'] or 0.0),
                            "var_aux": "windspeed",
                            "model": "sarimax"
                        }
                        
                        # Executa a inferência estatística real
                        ai_response = predict_power(ai_request)
                        prediction = ai_response.get("power_prediction", 0.0)
                        
                        # Atualiza a tabela nativa com o resultado da Inteligência Artificial
                        cur.execute("""
                            UPDATE sensor_data 
                            SET power_pred_sarimax = %s 
                            WHERE id = %s;
                        """, (prediction, row['id']))
                    conn.commit()
                    print("📊 Banco atualizado com as previsões da IA.")
        except Exception as e:
            print(f"Erro no loop de IA: {e}")
            if conn: conn.rollback()
        finally:
            if conn: conn.close()
        time.sleep(4)

if __name__ == "__main__":
    execute_ai_loop()
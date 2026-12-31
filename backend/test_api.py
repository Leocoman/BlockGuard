
import json
import urllib.request
import urllib.error

# Ler o JSON gerado no Colab
with open("test_transaction.json", "r", encoding="utf-8") as f:
    payload = json.load(f)

# Verificar a estrutura antes de enviar
print("Chaves principais:", list(payload.keys()))
print("Modelo:", payload.get("model"))
print("Tipo de features:", type(payload.get("features")))
print("Quantidade de features:", len(payload.get("features", {})))

print("Primeiras 5 features:")
print(list(payload.get("features", {}).items())[:5])

# Enviar para FastAPI
data = json.dumps(payload).encode("utf-8")

request = urllib.request.Request(
    "http://127.0.0.1:8004/predict",
    data=data,
    headers={"Content-Type": "application/json"},
    method="POST"
)

try:
    with urllib.request.urlopen(request) as response:
        print("\nHTTP Status:", response.status)
        print("Resposta:", response.read().decode("utf-8"))

except urllib.error.HTTPError as error:
    print("\nHTTP Status:", error.code)
    print("Erro:", error.read().decode("utf-8"))

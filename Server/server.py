from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import json

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

clientes = []
documento = ""
version = 0
historial = []

def transformar(op1, op2):
    if op1["tipo"] == "insertar" and op2["tipo"] == "insertar":
        if op1["posicion"] <= op2["posicion"]:
            op2["posicion"] += len(op1["texto"])
    elif op1["tipo"] == "eliminar" and op2["tipo"] == "insertar":
        if op1["posicion"] < op2["posicion"]:
            op2["posicion"] -= op1["longitud"]
    elif op1["tipo"] == "insertar" and op2["tipo"] == "eliminar":
        if op1["posicion"] < op2["posicion"]:
            op2["posicion"] += len(op1["texto"])
    elif op1["tipo"] == "eliminar" and op2["tipo"] == "eliminar":
        if op1["posicion"] < op2["posicion"]:
            op2["posicion"] -= op1["longitud"]
        elif op1["posicion"] == op2["posicion"]:
            op2["tipo"] = "noop"
    return op2

def transformar_contra_historial(op, desde_version):
    for i in range(desde_version, len(historial)):
        op = transformar(historial[i], op)
    return op

@app.websocket("/ws")
async def manejar_websocket(websocket: WebSocket):
    global documento, version
    await websocket.accept()
    clientes.append(websocket)
    print("Nuevo cliente conectado")

    # Enviar documento a todo usuario que se conecte
    await websocket.send_text(json.dumps({
        "tipo": "init",
        "documento": documento,
        "version": version
    }))

    try:
        while True:
            datos = await websocket.receive_text()
            op = json.loads(datos)
            op = transformar_contra_historial(op, op["version"])

            if op["tipo"] == "insertar":
                pos = op["posicion"]
                texto = op["texto"]
                documento = documento[:pos] + texto + documento[pos:]
            elif op["tipo"] == "eliminar":
                pos = op["posicion"]
                longitud = op.get("longitud", 1)
                documento = documento[:pos] + documento[pos + longitud:]

            op["version"] = version
            version += 1
            historial.append(op)

            for cliente in clientes:
                if cliente != websocket:
                    await cliente.send_text(json.dumps(op))

    except WebSocketDisconnect:
        clientes.remove(websocket)
        print("Cliente desconectado")

const editor = document.getElementById("editor");
const campoIp = document.getElementById("ipInput");
const cargador = document.getElementById("loader");
let socket = null;
let version = 0;
let ultimoValor = editor.value;

// Botón de conexión
document.getElementById("connectBtn").addEventListener("click", () => {
    cargador.style.display = "block";
    const urlWs = `ws://${campoIp.value}:8000/ws`;
    conectarWebSocket(urlWs);
});

campoIp.addEventListener("keydown", (evento) => {
    if (evento.key === "Enter") { // Si se pulsa enter, hace la conexión
        cargador.style.display = "block";
        const urlWs = `ws://${campoIp.value}:8000/ws`;
        conectarWebSocket(urlWs);
    }
});

// Botón de desconexión
document.getElementById("disconnectBtn").addEventListener("click", () => {
    if (socket) {
        socket.close();
        socket = null;
    }
    document.querySelector(".editor-wrapper").style.display = "none";
    document.querySelector(".connection-panel").style.display = "flex";
    document.getElementById("disconnectBtn").style.display = "none";
});

function conectarWebSocket(ip) {
    if (socket) {
        socket.close();
    }

    socket = new WebSocket(ip);

    socket.onopen = () => {
        console.log("Conectado a", ip);
        cargador.style.display = "none";
        document.querySelector(".editor-wrapper").style.display = "block";
        document.querySelector(".connection-panel").style.display = "none";
        document.getElementById("disconnectBtn").style.display = "block";
        campoIp.value = "";
        document.getElementById("mensaje-error").textContent = "";
    };

    socket.onmessage = (evento) => {
        const op = JSON.parse(evento.data);

        if (op.tipo === "init") {
            editor.value = op.documento;
            ultimoValor = op.documento;
            version = op.version;
            return;
        }

        let inicioSeleccion = editor.selectionStart;
        let finSeleccion = editor.selectionEnd;

        if (op.tipo === "insertar") {
            editor.value = editor.value.slice(0, op.posicion) + op.texto + editor.value.slice(op.posicion);
            if (op.posicion <= inicioSeleccion) inicioSeleccion += op.texto.length;
            if (op.posicion <= finSeleccion) finSeleccion += op.texto.length;
        } else if (op.tipo === "eliminar") {
            editor.value = editor.value.slice(0, op.posicion) + editor.value.slice(op.posicion + op.longitud);
            if (op.posicion < inicioSeleccion) {
                inicioSeleccion -= Math.min(op.longitud, inicioSeleccion - op.posicion);
            }
            if (op.posicion < finSeleccion) {
                finSeleccion -= Math.min(op.longitud, finSeleccion - op.posicion);
            }
        }

        editor.selectionStart = inicioSeleccion;
        editor.selectionEnd = finSeleccion;
        ultimoValor = editor.value;
        version = op.version + 1;
    };

    socket.onerror = (e) => {
        console.error("Error de WebSocket:", e);
        cargador.style.display = "none";
        document.getElementById("mensaje-error").textContent = "Error al conectar al servidor. Verifica la IP o intenta nuevamente";
    };

    socket.onclose = () => {
        console.log("WebSocket cerrado");
    };
}

editor.addEventListener("input", () => {
    const nuevoValor = editor.value;

    let inicio = 0;
    while (inicio < ultimoValor.length && inicio < nuevoValor.length && ultimoValor[inicio] === nuevoValor[inicio]) {
        inicio++;
    }

    let finViejo = ultimoValor.length - 1;
    let finNuevo = nuevoValor.length - 1;
    while (finViejo >= inicio && finNuevo >= inicio && ultimoValor[finViejo] === nuevoValor[finNuevo]) {
        finViejo--;
        finNuevo--;
    }

    // Eliminar
    if (inicio <= finViejo) {
        const longitud = finViejo - inicio + 1;
        const opEliminar = {
            tipo: "eliminar",
            posicion: inicio,
            longitud: longitud,
            version: version++
        };
        socket.send(JSON.stringify(opEliminar));
    }

    // Insertar
    if (inicio <= finNuevo) {
        const textoInsertado = nuevoValor.slice(inicio, finNuevo + 1);
        const opInsertar = {
            tipo: "insertar",
            posicion: inicio,
            texto: textoInsertado,
            version: version++
        };
        socket.send(JSON.stringify(opInsertar));
    }

    ultimoValor = nuevoValor;
});

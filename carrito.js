// Recuperar los productos guardados desde la pantalla anterior
let carrito = JSON.parse(localStorage.getItem("carritoDonAbeja")) || [];

const contenedorTarjetas = document.getElementById("contenedor-tarjetas");
const desgloseCompra = document.getElementById("desglose-compra");
const textoTotal = document.getElementById("costo-total");

// Dibuja las tarjetas de la izquierda y llama al cálculo inicial
function renderizarPantalla() {
    if (!contenedorTarjetas || !desgloseCompra || !textoTotal) return;

    contenedorTarjetas.innerHTML = "";

    if (carrito.length === 0) {
        contenedorTarjetas.innerHTML = "<p>No hay productos seleccionados en tu carrito.</p>";
        actualizarResumen();
        return;
    }

    carrito.forEach((producto, index) => {
        const tarjeta = document.createElement("div");
        tarjeta.classList.add("tarjeta-producto");

        tarjeta.innerHTML = `
            <div class="imagen-placeholder">
                <img src="${producto.imagen}" alt="${producto.nombre}" onerror="this.style.display='none'">
            </div>
            <div class="info-producto">
                <h3>${producto.nombre}</h3>
                <div class="control-cantidad">
                    <label for="cant-${index}">Cant producto:</label>
                    <input 
                        type="number" 
                        id="cant-${index}" 
                        class="cantidad" 
                        min="1"
                        max="10"
                        value="${producto.cantidad}"
                        onchange="cambiarCantidad(${index}, this.value)"
                        oninput="cambiarCantidad(${index}, this.value)"
                        onkeydown="return false"
                    >
                </div>
            </div>
        `;
        contenedorTarjetas.appendChild(tarjeta);
    });

    actualizarResumen();
}

// Actualiza la cantidad en tiempo real y guarda el cambio
function cambiarCantidad(index, nuevaCantidad) {
    let valor = parseInt(nuevaCantidad);
    if (isNaN(valor) || valor < 1) {
        valor = 1;
    }
    carrito[index].cantidad = valor;
    localStorage.setItem("carritoDonAbeja", JSON.stringify(carrito));
    actualizarResumen();
}

// Recalcula las líneas del panel derecho y el Costo Total
function actualizarResumen() {
    desgloseCompra.innerHTML = "";
    let totalGeneral = 0;

    carrito.forEach((producto) => {
        const subtotal = producto.precio * producto.cantidad;
        totalGeneral += subtotal;

        const linea = document.createElement("p");
        linea.textContent = `${producto.nombre} x ${producto.cantidad} = $${subtotal}`;
        desgloseCompra.appendChild(linea);
    });

    textoTotal.textContent = `$${totalGeneral} MXN`;
    if (typeof actualizarContadorCarrito === "function") {
        actualizarContadorCarrito();
    }
}

// [AÑADIDO] Confirma la compra guardando pedido y detalle_pedido en Supabase
async function finalizarPedido() {
    if (carrito.length === 0) return;

    const btnConfirmar = document.querySelector(".btn-confirmar");
    const textoOriginal = btnConfirmar ? btnConfirmar.textContent : "";

    if (btnConfirmar) {
        btnConfirmar.disabled = true;
        btnConfirmar.textContent = "Procesando...";
    }

    try {
        if (typeof crearPedido !== "function") {
            throw new Error("No se cargó la función crearPedido de app.js.");
        }

        // [AÑADIDO] Resuelve id_producto si algún elemento antiguo en localStorage solo tenía nombre
        let itemsParaBD = carrito;
        if (itemsParaBD.some((item) => !item.id_producto) && typeof cargarProductos === "function") {
            const productosBD = await cargarProductos();
            itemsParaBD = itemsParaBD.map((item) => {
                if (item.id_producto) return item;
                const encontrado = productosBD.find((p) => p.nombre === item.nombre);
                return encontrado ? { ...item, id_producto: encontrado.id_producto } : item;
            });
        }

        if (itemsParaBD.some((item) => !item.id_producto)) {
            throw new Error("Falta el identificador de uno de los productos en el carrito.");
        }

        const detalles = itemsParaBD.map((item) => ({
            id_producto: item.id_producto,
            cantidad: Number(item.cantidad) > 0 ? Number(item.cantidad) : 1
        }));

        // [AÑADIDO] Inserta en 'pedido' y 'detalle_pedido' (actualiza las vistas de Admin automáticamente)
        const idPedido = await crearPedido(detalles);

        alert(`¡Pedido #${idPedido} confirmado por ${textoTotal.textContent}!`);
        localStorage.removeItem("carritoDonAbeja");
        carrito = [];
        renderizarPantalla();
    } catch (error) {
        console.error("Error al confirmar el pedido:", error);
        alert("No se pudo guardar el pedido en la base de datos: " + (error.message || "Error de conexión"));
    } finally {
        if (btnConfirmar) {
            btnConfirmar.disabled = false;
            btnConfirmar.textContent = textoOriginal;
        }
    }
}

// Iniciar al cargar la página (solo si estamos en la página del carrito)
if (contenedorTarjetas && desgloseCompra && textoTotal) {
    renderizarPantalla();
}

function obtenerCarritoGuardado() {
    try {
        const datos = JSON.parse(localStorage.getItem("carritoDonAbeja"));
        return Array.isArray(datos) ? datos : [];
    } catch (error) {
        return [];
    }
}

// Muestra en el icono del carrito la cantidad de productos distintos (sin sumar cantidades)
function actualizarContadorCarrito() {
    const contador = document.getElementById("contador-carrito");
    if (!contador) return;

    const carritoActual = obtenerCarritoGuardado();
    contador.textContent = carritoActual.length;
}

actualizarContadorCarrito();
document.addEventListener("DOMContentLoaded", actualizarContadorCarrito);

window.addEventListener("storage", (event) => {
    if (event.key === "carritoDonAbeja" || event.key === null) {
        actualizarContadorCarrito();
    }
});



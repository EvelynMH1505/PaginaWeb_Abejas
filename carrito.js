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

function finalizarPedido() {
    if (carrito.length === 0) return;
    alert("¡Pedido confirmado por " + textoTotal.textContent + "!");
    localStorage.removeItem("carritoDonAbeja");
    carrito = [];
    renderizarPantalla();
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



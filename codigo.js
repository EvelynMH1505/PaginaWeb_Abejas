// [AÑADIDO] Catálogo cargado dinámicamente desde Supabase (reemplaza arreglos fijos)
let catalogoProductos = [];
// [AÑADIDO] Mapa de selección por id_producto: { [id_producto]: true | false }
let seleccionados = {};

// [AÑADIDO] Aplica el estilo visual del botón según si está añadido o no
function actualizarEstiloBoton(boton, estaSeleccionado) {
    if (!boton) return;

    if (estaSeleccionado) {
        boton.textContent = "Añadido";
        boton.classList.add("seleccionado");
        boton.style.backgroundColor = "#fab214";
        boton.style.color = "#903504";
        boton.style.fontWeight = "bold";
    } else {
        boton.textContent = "Añadir";
        boton.classList.remove("seleccionado");
        boton.style.backgroundColor = "#903504";
        boton.style.color = "#FFFFFF";
        boton.style.fontWeight = "normal";
    }
}

// [AÑADIDO] Construye una tarjeta de producto usando los datos reales de la BD
function crearTarjetaProducto(producto, conInputCantidad) {
    const tarjeta = document.createElement("div");
    tarjeta.classList.add("producto-card");

    const cajaImagen = document.createElement("div");
    cajaImagen.classList.add("producto-imagen");
    const img = document.createElement("img");
    img.src = producto.imagen;
    img.alt = producto.nombre;
    cajaImagen.appendChild(img);

    const textoNombre = document.createElement("p");
    textoNombre.classList.add("producto-text");
    const italica = document.createElement("i");
    italica.textContent = producto.nombre;
    textoNombre.appendChild(italica);

    const textoPrecio = document.createElement("p");
    textoPrecio.classList.add("producto-text");
    textoPrecio.textContent = `$${Number(producto.precio)} MXN`;

    tarjeta.appendChild(cajaImagen);
    tarjeta.appendChild(textoNombre);
    tarjeta.appendChild(textoPrecio);

    if (conInputCantidad) {
        const input = document.createElement("input");
        input.type = "number";
        input.classList.add("cantidad");
        input.id = "cantidad-" + producto.id_producto;
        input.name = "cantidad[]";
        input.min = "1";
        input.max = "10";
        input.value = "1";
        input.onkeydown = () => false;

        // Si ya estaba añadido y cambian la cantidad, sincroniza el carrito al instante
        input.addEventListener("input", () => {
            if (seleccionados[producto.id_producto]) {
                sincronizarCarrito();
            }
        });

        tarjeta.appendChild(input);
    }

    tarjeta.appendChild(document.createElement("br"));

    const boton = document.createElement("button");
    boton.classList.add("btn-productos");
    boton.id = "boton-" + producto.id_producto;
    boton.textContent = "Añadir";
    boton.onclick = () => seleccionar(producto.id_producto);
    tarjeta.appendChild(boton);

    return tarjeta;
}

//Guarda en localStorage los productos marcados en tiempo real
function sincronizarCarrito() {
    let carritoPrevio = JSON.parse(localStorage.getItem("carritoDonAbeja")) || [];
    let carrito = [];

    // [AÑADIDO] Recorre el catálogo real de Supabase en lugar de índices fijos
    catalogoProductos.forEach((producto) => {
        if (seleccionados[producto.id_producto] === true) {
            let input = document.getElementById("cantidad-" + producto.id_producto);
            let previo = carritoPrevio.find(
                (item) => item.id_producto === producto.id_producto || item.nombre === producto.nombre
            );
            let cantBase = input ? Number(input.value) : (previo ? Number(previo.cantidad) : 1);
            // Si la cantidad en 0 al dar clic en añadir, asumimos 1 por defecto
            let cant = cantBase > 0 ? cantBase : 1;

            carrito.push({
                id_producto: producto.id_producto, // [AÑADIDO] Necesario para detalle_pedido en Supabase
                nombre: producto.nombre,
                precio: Number(producto.precio),
                cantidad: cant,
                imagen: producto.imagen
            });
        }
    });

    localStorage.setItem("carritoDonAbeja", JSON.stringify(carrito));
    if (typeof actualizarContadorCarrito === "function") {
        actualizarContadorCarrito();
    }
}

// Función de selección de productos (Ahora guarda en el carrito al instante usando id_producto)
function seleccionar(idProducto) {
    seleccionados[idProducto] = !seleccionados[idProducto];
    let boton = document.getElementById("boton-" + idProducto);
    let input = document.getElementById("cantidad-" + idProducto);

    if (seleccionados[idProducto] === true) {
        // Si la cantidad en el input es 0 al añadir, la ponemos en 1 visualmente
        if (input && Number(input.value) <= 0) {
            input.value = 1;
        }
        actualizarEstiloBoton(boton, true);
    } else {
        actualizarEstiloBoton(boton, false);
    }

    // Actualiza el carrito inmediatamente después de cambiar el estado del botón
    sincronizarCarrito();
}

// Función para ir a la pantalla de compra (ahora solo verifica y redirige)
function comprar() {
    sincronizarCarrito(); // Asegura que se tomen los últimos cambios en los inputs de cantidad
    let carrito = JSON.parse(localStorage.getItem("carritoDonAbeja")) || [];

    if (carrito.length === 0) {
        alert("No has seleccionado ningún producto.");
    } else {
        window.location.href = "COMPRA_MIELABEJA.html";
    }
}

// [AÑADIDO] Restaura el estado visual de los botones y cantidades según localStorage
function restaurarEstadoCarrito() {
    let carritoGuardado = JSON.parse(localStorage.getItem("carritoDonAbeja")) || [];

    carritoGuardado.forEach((item) => {
        let producto = catalogoProductos.find(
            (p) => p.id_producto === item.id_producto || p.nombre === item.nombre
        );

        if (producto) {
            seleccionados[producto.id_producto] = true;

            let input = document.getElementById("cantidad-" + producto.id_producto);
            if (input) input.value = item.cantidad;

            let boton = document.getElementById("boton-" + producto.id_producto);
            actualizarEstiloBoton(boton, true);
        }
    });
}

// [AÑADIDO] Consulta Supabase y despliega los productos en index.html y PRODUCTOS_MIELABEJA.html
async function inicializarCatalogo() {
    const mallaDestacados = document.getElementById("malla-productos-destacados");
    const mallaTodos = document.getElementById("malla-todos-productos");

    // Si la página actual no muestra catálogo de productos, no hace nada
    if (!mallaDestacados && !mallaTodos) return;

    if (typeof cargarProductos === "function") {
        catalogoProductos = await cargarProductos();
    }

    if (!Array.isArray(catalogoProductos) || catalogoProductos.length === 0) {
        const mensaje = "<p class='producto-text'>No hay productos disponibles por el momento.</p>";
        if (mallaDestacados) mallaDestacados.innerHTML = mensaje;
        if (mallaTodos) mallaTodos.innerHTML = mensaje;
        return;
    }

    if (mallaDestacados) {
        mallaDestacados.innerHTML = "";
        // [AÑADIDO] En index.html se muestran los primeros 5 productos como destacados
        catalogoProductos.slice(0, 5).forEach((producto) => {
            mallaDestacados.appendChild(crearTarjetaProducto(producto, false));
        });
    }

    if (mallaTodos) {
        mallaTodos.innerHTML = "";
        // [AÑADIDO] En PRODUCTOS_MIELABEJA.html se muestran todos los productos con input de cantidad
        catalogoProductos.forEach((producto) => {
            mallaTodos.appendChild(crearTarjetaProducto(producto, true));
        });
    }

    restaurarEstadoCarrito();
}

document.addEventListener("DOMContentLoaded", inicializarCatalogo);

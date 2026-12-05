let precios = [125, 190, 35, 70, 200, 50, 240];

let productos = [
    "Frasco de miel de 500 ml",
    "Frasco de miel de 1 Litro",
    "Balsamo para labios a base de miel",
    "Frasco de miel de 355 ml",
    "Cera de abeja de 135 g",
    "Jabon artesanal",
    "Kit de cuidado facial"
];

let seleccionados = [false, false, false, false, false, false, false];

let imagenes = [
    "./Imagenes/producto1.png",
    "./Imagenes/producto2.png",
    "./Imagenes/producto4.png",
    "./Imagenes/producto3.png",
    "./Imagenes/producto5.png",
    "./Imagenes/producto6.png",
    "./Imagenes/producto7.png"
];

function tomarPrecios() {
    const inputs = document.querySelectorAll(".cantidad");
    return Array.from(inputs).map(input => Number(input.value));
}

//Guarda en localStorage los productos marcados en tiempo real
function sincronizarCarrito() {
    let arregloCant = tomarPrecios();
    let carritoPrevio = JSON.parse(localStorage.getItem("carritoDonAbeja")) || [];
    let carrito = [];

    for (let i = 0; i < precios.length; i++) {
        if (seleccionados[i] === true) {
            let previo = carritoPrevio.find(item => item.nombre === productos[i]);
            let cantBase = arregloCant[i] !== undefined ? arregloCant[i] : (previo ? previo.cantidad : 1);
            // Si la cantidad en 0 al dar clic en añadir, asumimos 1 por defecto
            let cant = cantBase > 0 ? cantBase : 1;
            
            carrito.push({
                indice: i, // Guardamos el índice para poder sincronizar si regresa
                nombre: productos[i],
                precio: precios[i],
                cantidad: cant,
                imagen: imagenes[i]
            });
        }
    }

    localStorage.setItem("carritoDonAbeja", JSON.stringify(carrito));
    if (typeof actualizarContadorCarrito === "function") {
        actualizarContadorCarrito();
    }
}

// Función de selección de productos (Ahora guarda en el carrito al instante)
function seleccionar(numero) {
    seleccionados[numero] = !seleccionados[numero];
    let boton = document.getElementById("boton" + numero);
    let inputs = document.querySelectorAll(".cantidad");

    if (seleccionados[numero] == true) {
        // Si la cantidad en el input es 0 al añadir, la ponemos en 1 visualmente
        if (inputs[numero] && Number(inputs[numero].value) <= 0) {
            inputs[numero].value = 1;
        }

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

// Opcional: Si el usuario cambia el número en el input después de haber dado clic en "Añadir",
// también se actualiza el carrito automáticamente.
document.addEventListener("DOMContentLoaded", () => {
    const inputs = document.querySelectorAll(".cantidad");
    inputs.forEach((input, index) => {
        input.addEventListener("input", () => {
            if (seleccionados[index]) {
                sincronizarCarrito();
            }
        });
    });

    // Restaura el estado visual de los botones si ya había productos en el carrito
    let carritoGuardado = JSON.parse(localStorage.getItem("carritoDonAbeja")) || [];
    carritoGuardado.forEach(item => {
        let idx = productos.indexOf(item.nombre);
        if (idx !== -1) {
            seleccionados[idx] = true;
            if (inputs[idx]) inputs[idx].value = item.cantidad;
            
            let boton = document.getElementById("boton" + idx);
            if (boton) {
                boton.textContent = "Añadido";
                boton.classList.add("seleccionado");
                boton.style.backgroundColor = "#fab214";
                boton.style.color = "#903504";
                boton.style.fontWeight = "bold";
            }
        }
    });
});

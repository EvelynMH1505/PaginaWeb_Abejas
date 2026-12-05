// 1. Conexión a tu PostgreSQL en Supabase
// [AÑADIDO] Se usa la URL base del proyecto (sin /rest/v1/) porque createClient la agrega automáticamente
const SUPABASE_URL = "https://sctkzyyxuiigyanrwqfm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_1NdxE56SDErm5daobWDVDw_W2ltDJDS";
// [AÑADIDO] Validación para evitar error si aún no se carga el SDK de Supabase
const db = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// 2. Leer productos del catálogo
async function cargarProductos() {
  // [AÑADIDO] Validación por si no hay conexión disponible
  if (!db) {
    console.error("No hay conexión con Supabase.");
    return [];
  }

  const { data, error } = await db
    .from("producto")
    .select("*")
    // [AÑADIDO] Ordenado por id_producto para conservar el orden original del catálogo
    .order("id_producto", { ascending: true });

  if (error) {
    console.error("Error al cargar productos:", error.message);
    return [];
  }

  // [AÑADIDO] Filtra solo productos activos en caso de existir la columna activo
  return Array.isArray(data) ? data.filter((p) => p.activo !== false) : [];
}

// 3. Guardar un pedido nuevo (carrito = [{ id_producto: 1, cantidad: 2 }, ...])
async function crearPedido(carrito, idCliente = null) {
  // [AÑADIDO] Validación por si no hay conexión disponible
  if (!db) {
    throw new Error("No hay conexión con Supabase.");
  }

  // A) Inserta la cabecera del pedido y obtiene su id_pedido
  const { data: pedido, error: errPedido } = await db
    .from("pedido")
    .insert([{ id_cliente: idCliente }])
    .select()
    .single();

  if (errPedido) throw errPedido;

  // B) Inserta los renglones (el trigger en PostgreSQL asigna precio_unitario solo)
  const renglones = carrito.map((item) => ({
    id_pedido: pedido.id_pedido,
    id_producto: item.id_producto,
    cantidad: item.cantidad,
  }));

  const { error: errDetalle } = await db.from("detalle_pedido").insert(renglones);
  if (errDetalle) throw errDetalle;

  return pedido.id_pedido;
}

// 4. Leer tus métricas y Top 3 para el panel de estadísticas
async function cargarDashboard() {
  // [AÑADIDO] Condicional por si la conexión no está lista aún
  if (!db) {
    return { resumen: null, top3: [] };
  }

  // [AÑADIDO] try/catch y maybeSingle() para manejar vistas vacías o errores de red sin romper la página
  try {
    const { data: resumen, error: errResumen } = await db
      .from("v_resumen_dashboard")
      .select("*")
      .maybeSingle();

    if (errResumen) {
      console.warn("Error al leer v_resumen_dashboard:", errResumen.message);
    }

    const { data: top3, error: errTop3 } = await db
      .from("v_top_productos_vendidos")
      .select("*")
      .limit(3);

    if (errTop3) {
      console.warn("Error al leer v_top_productos_vendidos:", errTop3.message);
    }

    return {
      resumen: resumen || null,
      top3: Array.isArray(top3) ? top3 : [],
    };
  } catch (error) {
    console.error("Error al cargar el dashboard:", error.message);
    return { resumen: null, top3: [] };
  }
}

// ============================================================================
// [AÑADIDO] Panel de estadísticas del administrador (ADMIN_MIELABEJA.html)
// ============================================================================

// [AÑADIDO] Busca el primer nombre de columna disponible en el objeto devuelto por la vista de Supabase
function obtenerValorCampo(registro, posiblesClaves) {
  if (!registro || typeof registro !== "object") return null;

  for (const clave of posiblesClaves) {
    if (registro[clave] !== undefined && registro[clave] !== null) {
      return registro[clave];
    }
  }
  return null;
}

// [AÑADIDO] Condicional para precios/ganancias: si no hay datos o es <= 0, muestra $0.00
function formatearPrecio(valor) {
  const numero = Number(valor);
  if (valor === null || valor === undefined || isNaN(numero) || numero <= 0) {
    return "$0.00";
  }
  return `$${numero.toFixed(2)}`;
}

// [AÑADIDO] Condicional para cantidad de pedidos: si no hay datos o es <= 0, muestra 0
function formatearCantidadPedidos(valor) {
  const numero = Number(valor);
  if (valor === null || valor === undefined || isNaN(numero) || numero <= 0) {
    return "0";
  }
  return String(Math.trunc(numero));
}

// [AÑADIDO] Inserta el texto de manera segura dentro de la tarjeta correspondiente
function asignarTextoTarjeta(idElemento, texto) {
  const contenedor = document.getElementById(idElemento);
  if (!contenedor) return;

  contenedor.innerHTML = "";
  const parrafo = document.createElement("p");
  parrafo.textContent = texto;
  contenedor.appendChild(parrafo);
}

// [AÑADIDO] Renderiza la tarjeta inferior con el Top 3 de productos más vendidos
function renderizarTop3(top3) {
  const contenedorTop3 = document.getElementById("productos_mas_vendidos");
  if (!contenedorTop3) return;

  contenedorTop3.innerHTML = "";

  // [AÑADIDO] Condicional para Top 3: si no hay datos aún, muestra el mensaje indicado
  if (!Array.isArray(top3) || top3.length === 0) {
    const mensajeVacio = document.createElement("p");
    mensajeVacio.textContent = "No hay datos aún...";
    contenedorTop3.appendChild(mensajeVacio);
    return;
  }

  top3.slice(0, 3).forEach((producto, index) => {
    const nombre = obtenerValorCampo(producto, [
      "nombre",
      "nombre_producto",
      "producto",
      "titulo",
    ]) || "Producto sin nombre";

    const cantidadVendida = obtenerValorCampo(producto, [
      "total_vendido",
      "cantidad_vendida",
      "unidades_vendidas",
      "cantidad",
    ]);

    const parrafo = document.createElement("p");
    if (cantidadVendida !== null && !isNaN(Number(cantidadVendida))) {
      parrafo.textContent = `${index + 1}. ${nombre} (${Number(cantidadVendida)} vendidos)`;
    } else {
      parrafo.textContent = `${index + 1}. ${nombre}`;
    }
    contenedorTop3.appendChild(parrafo);
  });
}

// [AÑADIDO] Carga las métricas desde Supabase y las muestra en las tarjetas del admin
async function mostrarEstadisticasAdmin() {
  const datos = await cargarDashboard();
  const resumen = datos ? datos.resumen : null;
  const top3 = datos && Array.isArray(datos.top3) ? datos.top3 : [];

  // [AÑADIDO] Fila 1: Ganancias y cantidad de pedidos del mes actual
  const gananciasMesActual = obtenerValorCampo(resumen, [
    "ganancias_mes_actual",
    "ventas_mes_actual",
    "ingresos_mes_actual",
    "total_mes_actual",
  ]);
  const pedidosMesActual = obtenerValorCampo(resumen, [
    "pedidos_mes_actual",
    "cantidad_pedidos_mes_actual",
    "total_pedidos_mes_actual",
    "pedidos_mes",
  ]);

  asignarTextoTarjeta("ganancias_mes_actual", formatearPrecio(gananciasMesActual));
  asignarTextoTarjeta("pedidos_mes_actual", formatearCantidadPedidos(pedidosMesActual));

  // [AÑADIDO] Fila 2: Ganancias y cantidad de pedidos del mes anterior
  const gananciasMesAnterior = obtenerValorCampo(resumen, [
    "ganancias_mes_anterior",
    "ventas_mes_anterior",
    "ingresos_mes_anterior",
    "ganancias_mes_anterior_1",
  ]);
  const pedidosMesAnterior = obtenerValorCampo(resumen, [
    "pedidos_mes_anterior",
    "cantidad_pedidos_mes_anterior",
    "total_pedidos_mes_anterior",
  ]);

  asignarTextoTarjeta("ganancias_mes_anterior_1", formatearPrecio(gananciasMesAnterior));
  asignarTextoTarjeta("ganancias_anio_actual_1", formatearCantidadPedidos(pedidosMesAnterior));

  // [AÑADIDO] Fila 3: Ganancias y cantidad de pedidos del año actual
  const gananciasAnioActual = obtenerValorCampo(resumen, [
    "ganancias_anio_actual",
    "ventas_anio_actual",
    "ingresos_anio_actual",
    "total_anio_actual",
  ]);
  const pedidosAnioActual = obtenerValorCampo(resumen, [
    "pedidos_anio_actual",
    "cantidad_pedidos_anio_actual",
    "total_pedidos_anio_actual",
  ]);

  asignarTextoTarjeta("ganancias_mes_anterior_2", formatearPrecio(gananciasAnioActual));
  asignarTextoTarjeta("ganancias_anio_actual_2", formatearCantidadPedidos(pedidosAnioActual));

  // [AÑADIDO] Fila 4: Top 3 de productos más vendidos
  renderizarTop3(top3);
}

// [AÑADIDO] Ejecutar solo si estamos en la página de administrador
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("ganancias_mes_actual")) {
    mostrarEstadisticasAdmin();
  }
});

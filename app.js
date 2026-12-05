// 1. Conexión a tu PostgreSQL en Supabase
const SUPABASE_URL = "https://TU_PROYECTO.supabase.co";
const SUPABASE_ANON_KEY = "TU_ANON_PUBLIC_KEY";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 2. Leer productos del catálogo
async function cargarProductos() {
  const { data, error } = await db
    .from("producto")
    .select("*")
    .order("nombre", { ascending: true });

  if (error) {
    console.error("Error al cargar productos:", error.message);
    return [];
  }
  return data; // Arreglo con [{ id_producto, nombre, precio, imagen, ... }]
}

// 3. Guardar un pedido nuevo (carrito = [{ id_producto: 1, cantidad: 2 }, ...])
async function crearPedido(carrito, idCliente = null) {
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
  const { data: resumen } = await db.from("v_resumen_dashboard").select("*").single();
  const { data: top3 } = await db.from("v_top_productos_vendidos").select("*");
  return { resumen, top3 };
}

// ============================================================
//  CONFIG · Ayúdanos a compartir la fe · Zona El Maitén
//  Editá este archivo para personalizar la campaña.
//  Para REINICIAR los datos guardados en el navegador,
//  abrí la consola y ejecutá:  localStorage.clear()
// ============================================================

window.CAMPANA = {
  zona: "El Maitén",
  programa: "Trabajo País 2026",
  lema: "Ayúdanos a compartir la fe",
  bajada:
    "Sumate a construir el salón parroquial de Trabajo País 2026 en El Maitén. Elegí qué pieza querés aportar, ingresá el monto y tu nombre queda marcado en el modelo.",

  contacto_email: "elmaiten.tp@gmail.com",

  // ------------------------------------------------------------
  // SUPABASE — persistencia compartida entre todos los visitantes
  // ------------------------------------------------------------
  // Si dejás estos campos vacíos, el sitio guarda las donaciones
  // sólo en localStorage del navegador (cada visitante ve lo suyo).
  // Para activar persistencia real:
  //   1. Crear proyecto en https://supabase.com
  //   2. Settings → API → copiar Project URL y anon public key
  //   3. Pegar los valores debajo
  //   4. En el SQL editor correr el script de README.md (tabla + policies)
  //   5. Crear bucket público "comprobantes" en Storage
  supabase: {
    url: "https://ynswnmwjbtfwvkynzxvh.supabase.co",
    anon_key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inluc3dubXdqYnRmd3ZreW56eHZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MDU0NDQsImV4cCI6MjA5NTQ4MTQ0NH0.rWTomHB3uinJ3didPB7D8hm8z5T8-fu5ofBJ37g_8Tc",
  },

  // ------------------------------------------------------------
  // ADMIN — para resetear la información
  // ------------------------------------------------------------
  // Acceso: agregar ?admin=1 a la URL del sitio. Aparece un panel
  // que pide esta clave y permite borrar todas las donaciones.
  // ⚠ La policy DELETE de Supabase debe estar habilitada (ver README).
  // ⚠ La clave vive en el JS del cliente: es una traba de UX, NO seguridad
  //   real. Cualquiera con la anon_key puede borrar via API.
  admin_password: "admin1234",

  // Datos para transferencia (modal de aporte persona natural)
  transferencia: {
    nombre: "Trabajo País – Zona El Maitén",
    correo: "elmaiten.tp@gmail.com",
    rut: "65.000.000-0",
    banco: "Banco Estado",
    tipo_cuenta: "Cuenta Corriente",
    numero_cuenta: "00000000",
  },

  // Categorías de aporte: piezas del salón
  // Meta total: 7×200k + 12×80k + 14×90k + 22×80k + 2×150k + 4×25k + 4×15k + 6×30k = $6.020.000
  categorias: [
    {
      id: "ventana",
      nombre: "Ventana",
      icono: "🪟",
      color: "#1d4ed8",
      bg: "#dbeafe",
      costo: 20000,
      piezas: 7,
      descripcion: "Cada ventana deja entrar la luz al salón. Podés aportar la ventana completa o un porcentaje.",
      ubicaciones: ["Frontal izquierda", "Frontal derecha", "Trasera izquierda", "Trasera derecha", "Lateral oeste 1", "Lateral oeste 2", "Lateral este"],
    },
    {
      id: "techo",
      nombre: "Pieza de zinc",
      etiqueta: "ZINC",
      icono: "🏠",
      color: "#475569",
      bg: "#e2e8f0",
      costo: 80000,
      piezas: 12,
      descripcion: "Plancha de zinc del techo a dos aguas. 6 piezas por agua.",
      ubicaciones: Array.from({ length: 12 }, (_, i) =>
        `${i < 6 ? "Agua sur" : "Agua norte"} · sector ${(i % 6) + 1}`
      ),
    },
    {
      id: "cercha",
      nombre: "Cercha",
      icono: "🔺",
      color: "#854d0e",
      bg: "#fef3c7",
      costo: 90000,
      piezas: 14,
      descripcion: "Estructura triangular de madera que sostiene el techo del salón.",
      ubicaciones: Array.from({ length: 14 }, (_, i) => `Cercha C${i + 1}`),
    },
    {
      id: "panel",
      nombre: "Panel",
      icono: "🪵",
      color: "#78350f",
      bg: "#fde68a",
      costo: 150000,
      piezas: 22,
      descripcion: "Panel estructural P1–P22 de los muros del salón.",
      ubicaciones: Array.from({ length: 22 }, (_, i) => `P${i + 1}`),
    },
    {
      id: "puerta",
      nombre: "Puerta",
      icono: "🚪",
      color: "#9f1239",
      bg: "#fecdd3",
      costo: 70000,
      piezas: 2,
      descripcion: "Puerta de doble hoja. Una frontal principal y otra trasera de servicio.",
      ubicaciones: ["Puerta frontal principal", "Puerta trasera de servicio"],
    },
    {
      id: "barniz",
      nombre: "Lata de barniz",
      etiqueta: "BARNIZ",
      icono: "🪣",
      color: "#c2410c",
      bg: "#ffedd5",
      costo: 10000,
      piezas: 4,
      descripcion: "Lata de barniz para proteger la madera del salón.",
      ubicaciones: ["Lata 1", "Lata 2", "Lata 3", "Lata 4"],
    },
    {
      id: "clavos",
      nombre: "Caja de clavos",
      icono: "🔩",
      color: "#44403c",
      bg: "#f5f5f4",
      costo: 10000,
      piezas: 4,
      descripcion: "Caja de clavos para fijar toda la estructura.",
      ubicaciones: ["Caja 1", "Caja 2", "Caja 3", "Caja 4"],
    },
    {
      id: "aislante",
      nombre: "Rollo de aislante",
      icono: "🧶",
      color: "#b45309",
      bg: "#fde68a",
      costo: 20000,
      piezas: 6,
      descripcion: "Rollo de aislante térmico para que el salón sea cálido en invierno.",
      ubicaciones: ["Rollo 1", "Rollo 2", "Rollo 3", "Rollo 4", "Rollo 5", "Rollo 6"],
    },
  ],

  // Donantes iniciales: uno por categoría, al 100% de la primera pieza,
  // para mostrar cómo se ven las piezas "encendidas" en el modelo 3D.
  donantes_iniciales: [
    { nombre: "Comunidad El Maitén", monto:  20000, categoria: "ventana", pieza_idx: 0, porcentaje: 100, mensaje: "Por la luz del salón", hace: "hace 1 d" },
    { nombre: "Familia Pérez",       monto:  80000, categoria: "techo",   pieza_idx: 0, porcentaje: 100, mensaje: "",                            hace: "hace 1 d" },
    { nombre: "Carpintería del Sur", monto:  90000, categoria: "cercha",  pieza_idx: 0, porcentaje: 100, mensaje: "¡Vamos con todo!",            hace: "hace 1 d" },
    { nombre: "Vecinos de la villa", monto: 150000, categoria: "panel",   pieza_idx: 0, porcentaje: 100, mensaje: "",                            hace: "hace 2 d" },
    { nombre: "Parroquia local",     monto:  70000, categoria: "puerta",  pieza_idx: 0, porcentaje: 100, mensaje: "Que entre toda la comunidad", hace: "hace 2 d" },
    { nombre: "Ferretería Maitén",   monto:  10000, categoria: "barniz",  pieza_idx: 0, porcentaje: 100, mensaje: "",                            hace: "hace 2 d" },
    { nombre: "Constructora Andes",  monto:  10000, categoria: "clavos",  pieza_idx: 0, porcentaje: 100, mensaje: "Suerte equipo",               hace: "hace 3 d" },
    { nombre: "Anónimo",             monto:  20000, categoria: "aislante",pieza_idx: 0, porcentaje: 100, mensaje: "",                            hace: "hace 3 d" },
  ],
};

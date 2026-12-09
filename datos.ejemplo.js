/* Datos de ejemplo — sustituye este archivo por el que genera scripts/generar.py */
window.SHIPPED = {
  "version": 1,
  "year": 2026,
  "perfil": {
    "nombre": "Ada Ruiz",
    "rol": "Desarrolladora indie",
    "ciudad": "Remoto",
    "frentes": ["app-lector", "api-pagos", "caja-taller", "web"],
    "tesis": "Un año de producto propio, sin equipo y sin excusas.",
    "foco": "Abres pocos frentes y los llevas lejos. El tablero es donde se ve si es verdad."
  },
  "tableros": [
    { "key": "app-lector", "title": "app-lector", "nodes": 28, "edges": 31, "hecho": 14, "enCurso": 6, "idea": 6, "bloqueado": 2,
      "hechos": ["Sincronización de posición de lectura", "Modo nocturno", "Importar EPUB", "Búsqueda en el texto", "Ajustes de tipografía", "Marcadores con nota", "Exportar subrayados", "Caché offline", "Pantalla de biblioteca", "Primer build en tienda", "Icono y capturas", "Corrector de índice", "Cursor por capítulo", "Aviso de fin de capítulo"] },
    { "key": "api-pagos", "title": "api-pagos", "nodes": 18, "edges": 20, "hecho": 9, "enCurso": 5, "idea": 3, "bloqueado": 1,
      "hechos": ["Webhook de confirmación", "Reintentos idempotentes", "Tabla de eventos", "Sandbox local", "Log de errores por proveedor", "Cobro recurrente", "Devoluciones", "Firma de peticiones", "Documentación de la API"] },
    { "key": "web", "title": "web", "nodes": 12, "edges": 9, "hecho": 2, "enCurso": 4, "idea": 5, "bloqueado": 1,
      "hechos": ["Dominio y despliegue", "Página de precios"] },
    { "key": "caja-taller", "title": "caja-taller", "nodes": 22, "edges": 25, "hecho": 1, "enCurso": 7, "idea": 12, "bloqueado": 2,
      "hechos": ["Inventario inicial de repuestos"] },
    { "key": "notas-voz", "title": "notas-voz", "nodes": 9, "edges": 6, "hecho": 0, "enCurso": 1, "idea": 8, "bloqueado": 0, "hechos": [] }
  ],
  "git": {
    "repos": 4,
    "commits": 132,
    "top": [{ "name": "app-lector", "commits": 71 }, { "name": "api-pagos", "commits": 44 }, { "name": "web", "commits": 12 }, { "name": "notas-voz", "commits": 5 }],
    "dias": 41,
    "diaTop": "2026-11-27",
    "horaTop": "22"
  }
};

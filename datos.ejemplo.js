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
  "cursos": [
    { "key": "curso-rust", "title": "Curso: Rust para herramientas de línea de comandos", "mode": "course", "nodes": 12, "edges": 11,
      "hecho": 5, "enCurso": 1, "idea": 6, "bloqueado": 0, "hechos": [],
      "nodos": [
        { "title": "Módulo 1: Propiedad y préstamos", "status": "hecho", "kind": "modulo", "verify": "" },
        { "title": "Práctica 1.1: mover, prestar y clonar", "status": "hecho", "kind": "", "verify": "quiz:propiedad" },
        { "title": "Práctica 1.2: errores de préstamo a propósito", "status": "hecho", "kind": "", "verify": "ai:revisar-errores" },
        { "title": "Módulo 2: Entrada y salida", "status": "hecho", "kind": "modulo", "verify": "" },
        { "title": "Práctica 2.1: leer un CSV por stdin", "status": "hecho", "kind": "", "verify": "file:ejercicios/csv.rs" },
        { "title": "Práctica 2.2: escribir un informe con formato", "status": "hecho", "kind": "", "verify": "file:ejercicios/informe.rs" },
        { "title": "Módulo 3: Pruebas y paquetes", "status": "en-curso", "kind": "modulo", "verify": "" },
        { "title": "Práctica 3.1: pruebas unitarias con asserts", "status": "en-curso", "kind": "", "verify": "ai:revisar-tests" },
        { "title": "Práctica 3.2: publicar un crate local", "status": "idea", "kind": "", "verify": "file:ejercicios/crate.txt" },
        { "title": "Módulo 4: Una herramienta real", "status": "idea", "kind": "modulo", "verify": "" },
        { "title": "Práctica 4.1: contador de líneas con filtros", "status": "idea", "kind": "", "verify": "ai:revisar-cli" },
        { "title": "Práctica 4.2: empaquetar y documentar", "status": "idea", "kind": "", "verify": "manual" }
      ] }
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

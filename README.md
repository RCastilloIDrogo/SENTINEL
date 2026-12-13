# SENTINEL · Bananas4Monkeys

Inventario doméstico local para Windows. La primera pregunta es qué direcciones IPv4 y MAC recuerda este equipo y qué registros cambian entre dos consultas. Un registro de caché no demuestra que el dispositivo siga conectado. Para verificar cobertura se necesitará otra fuente autorizada, por ejemplo el listado del router.

Elegimos una web servida solo en el equipo local. El navegador presenta la información y un proceso Node.js lee la caché a petición del usuario. Así se puede iterar sin empaquetar un instalador. Considerar escritorio cuando se necesite inicio automático o bandeja del sistema.

## Probar la versión 0.1.0

En Windows con Node.js 24.24.0 o posterior, haz doble clic en **Iniciar.cmd**. Si Node no figura en el PATH, el lanzador intenta usar la versión 24.24.0 instalada con fnm. También puedes ejecutar `node server.js` y abrir http://127.0.0.1:4317/. No requiere instalar paquetes. Para detener el servidor iniciado con el lanzador, cierra su ventana.

1. La demostración carga seis registros ficticios.
2. Pulsa **Simular cambios**. Deben quedar seis actuales, uno nuevo y uno ya no visible. La tabla incluye el anterior para explicar el cambio.
3. Busca `192.0.2.12` y comprueba que aparece como nuevo.
4. En tu equipo autorizado pulsa **Consultar caché de Windows**. Se ejecuta únicamente la lectura local de la tabla ARP de todas las interfaces, incluidas las virtuales. No se envían sondeos a otros equipos.
5. Pulsa **Actualizar caché local** para volver a leer y comparar. Cambiar de fuente o recargar la página borra la referencia. No se guarda historial.

La comparación usa interfaz, IPv4 y MAC. Una MAC distinta no equivale necesariamente a otro dispositivo. Equipos que solo utilizan IPv6 o que este PC desconoce pueden faltar. La vista no atribuye nombres, fabricantes ni conexiones físicas. No expongas el servidor a otras máquinas. Los procesos del mismo PC pueden acceder al servicio.

## Validación

Ejecuta `node --test` con datos ficticios. Para informar de un fallo, indica versión, modo, pasos, resultado esperado y observado. Omite direcciones reales, nombres de equipos y capturas sin anonimizar.

## Estructura

- `server.js` sirve la web y controla la consulta local.
- `src/inventory.js` interpreta los registros de Windows.
- `public/` contiene el panel, la búsqueda y la comparación en memoria.
- `tests/` comprueba el procesamiento de datos y la API.

## Versiones

- main conserva la última entrega validada.
- pruebas recibe cambios y correcciones antes de su promoción.
- No subir inventarios, capturas reales, secretos ni registros domésticos.

## Evolución

1. Validar inventario local y diferencias con datos sintéticos.
2. Contrastar cobertura en casa con una referencia autorizada y registrar errores sin identificadores reales.
3. Evaluar nombres, identidad persistente, historial y topología con evidencias por atributo.
4. Antes de uso organizacional, definir sedes, permisos, retención y auditoría. Esta edición es de uso individual.

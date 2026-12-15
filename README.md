# SENTINEL · Bananas4Monkeys

Versión 0.3.0 de prueba para inventario doméstico en Windows. Aplicación web local de uso individual.

## Inicio

Con Node.js 24.24.0 y npm, ejecutar `npm ci --ignore-scripts` al instalar una copia nueva. Abrir **Iniciar.cmd** o ejecutar `node server.js` desde la carpeta del proyecto. Usar [Mi red](http://127.0.0.1:4317/) o [demostración](http://127.0.0.1:4317/?demo). La demo muestra datos ficticios, pero el servidor sigue realizando lecturas locales mientras esté encendido. Cerrar la ventana del lanzador o usar Ctrl+C para detener el proceso.

## Cómo interpretar la vista

- El servidor lee las tablas ARP, rutas IPv4, interfaces, información del PC y nombres locales disponibles en la caché DNS al iniciar y cada cinco minutos. Actualizar realiza otra lectura y reinicia el intervalo. La pantalla consulta el estado cada 15 segundos y al vencer el contador. El proceso debe seguir activo y el equipo despierto.
- Mi red agrupa por MAC y muestra hasta ocho nodos por página. Pulsa un nodo o una fila para consultar las evidencias. Una misma máquina con varias interfaces puede aparecer varias veces. Una MAC aleatoria o reutilizada puede romper la asociación.
- Reconocido significa que es este equipo o existe un nombre, tipo o modelo confirmado por el usuario. Inferido corresponde a una identificación orientativa. Por identificar incluye interfaces con fabricante conocido pero sin indicios suficientes del equipo.
- El catálogo local oui-data indica la organización asignataria de la interfaz. Los nombres pueden ser antiguos o arbitrarios. Solo se infieren algunos tipos, sistemas y modelos cuando el nombre incluye pistas. Las rutas predeterminadas permiten sugerir un router. No hay sondeos activos ni comprobación de enlaces físicos.
- Las entradas ausentes no prueban desconexión. Puede haber interfaces virtuales o registros antiguos y faltar equipos IPv6 o desconocidos para Windows. El historial refleja observaciones automáticas y sus cambios, sin aplicar correcciones posteriores.

## Vista técnica y seguridad

El selector automático prioriza una interfaz física con puerta de enlace. Comprueba la selección si usas varias redes. Si no hay candidato muestra todas. El filtro calcula el segmento con el prefijo IPv4 de Windows. El historial incluye todas las interfaces, incluso cuando se filtra la pantalla. El monitor conserva el inventario agrupado por MAC, que puede corresponder a varias direcciones o cambiar en el tiempo.

La vista técnica usa Get-NetAdapter, Get-NetNeighbor y Get-VpnConnection. El estado Alcanzable recientemente describe una observación de Windows. Un túnel o adaptador virtual se clasifica por metadatos e indicios de nombre. No demuestra actividad de una VPN de terceros. Las consultas sin permisos pueden devolver información parcial.

Para validar identidad, compara la MAC en los ajustes del dispositivo con la fila del router y revisa nombre, IP, modelo y sistema. El filtro Revisar identidad señala desacuerdos, también posibles por cambios de dirección, alias o datos históricos. Las coincidencias no autentican el dispositivo.

En Seguridad abre la ficha para anotar versión, soporte, actualizaciones y avisos publicados por el fabricante. Los datos se guardan en el navegador. No se realizan pruebas de vulnerabilidades ni se validan automáticamente referencias CVE.

## Datos del router

En Dispositivos, **Cruzar CSV del router** permite seleccionar un CSV UTF-8 de hasta 2 MB separado por comas o punto y coma, con una fila por equipo. Ejemplo ficticio para la demo:

```csv
MAC,IP,Estado,Nombre,Tipo,Modelo,SO,Fabricante
02:00:00:00:00:06,192.0.2.7,Conectado,Tablet de sala,Tablet,iPad Air,iPadOS,Apple
```

Se requiere MAC más un campo descriptivo. Se omiten MAC duplicadas. Con IP se incorporan filas que solo conoce el router. El estado Conectado en CSV se refiere a la exportación, sin actualización automática. El mapa incluye la última lectura de Windows y los equipos exclusivos del CSV marcados como conectados. Los datos importados se actualizan al importar de nuevo. No hay conexión al router. El botón Quitar datos importados retira estas referencias. Las fichas permiten guardar confirmaciones independientes y borrarlas con Borrar mis datos.

### Estado y dos routers

Importa cada inventario en su fuente, Principal o Secundario. Selecciona **Todas las interfaces** para ver otros segmentos. El CSV admite clientes que Windows no ha observado si tienen MAC e IPv4. Importar archivos recientes de ambos routers mejora la cobertura. Si hay una discrepancia de identidad, valida modelo y MAC desde los ajustes del equipo. Un router detrás de NAT o una red aislada requiere datos de su propio inventario.

Un estado explícito del router se considera reciente durante 15 minutos desde la hora de observación indicada. Cuando vence, conserva su valor histórico. La caché de Windows proporciona evidencia reciente cuando el vecino figura como alcanzable y la lectura tiene como máximo 15 minutos. Una desconexión se etiqueta cuando la informa un router con una observación reciente. Una entrada ausente queda sin verificar y una entrada inalcanzable conserva su propia etiqueta. Las fuentes contradictorias requieren revisión.

## Privacidad y límites

El archivo local sin cifrar `data/history.json` está excluido de Git. En lecturas exitosas se depuran eventos y muestras de más de siete días, con máximos de 2000 eventos y 2500 muestras. Las fichas automáticas mantienen la fecha inicial mientras sigan observándose. Las confirmaciones e importaciones permanecen en el almacenamiento local del navegador hasta borrarlas. Limitar el acceso a la carpeta y al perfil del navegador. El servicio se vincula a loopback y otros procesos locales pueden acceder. No exponer a otras máquinas ni compartir registros reales.

## Desarrollo

Ejecutar `node --test` con datos sintéticos. La rama pruebas recibe cambios y main conserva la última versión promovida. El servidor carga los recursos al iniciar, por lo que debe reiniciarse tras modificar el código.

- server.js sirve la aplicación y la API local.
- src/inventory.js y src/identity.js interpretan registros de Windows y el catálogo local.
- src/history.js gestiona las lecturas, su persistencia y los eventos.
- public/ contiene panel, fichas y clasificación compartida.
- tests/ cubre API, inventario, identidad, temporización, CSV y persistencia.

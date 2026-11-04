# Bancos

La pestaña **Bancos** está en `tablero_gastos.html`. Lee los movimientos y sus desgloses desde `TABLERO.xlsx`.

## Actualizar los datos

1. En **MOVIMIENOS BANCOS**, conserva Fecha, Signo, Valor, Saldo Contable y detalle. El signo `(+)` representa un cobro y `(-)` un pago. El filtro global corresponde al mes del movimiento bancario.
2. Cada movimiento tiene un **ID_MOVIMIENTO** en la columna I. Conserva ese identificador aunque ordenes las filas. Para movimientos nuevos, asigna un identificador nuevo y único, por ejemplo `BCO-000154`.
3. En **DETALLE BANCOS**, agrega una fila por partida: usa el mismo ID_MOVIMIENTO del débito que estás desglosando. VALOR es el importe de esa partida, no el total del débito. PERIODO_GASTO identifica el mes al que corresponde el gasto, que puede ser anterior al débito.
4. FUENTE es la ruta de la foto, por ejemplo `bancos/respaldos/2026-09.jpeg`. Las fotos están disponibles desde “Ver respaldo”. Para nuevos respaldos utiliza nombres sin espacios y conserva las imágenes junto al dashboard.
5. Guarda el Excel y pulsa **Actualizar** en el dashboard. Para actualizar el sitio publicado, sube también el Excel, el HTML y la carpeta `bancos`.

El tablero calcula la suma de las partidas y la compara con el débito. **Cuadra** significa que no hay diferencia en centavos. **Por revisar** indica una diferencia. **Sin desglose** indica que todavía no se registraron partidas. Los pagos identificados como `PAGOS ENERO`, `PAGOS FEBRERO`, etc. aparecen marcados en amarillo.

Los importes del desglose no se vuelven a sumar a los pagos. Cobros, pagos y flujo neto corresponden a los filtros activos; el saldo contable siempre es el último registro del período elegido, conservando el orden del extracto.

Las partidas adicionales de diciembre y el ajuste de redondeo de junio incluyen una observación con la confirmación del usuario del 4 de noviembre de 2026. Las filas originales y los colores del extracto se conservan.

# Mis Finanzas

Aplicación web para llevar tus ingresos, gastos y ahorros personales. Funciona en el navegador con HTML, CSS y JavaScript. No necesita una cuenta, una base de datos ni un servicio pago.

## Cómo usarla

1. Abrí `index.html` en tu navegador o entrá al sitio publicado en GitHub Pages.
2. Elegí el período y presioná **Nuevo movimiento**. Seleccioná ingreso o gasto, completá la fecha, el monto, la categoría y la descripción, y presioná **Guardar**. Podés escribir montos como `1250,50` o `1.250,50`.
3. Consultá el saldo, los ingresos, los gastos y el gráfico del mes. Usá **Categoría** para filtrar la tabla. El resumen y el gráfico muestran siempre el mes completo.
4. Usá **Editar** o **Eliminar** en la tabla para corregir movimientos. La aplicación pide confirmación antes de eliminar.
5. En **Ahorros en dólares**, registrá un depósito o un retiro. El saldo en USD es acumulado y se calcula aparte del saldo en pesos. Podés editar o eliminar registros desde **Historial de ahorros**.
6. Seleccioná **Exportar CSV** para descargar los movimientos en pesos que muestra la tabla. El archivo usa punto y coma y coma decimal para Excel en Argentina. En el historial de ahorros podés descargar un CSV separado en USD. Si Excel muestra una sola columna, importalo desde **Datos → Desde texto/CSV** y elegí UTF-8 y el delimitador punto y coma.
7. Cambiá el aspecto con **Modo oscuro** o **Modo claro**.

## Comprar o vender dólares

En **Nuevo movimiento**, elegí **Compra de dólares** o **Venta de dólares** e ingresá el importe real en ambas monedas. Por ejemplo, registrar una compra de USD 100 por ARS 120.000 resta ARS 120.000 del saldo del mes y suma USD 100 al saldo de ahorros.

La operación aparece como **Transferencias** en la tabla y también en el historial de ahorros. Ajusta ambos saldos sin cambiar los totales de ingresos y gastos ni el gráfico. Si editás o eliminás la operación desde cualquiera de las dos secciones, se actualizan ambos saldos. Cada CSV muestra el importe que corresponde a su moneda.

## Dónde se guardan los datos

La aplicación guarda tus datos automáticamente con `localStorage`, en el navegador y perfil que estés usando. El código no envía información financiera a servidores externos. Los registros de una dirección web o navegador no aparecen automáticamente en otro. Si borrás los datos del sitio, también se borran sus registros. Para uso habitual, entrá siempre por la misma dirección, ya que el almacenamiento al abrir un archivo directamente depende del navegador.

Los CSV sirven para conservar una copia de los movimientos seleccionados y del historial de ahorros. La aplicación todavía no permite importarlos.

## Cómo publicar en GitHub Pages

1. Subí `index.html`, `styles.css`, `script.js` y `README.md` a la raíz de la rama `main` del repositorio de GitHub. Si el repositorio está vacío, este será el primer commit.
2. En GitHub, abrí **Settings → Pages**.
3. En **Build and deployment**, seleccioná **Deploy from a branch**.
4. Seleccioná **main** y **/(root)** y hacé clic en **Save**.
5. Cuando termine la publicación, abrí **Visit site** desde esa misma pantalla.

GitHub Pages publica los archivos de la aplicación. Los registros que cargues desde la interfaz quedan en tu navegador.

## Comprobación rápida

Creá un ingreso de ARS 5.000 y un gasto de ARS 1.250,50 en el mismo mes. El saldo debe mostrar ARS 3.749,50 y el gráfico debe incluir la categoría del gasto. Registrá USD 100 y verificá que el saldo en pesos siga igual. Recargá la página, filtrá la tabla, descargá el CSV y probá editar y eliminar los registros de prueba.

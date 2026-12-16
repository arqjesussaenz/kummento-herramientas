# KUMMENTO · Herramientas para captar clientes

Página principal sencilla: el cliente **toca 3 fotos** (espacio, tono y tamaño), deja su **nombre, correo y WhatsApp** y ve su resultado con fotos de obras, material aproximado, promoción y botones a WhatsApp. Dos herramientas extra para quien quiere más detalle.

| Página | Enganche | Promoción |
|---|---|---|
| `index.html` | Encuentra tu acabado en 3 fotos (principal) | La muestra se paga sola |
| `calculadora.html` | Calculadora de material (sacos, sellador, puente de adherencia) | Kit completo + asesor |
| `diagnostico.html` | Diagnóstico de superficie con semáforo | Material + aplicación con garantía |

## Fotos

En `assets/obras/`, sacadas de `G:\Mi unidad\04 KM\03 MICROCEMENTO\03 FOTOGRAFIAS` (la alberca, de la presentación de chukum), recortadas a 960 × 720.

## Configurar (`assets/config.js`)

- `WHATSAPP`: número de KUMMENTO con lada de país, solo números (`524421234567`).
- `EMAIL`: correo del aviso de privacidad.
- `SHEET_URL`: dirección del Apps Script para guardar los contactos en Google Sheets (opcional, abajo).
- `VIGENCIA`: texto de vigencia de las promociones.

## Tablero en Google Sheets (gratis)

`apps-script.gs` arma solo el tablero: hojas **TABLERO** (indicadores y gráficas), **CONTACTOS** (con etapa, próxima acción, fecha y monto) y **SEGUIMIENTO HOY**.

1. Abre **https://script.new** con tu cuenta de Google (en la computadora).
2. Borra lo que haya, pega `apps-script.gs` y guarda.
3. Elige la función **instalar** y presiona **▶ Ejecutar** (acepta los permisos). Crea sola la hoja **KUMMENTO CLIENTES** y deja la liga en el registro de ejecución.
4. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: *Yo*. Acceso: *Cualquier persona*.
5. Copia la URL que termina en `/exec` y ponla en `SHEET_URL` de `assets/config.js`.

**Para actualizar el código ya instalado:** pega el nuevo, guarda, ejecuta **instalar** otra vez (no borra contactos) y luego *Implementar → Gestionar implementaciones → editar → Nueva versión*. La URL no cambia.

Personalizado para KUMMENTO:

- **💬 Escribir** abre WhatsApp con el mensaje de la próxima acción ya escrito (nombre, espacio, tono, promoción). Los textos se cambian en la hoja **MENSAJES**.
- Al cambiar la **Etapa** se ponen solas la próxima acción y su fecha (Ganado → pedir reseña a los 15 días).
- Menú **KUMMENTO → ✓ Ya le escribí** avanza el seguimiento del renglón: día 1 → 3 → 7 → 14 → Perdido (No contestó).
- Marca a quien vuelve a escribir (mismo WhatsApp), logo en el TABLERO y gráfica de motivos de pérdida.
- Los datos de marca (promoción, vigencia, firma) están en `MARCA` al inicio del script.

## Ver en tu computadora

```
python -m http.server 8710
```
y abre http://localhost:8710/

## Rendimientos usados (fichas técnicas del fabricante)

- Chukum Kimiplaster: saco de 20 kg rinde 3 a 4 m² a 3 mm.
- Microcemento Kimitop: saco de 20 kg rinde 3.5 m² a 3 mm.
- Kimibond: 5 m² por litro.
- Kimiacril: 5 a 6 m² por litro por mano (se calculan 2 manos).
- Desperdicio: 10 %.

# Tech Controllers

Reguladores de calefacción TECH Sterowniki (eModul): zonas, consignas, temperaturas, válvulas y modo.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Tech Controllers** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

1. Introduzca el usuario y la contraseña de su cuenta [emodul.eu](https://emodul.eu) (la de la app móvil eModul / Tech).
2. Si quiere, cambie el intervalo de actualización (120 s por defecto, mínimo un minuto).
3. Guarde y pulse **Probar la conexión**: se muestra el número de zonas encontradas.
4. La integración alcanza los reguladores por la **nube Tech**: no hay API local, así que hace falta conexión a internet. Gladys guarda la contraseña y nunca se escribe en los registros.

## Uso

Abra la pestaña **Descubrimiento**: cada zona de calefacción de sus reguladores se ofrece como dispositivo. Una zona tiene temperatura, temperatura objetivo (la única modificable), un indicador _válvula abierta_, el modo (programa, temperatura constante...) y la humedad si el sensor la mide.

Cambiar la consigna mantiene una temperatura constante en la zona, como la app móvil. Los valores se actualizan en el intervalo configurado.

## Escenas y paneles

- **Disparador** _Válvula abierta o cerrada_: se emite cuando una zona empieza o deja de calentar (filtros: zona y estado; variables: zona, estado, temperatura, consigna).
- **Acciones**: _Fijar la consigna de una zona_ y _Actualizar las zonas_.
- **Widget** _Zonas de calefacción_: temperatura en directo de cada zona, estado de las válvulas y botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-tech-controllers/issues). Sin relación con TECH Sterowniki; la API de la nube no es oficial y puede cambiar.

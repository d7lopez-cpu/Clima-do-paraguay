# App Android con widget (base para la versión 1.1)

Código de una sesión anterior: la app web dentro de una app Android nativa y un **widget de pantalla de inicio**
(temperatura, estado, máxima y mínima de la ciudad elegida). Queda guardado aquí como punto de partida para la 1.1.

- La llave de firma **no** está en el repositorio (la de prueba que había se borró). Para firmar se usan secretos de GitHub.
- `flujo-android.yml` es el flujo de GitHub Actions que compilaba el APK. Está fuera de `.github/workflows/` a propósito,
  para que no se ejecute: antes de usarlo hay que adaptarlo (la firma ahora sale solo de los secretos) y moverlo allí.
- Para Google Play, la app definitiva tiene que usar el mismo Package ID y la misma llave que el paquete de PWABuilder.

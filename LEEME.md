# KIOKU 記憶 — visor de fotos y videos: guardar o borrar

App para Android (Expo SDK 58). Desliza a la izquierda para mandar a la papelera y a la derecha para guardar. Lo que guardas ya no vuelve a aparecer.

## Descargar
**[Descarga KIOKU v0.3 (APK)](https://github.com/Gustavo-agm/kioku-app/raw/main/descargas/KIOKU.apk)**: ábrelo en tu Android y permite instalar apps de origen desconocido.

## Requisitos en tu PC
- Node.js 20 o más reciente (https://nodejs.org)
- Una cuenta gratuita de Expo (https://expo.dev)

## Generar el APK (se compila en la nube, no necesitas Android Studio)
```bash
cd kioku-app
npm install
npx eas-cli@latest login          # tu usuario y contraseña de Expo
npx eas-cli@latest build -p android --profile preview
```
Al terminar, EAS te da un enlace y un QR. Ábrelo en tu teléfono, descarga el APK e instálalo. Android te pedirá permitir instalar apps de origen desconocido.

> No funciona con Expo Go: Expo Go ya no da acceso completo a la galería en Android, así que se necesita el APK.

## Desarrollo con recarga en vivo (opcional)
```bash
npx eas-cli@latest build -p android --profile development   # instala este APK una vez
npx expo start                                              # luego abre la app y conéctala al servidor
```

## Estructura
- `App.tsx`: fuentes, permisos y cambio de pantallas
- `src/useGame.ts`: lógica del juego (cola al azar, decisiones, deshacer, XP, combo, papelera)
- `src/media.ts`: acceso a la galería (leer, tamaño, borrar)
- `src/store.ts`: guardado local (lo ya guardado, papelera, progreso)
- `src/game.ts`: reglas (niveles, rangos, logros)
- `src/screens/`: Revisar, Papelera, Perfil (logros y volver a revisar lo guardado), Fin de partida
- `src/components/`: tarjeta deslizable, reproductor de video, íconos

## Reglas del juego
- XP por decisión: 10 + combo (hasta +20)
- El combo sube si decides en menos de 3.5 s; si tardas más, se reinicia
- Nivel cada 300 XP; el rango cambia cada 2 niveles
- Racha: días seguidos jugando
- Nada se borra hasta que vacías la papelera, y Android pide confirmación
- En la papelera, toca un elemento para verlo en grande antes de devolverlo a la revisión
- El botón de compartir abre el menú de Android (WhatsApp, Drive, Instagram…); KIOKU no se conecta a ninguna cuenta
- Lo guardado no vuelve a salir, salvo que en Perfil elijas "Volver a revisar lo guardado"

# ✨ Magic Sandbox

> Arma tus magias pieza por pieza y pruébalas en una arena 3D contra el Dummy o el Rock monster, con teclado o táctil.

**[▶ Probar la demo](https://juliangdeveloper.github.io/magic-sandbox/)**

3D low-poly first-person combat sandbox. Build your skills piece by piece, lock the target, steal life, read stats, and create rocks and minions that fight for you.

Versión v0.2.0. Se muestra en el juego y viaja en el caché del service worker, el manifest y cada `?v=`.

<img src="assets/screenshot.png" alt="Magic Sandbox" width="640">

## Cómo jugar

- Muévete con WASD y mira con las flechas; en el celular usa el joystick izquierdo para caminar y el derecho para mirar.
- Pulsa L para fijar el objetivo y de nuevo para soltarlo; mientras está fijado, la cámara lo sigue y moverse a los lados lo rodea.
- Pulsa P para pausar: ahí están el editor de skills, la elección de enemigo y los ajustes.
- En el editor elige piezas por grupo (ataque, movimiento, control, propiedades, creación de masa), ajusta objetivo, tecla y botón táctil, y pruébala al cerrar.
- Crea rocas, muros y plataformas o invoca un minion que ataca al objetivo fijado; roba vida con dos piezas de Propiedades.

## Ejecutar

Cualquier servidor estático desde la raíz:

```
python3 -m http.server 8000
```

## Stack

Three.js y JavaScript vanilla, PWA. Sin dependencias de npm.

## Licencia

MIT

---

Más proyectos: https://juliangdeveloper.github.io/

Hecho con ❤️ y ✨

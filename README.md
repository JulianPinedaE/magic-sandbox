# ✨ Magic Sandbox

> Arma tus magias pieza por pieza y pruébalas en una arena 3D contra el Dummy o el Rock monster, con teclado o táctil.

**[▶ Probar la demo](https://juliangdeveloper.github.io/magic-sandbox/)**

Sandbox 3D de combate en primera persona. Cada acción es una skill con su tecla o botón táctil: caminar, correr, saltar, jab, cross, guardia, esquiva y magias combinables de 12 piezas (daño, proyectil, empuje, estados, movimiento, mejoras, control mental, ilusión, telequinesis, zonas, escudo y curación).

Versión v0.1.0. Se muestra en el juego y viaja en el caché del service worker, el manifest y cada `?v=`.

<img src="assets/screenshot.png" alt="Magic Sandbox" width="640">

## Cómo jugar

- Muévete con WASD y gira con las flechas; en el celular usa el joystick de la izquierda y los botones de la derecha.
- Pulsa P para pausar: ahí están el editor de skills, la elección de enemigo y los ajustes.
- En el editor cambia nombre, objetivo, elemento, enfriamiento, tecla y piezas de cada skill; al cerrar, se prueba sola en la arena.
- Las rocas de 5, 50 y 300 kg se pueden empujar, levantar y lanzar con telequinesis; el Dummy (80 kg) y el Rock monster (400 kg) son tus rivales.

## Ejecutar

Cualquier servidor estático desde la raíz:

```
python3 -m http.server 8000
```

## Stack

Three.js y JavaScript vanilla, PWA. Sin dependencias de npm.

---

Más proyectos: https://juliangdeveloper.github.io/

Hecho con ❤️ y ✨

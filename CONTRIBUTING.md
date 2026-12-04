# Trabajar juntos: Pablo y Daniel

`main` contiene lo revisado y apto para empaquetar. Cada tarea vive en una rama corta y se integra mediante un pull request. Ambos usan su propia cuenta GitHub; nunca se comparten tokens o contraseñas.

## Primera vez de Daniel

1. Aceptar la invitación de colaborador de **Pablomm12/4-44-active**.
2. Instalar Git, Python 3.10+, Node 20+ y PHP 8.2+; comprobar `git --version`, `python --version`, `node --version` y `php --version`.
3. Clonar el repositorio desde GitHub Desktop o la terminal. No usar el ZIP de GitHub como carpeta de desarrollo: no conserva la conexión con Git.
4. Seguir el inicio rápido del README. Las credenciales de WordPress se entregan por un canal privado; no hacen falta para clonar o revisar el diseño.

## Una tarea, de principio a fin

Ejemplo: cambiar un texto del manual.

```sh
git switch main
git pull --ff-only
git switch -c docs/mejorar-guia-productos
# Editar los archivos de la tarea.
python3 tools/check_project.py
git status
# Añadir solo los archivos que revisaste.
git add docs/GUIA-MANTENIMIENTO.md
git commit -m "docs: aclarar cómo publicar prendas"
git push -u origin docs/mejorar-guia-productos
gh pr create --base main --fill
```

En Windows, `python` puede sustituir a `python3`. También se puede abrir el PR desde el botón que muestra GitHub después del push.

En el PR indicar el problema, qué cambió, cómo probarlo y si necesita migración o instalación en WordPress. Para cambios visuales añadir capturas móvil/escritorio sin datos de clientes. La otra persona revisa; cuando CI esté verde y haya aprobación, integrar con **Squash and merge**. GitHub elimina la rama remota después del merge.

Después de integrar:

```sh
git switch main
git pull --ff-only
git branch -d docs/mejorar-guia-productos
```

## Formato del código

JavaScript y CSS se formatean con Prettier según `.prettierrc.json`. Antes del commit:

```sh
npx prettier@3.8.3 --write "web/js/**/*.js" "web/css/*.css"
```

PHP y Python se mantienen a mano: 4 espacios y una instrucción principal por línea. Separar en commits distintos los cambios de formato y los de comportamiento.

## Evitar pisarnos

- Crear una Issue por tarea y comentar quién la toma antes de empezar. Si necesitan tocar el mismo archivo, coordinar qué cambio entra primero.
- Nombres de ramas: `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- Antes de cambiar a otra tarea, guardar un commit o usar `git stash`. No hacer `pull` sobre cambios locales sin revisar.
- Si `pull --ff-only` falla, no usar `reset --hard` ni forzar push. Revisar el historial; para actualizar una rama de trabajo pueden incorporar `origin/main` mediante merge y resolver los conflictos entre ambos.
- No editar `dist/`: se reconstruye. Editar las fuentes y ejecutar el build.
- No publicar CSS/PHP directamente en WordPress sin conservar el mismo cambio en un PR. Si una urgencia obliga a hacerlo, recuperar el archivo y registrar el cambio inmediatamente.
- Editar productos, precios y contenido en WordPress no requiere commits. Esa información se conserva mediante backups de la instalación.

## Quién hace qué

| Cambio | Flujo |
| --- | --- |
| Texto de portada, producto o stock | WordPress con cuenta adecuada; comprobar como visitante |
| Código o diseño | Rama → PR → revisión → versión → despliegue manual |
| Manual o guion de video | Rama `docs/…` → PR; usar enlaces permanentes por versión para entregas |
| Error | Issue con pasos, resultado esperado y evidencia sanitizada |
| Credenciales, clientes o incidente de seguridad | Canal privado del equipo; no Issue pública |

## Revisar y publicar

Un PR requiere una aprobación y el check **Validación local** aprobado. Los administradores conservan una excepción para recuperación; usarla solo si la revisión está registrada por otro medio. Las credenciales y despliegues quedan fuera de Actions. Consultar [DESPLIEGUE.md](docs/DESPLIEGUE.md) antes de subir cualquier ZIP.

Cada versión publicada tiene etiqueta, notas y paquetes en Releases. El historial de `CHANGELOG.md` explica qué cambió; la evidencia debe indicar qué versión y qué entorno se comprobaron. No etiquetar como «probado en WordPress» un cambio que solo pasó CI.

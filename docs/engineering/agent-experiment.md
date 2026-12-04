# EXP-01. Skills, MCP y sesiones delegadas

El 4 de diciembre de 2026 se compararon cuatro formas de extraer tres campos de un issue sintético. La respuesta esperada era prioridad `P1`, estado bloqueado y dependencia `AUTO-05`. Cada campo exacto valía un punto. Todas las variantes usaron Codex CLI en WSL, GPT-6.2 Sol con esfuerzo bajo, sesiones efímeras de solo lectura y admisión sin aprobación interactiva.

| Variante | Turnos | Campos correctos | Tokens de entrada | En caché | Entrada fuera de caché | Salida |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lectura directa del archivo | 1 | 3/3 | 34.148 | 30.720 | 3.428 | 73 |
| Skill local `refine-issue` invocada explícitamente | 1 | 3/3 | 34.645 | 30.720 | 3.925 | 80 |
| Herramienta MCP de solo lectura | 1 | 3/3 | 51.192 | 47.488 | 3.704 | 84 |
| Sesión de análisis y sesión independiente de verificación | 2 | 3/3 | 68.102 | 60.928 | 7.174 | 129 |

La lectura directa y la variante con Skill recibieron el mismo archivo. La herramienta MCP sirvió su contenido desde un servidor local de prueba. En la variante delegada, la segunda sesión recibió la salida real de la primera y volvió a leer el original. La primera sesión obtuvo 3/3 y la segunda confirmó 3/3. Los totales de esa fila suman ambos turnos. La entrada fuera de caché resta los tokens en caché del total informado por Codex.

El primer intento MCP estableció la conexión y listó la herramienta. Codex bloqueó la llamada porque requería aprobación y la política era `never`. El servidor sintético declaró su operación inmutable con `readOnlyHint: true`. Con esa descripción y la misma política de aprobación, la traza confirmó una llamada y la respuesta obtuvo 3/3. La anotación describe esta herramienta sintética. Las capacidades de una integración real requieren su propia revisión.

La lectura directa usó menos tokens en esta extracción. La Skill agregó instrucciones reutilizables y el MCP agregó un adaptador de datos. Ninguno cambió la exactitud. La segunda sesión duplicó aproximadamente la entrada fuera de caché y aportó una comprobación independiente. Su valor debe medirse en tareas con errores o decisiones que el revisor pueda detectar.

Se probó un único issue y una muestra por variante exitosa. Los prompts variaron solo para indicar la modalidad, aunque la variante delegada incluye la transferencia del resultado. La caché varió entre turnos. Estos datos describen tokens observados, sin estimar precio ni rendimiento para otros issues. La variante delegada usó dos procesos CLI aislados. El resultado no mide la herramienta nativa de subagentes de Codex ni un conector MCP con credenciales.

import type { DocsContent } from './types'

export const es: DocsContent = {
  meta: {
    name: 'django-openrouter',
    tagline: 'OpenRouter para Django — modelos, perfiles, presupuestos y registros gestionados desde el admin',
    version: '0.8.0',
    github: 'https://github.com/svalench/django-openrouter',
    pypi: 'https://pypi.org/project/django-openrouter/',
  },
  nav: {
    searchPlaceholder: 'Buscar en la documentación…',
    searchEmpty: 'Sin resultados. Prueba con otra búsqueda.',
    onThisPage: 'En esta página',
    copied: 'Copiado',
    copy: 'Copiar',
    editGithub: 'GitHub',
    prev: 'Anterior',
    next: 'Siguiente',
    heroBadge: 'MIT · Python ≥ 3.11 · Django ≥ 4.2',
    heroCta: 'Empieza en 3 minutos',
    heroGithub: 'Repositorio',
    builtWith: 'Documentación de',
    license: 'Licencia MIT',
  },
  ui: {
    theme: 'Cambiar tema',
    language: 'Idioma',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
  },
  sections: [
    {
      id: 'intro',
      group: 'Primeros pasos',
      title: 'Introducción',
      lead: 'Una aplicación reutilizable de Django que convierte OpenRouter en un recurso gestionado: modelos, perfiles de uso, presupuestos y registros de peticiones viven en la base de datos y se configuran desde el admin — sin redespliegues.',
      blocks: [
        {
          type: 'p',
          text: 'Tu código de producto — traducción, chat, resúmenes — habla con OpenRouter a través de esta librería en lugar de claves e ids de modelo fijos en `settings.py`. Un operador elige los modelos activos, define límites diarios y mensuales y revisa el gasto directamente en el admin.',
        },
        { type: 'h3', text: '¿Por qué no settings.py?' },
        {
          type: 'p',
          text: 'Una línea como `OPENROUTER_MODEL = "anthropic/claude-3.5-sonnet"` en los settings implica un despliegue por cada cambio de modelo, ajuste de presupuesto o apagado de emergencia. `django-openrouter` guarda esa política de runtime en la base de datos, la cachea y comprueba los límites antes de cada petición.',
        },
        {
          type: 'list',
          items: [
            '**Catálogo de modelos en la base de datos.** `sync_models` descarga el catálogo de OpenRouter (`GET /api/v1/models` + `/endpoints`) con precios, latencia (p50 TTFT), throughput y tamaño de pesos.',
            '**Perfiles de uso.** Un slug estable (`chat`, `translation`) → una cadena ordenada de modelos, `max_tokens`, `temperature`, límites y presupuestos.',
            '**Límites antes de la petición.** Los límites diarios/mensuales de peticiones y los presupuestos en USD se comprueban antes de la llamada HTTP. El agotamiento es una excepción, no un fallback silencioso.',
            '**Streaming (SSE).** `stream()` / `astream()` entregan la respuesta en chunks; se activa con una sola casilla en los settings.',
            '**Cada llamada queda registrada.** Cada intento se escribe en la BD, un archivo JSONL o ClickHouse (backends enchufables) — junto con el username del usuario que la hizo.',
            '**Claves seguras.** La API key del admin se guarda cifrada (Fernet, derivada de `SECRET_KEY`) y es write-only: tras guardarla solo puede reemplazarse o borrarse.',
            '**Kill switch y paralelismo.** La casilla `enabled` detiene todas las llamadas al instante, y `max_parallel_requests` limita las peticiones HTTP simultáneas por proceso.',
          ],
        },
        { type: 'h3', text: 'Características' },
        {
          type: 'table',
          head: ['Característica', 'Estado'],
          rows: [
            ['Clientes síncrono y asíncrono', '`OpenRouterClient`, `AsyncOpenRouterClient`'],
            ['Fachadas de una línea', '`chat()`, `achat()`, `stream()`, `astream()`'],
            ['Cadenas de fallback de modelos', 'Ante 402 / 429 / 5xx, en el orden configurado'],
            ['Reintentos de errores de transporte', 'Configurable con `max_retries`'],
            ['Streaming (SSE)', '`stream()` / `astream()` / `chat(stream=True)`, desactivado por defecto'],
            ['Backends de logs', 'Base de datos (por defecto), archivo JSONL con rotación, ClickHouse'],
            ['Límite de paralelismo', '`max_parallel_requests`, 10 por defecto'],
            ['Admin en tu idioma', 'Catálogos de traducción para decenas de locales incluidos'],
            ['Tipado', 'El paquete incluye `py.typed`'],
          ],
        },
        {
          type: 'callout',
          kind: 'info',
          title: 'Compatibilidad',
          text: 'Python 3.11–3.13, Django 4.2, 5.0, 5.1, 5.2 y 6.0. Dependencias: `django>=4.2`, `httpx>=0.27`, `cryptography>=42`.',
        },
      ],
    },
    {
      id: 'quickstart',
      group: 'Primeros pasos',
      title: 'Inicio rápido',
      lead: 'De la instalación a la primera respuesta del modelo — cuatro pasos.',
      blocks: [
        {
          type: 'steps',
          items: [
            {
              title: 'Instala el paquete',
              text: 'Un solo comando desde PyPI: `pip install django-openrouter`.',
            },
            {
              title: 'Conecta la app y el middleware',
              text: 'Añade `django_openrouter` a `INSTALLED_APPS` y `django_openrouter.middleware.CurrentUserMiddleware` a `MIDDLEWARE`, luego ejecuta `python manage.py migrate`.',
            },
            {
              title: 'Configura en el admin',
              text: 'Abre **OpenRouter → OpenRouter settings**: pega tu API key (se cifrará) o deja el campo vacío y define `OPENROUTER_API_KEY` en el entorno.',
            },
            {
              title: 'Sincroniza el catálogo y crea un perfil',
              text: 'Ejecuta `python manage.py sync_models`, luego crea un **Usage profile** con el slug `chat`, añade modelos en orden de prioridad y, si quieres, márcalo como perfil por defecto.',
            },
          ],
        },
        { type: 'h3', text: '1. Instalación' },
        { type: 'code', lang: 'bash', title: 'terminal', code: `pip install django-openrouter` },
        { type: 'h3', text: '2. Conexión y migraciones' },
        {
          type: 'code',
          lang: 'python',
          title: 'settings.py',
          code: `INSTALLED_APPS = [
    ...,
    "django_openrouter",
]

MIDDLEWARE = [
    ...,
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django_openrouter.middleware.CurrentUserMiddleware",
    ...,
]`,
        },
        { type: 'code', lang: 'bash', title: 'terminal', code: `python manage.py migrate` },
        {
          type: 'p',
          text: '`CurrentUserMiddleware` va **después** de `AuthenticationMiddleware` y registra el username del usuario que hace la llamada en el log de peticiones. Sin él, todas las filas quedan marcadas como `anonymous`. Con un `StreamingHttpResponse` el username sigue asociado mientras se envía el cuerpo, así que `stream()` dentro de una vista en streaming se registra con el usuario correcto.',
        },
        { type: 'h3', text: '3. Configuración en Django admin' },
        {
          type: 'list',
          ordered: true,
          items: [
            'Abre **OpenRouter → OpenRouter settings**. Pega tu API key — se cifra y no vuelve a mostrarse — o deja el campo vacío y define `OPENROUTER_API_KEY` en el entorno.',
            'Ejecuta `python manage.py sync_models` para descargar el catálogo de modelos (`GET /api/v1/models`).',
            'Crea un **Usage profile** (slug `translation`, `chat`, …) y añade uno o varios modelos en orden de prioridad (el primero se prueba primero), además de límites y presupuestos.',
            'Marca el perfil como **default profile** si quieres llamar a `chat(messages=...)` sin nombre.',
          ],
        },
        {
          type: 'callout',
          kind: 'tip',
          title: 'Capturas de pantalla',
          text: 'Las cuatro secciones del admin — settings, catálogo, perfiles y log — están descritas con capturas en la sección «Admin».',
        },
        { type: 'h3', text: '4. Primera llamada' },
        {
          type: 'code',
          lang: 'python',
          title: 'views.py',
          code: `from django_openrouter import chat

result = chat(
    "translation",
    messages=[{"role": "user", "content": "Translate to French: hello"}],
)
print(result.content)
print(result.model_used, result.cost_usd, result.latency_ms)`,
        },
        {
          type: 'callout',
          kind: 'tip',
          title: 'Prueba sin guardar la clave',
          text: 'El catálogo puede sincronizarse con una clave de un solo uso: `python manage.py sync_models --api-key sk-or-...` — no se guardará en la base de datos.',
        },
      ],
    },
    {
      id: 'configuration',
      group: 'Guías',
      title: 'Configuración',
      lead: 'Orden de resolución de la API key, el diccionario settings.OPENROUTER y cómo funciona la caché de la configuración de runtime.',
      blocks: [
        { type: 'h3', text: 'De dónde sale la API key' },
        {
          type: 'p',
          text: 'Si el campo de la clave en el admin está vacío, la librería busca la clave en este orden:',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            '`settings.OPENROUTER["API_KEY"]`',
            '`settings.OPENROUTER_API_KEY` (setting de primer nivel)',
            'la variable de entorno `OPENROUTER_API_KEY`',
          ],
        },
        {
          type: 'callout',
          kind: 'info',
          text: 'Una clave guardada en el admin siempre tiene prioridad sobre las tres opciones anteriores. Se almacena cifrada (Fernet, derivada de `SECRET_KEY`) y no puede leerse tras guardarla.',
        },
        { type: 'h3', text: 'settings.OPENROUTER' },
        {
          type: 'table',
          head: ['Clave', 'Por defecto', 'Descripción'],
          rows: [
            ['`CACHE_TIMEOUT`', '`60`', 'Cuántos segundos se conserva la config de runtime en la caché de Django'],
            ['`CACHE_ALIAS`', '`"default"`', 'Alias de caché (`django.core.cache`)'],
            ['`CATALOG_CACHE_TIMEOUT`', '`600`', 'Cuántos segundos el admin evita resincronizar el catálogo de modelos'],
            ['`API_KEY`', 'sin definir', 'Clave de respaldo si el campo del admin está vacío'],
            ['`HTTP_REFERER`', 'sin definir', 'Cabecera `HTTP-Referer` (atribución de la app en OpenRouter)'],
            ['`X_TITLE`', 'sin definir', 'Cabecera `X-Title`'],
            ['`LOG_BACKENDS`', 'solo BD', 'Dónde se escriben los logs de peticiones — ver la sección «Backends de logs»'],
            ["`OTEL`", "`false`", "Spans. Sigue apagado aunque opentelemetry-api esté instalado"],
            ["`OTEL_CAPTURE_CONTENT`", "`false`", "Guarda en el span el prompt y la respuesta redactados"],
            ["`OTEL_CONTENT_REDACTOR`", "no definido", "Ruta punteada fn(text, *, kind) -> str"],
          ],
        },
        {
          type: 'code',
          lang: 'python',
          title: 'settings.py',
          code: `OPENROUTER = {
    "CACHE_TIMEOUT": 60,
    "CATALOG_CACHE_TIMEOUT": 600,
    "CACHE_ALIAS": "default",
    "HTTP_REFERER": "https://my-app.example",
    "X_TITLE": "My App",
}`,
        },
        {
          type: 'p',
          text: 'El `LocMemCache` de serie es suficiente. Redis o Memcached son opcionales: basta con apuntar `CACHE_ALIAS` hacia ellos.',
        },
        {
          type: 'callout',
          kind: 'info',
          title: 'Los ajustes viven en el admin, no en settings.py',
          text: 'El timeout, el número de reintentos, el kill switch, el streaming (`streaming_enabled`) y el límite de peticiones paralelas (`max_parallel_requests`) viven en **OpenRouter settings** del admin — detalles con captura en la sección «Admin».',
        },
        { type: 'h3', text: 'Cómo funciona la caché' },
        {
          type: 'p',
          text: 'El cliente no lee la base de datos directamente, sino una instantánea `RuntimeConfig` cacheada: settings, perfiles activos y sus modelos de fallback. Las señales `post_save` / `post_delete` de todos los modelos de la app invalidan la caché al instante — los cambios en el admin se aplican sin reiniciar, y `CACHE_TIMEOUT` es solo una red de seguridad.',
        },
        {
          type: 'callout',
          kind: 'warning',
          title: 'LocMemCache y múltiples procesos',
          text: 'Con `LocMemCache` cada proceso mantiene su propia copia de la caché: la invalidación solo ocurre en el proceso donde guardaste en el admin. Para despliegues multi-proceso usa Redis/Memcached vía `CACHE_ALIAS`.',
        },
      ],
    },
    {
      id: 'usage',
      group: 'Guías',
      title: 'Uso',
      lead: 'Las fachadas chat() / achat() / stream() / astream(), las clases de cliente, los overrides por llamada y la estructura del resultado.',
      blocks: [
        { type: 'h3', text: 'La fachada chat()' },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter import chat

result = chat(
    "translation",  # slug del perfil; None → default profile
    messages=[{"role": "user", "content": "Translate to French: hello"}],
)`,
        },
        { type: 'h3', text: 'Cliente síncrono' },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter import OpenRouterClient

client = OpenRouterClient("chat")
result = client.chat(messages=[{"role": "user", "content": "Hello"}])`,
        },
        { type: 'h3', text: 'Llamada asíncrona' },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter import achat, AsyncOpenRouterClient

result = await achat("chat", messages=[{"role": "user", "content": "Hello"}])

# o con la clase
client = AsyncOpenRouterClient("chat")
result = await client.chat(messages=[{"role": "user", "content": "Hello"}])`,
        },
        {
          type: 'p',
          text: 'El cliente asíncrono replica el síncrono: las operaciones ORM pasan por `sync_to_async` y el HTTP por `httpx.AsyncClient`.',
        },
        { type: 'h3', text: 'Streaming (SSE)' },
        {
          type: 'p',
          text: 'El streaming está desactivado por defecto. Activa **Streaming enabled** en **OpenRouter settings** y `stream()` / `astream()` entregarán la respuesta en chunks `ChatChunk`:',
        },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter import stream, astream

for chunk in stream("chat", messages=[{"role": "user", "content": "Hello"}]):
    print(chunk.delta, end="", flush=True)

# chunk final: done=True, chunk.result contiene el ChatResult completo

async for chunk in astream("chat", messages=[{"role": "user", "content": "Hello"}]):
    print(chunk.delta, end="", flush=True)`,
        },
        {
          type: 'p',
          text: '`chat(..., stream=True)` usa el mismo transporte SSE y devuelve el `ChatResult` completo. Un `chat()` normal siempre usa una respuesta JSON, incluso con el streaming activado. Llamar con el streaming desactivado lanza `ConfigurationError` antes de cualquier petición HTTP.',
        },
        {
          type: 'table',
          head: ['Campo de ChatChunk', 'Tipo', 'Descripción'],
          rows: [
            ['`delta`', '`str`', 'Texto del chunk actual'],
            ['`content`', '`str`', 'Texto acumulado hasta el momento'],
            ['`model_used`', '`str`', 'El modelo que produce la respuesta'],
            ['`done`', '`bool`', '`True` en el chunk final'],
            ['`result`', '`ChatResult | None`', 'Resultado completo en el chunk final'],
            ['`raw`', '`dict`', 'El evento SSE en bruto'],
          ],
        },
        {
          type: 'callout',
          kind: 'warning',
          title: 'Fallback y streaming',
          text: 'El fallback al siguiente modelo solo es posible antes de emitir el primer chunk. Si un modelo empieza a streamear y falla a mitad, el error se propaga al llamador: parte de la respuesta ya se ha enviado al cliente.',
        },
        { type: 'h3', text: 'Overrides por llamada' },
        {
          type: 'p',
          text: 'Cualquier `**overrides` se reenvía al cuerpo de la petición. `max_tokens` y `temperature` sobrescriben los valores del perfil, y `model` coloca temporalmente el modelo indicado al frente de la cadena:',
        },
        {
          type: 'code',
          lang: 'python',
          code: `result = chat(
    "chat",
    messages=[{"role": "user", "content": "Hello"}],
    temperature=0.2,
    max_tokens=512,
    model="openai/gpt-4o-mini",        # debe existir en el catálogo
    response_format={"type": "json_object"},  # cualquier parámetro de OpenRouter
)`,
        },
        { type: 'h3', text: 'Paralelismo' },
        {
          type: 'p',
          text: 'El campo **Max parallel requests** de los settings (por defecto `10`, `0` = sin límite) limita el número de peticiones HTTP simultáneas a OpenRouter en el proceso actual — tanto para `chat()` como para `stream()`, síncronas y asíncronas.',
        },
        { type: 'h3', text: 'Resultado: ChatResult' },
        {
          type: 'table',
          head: ['Campo', 'Tipo', 'Descripción'],
          rows: [
            ['`content`', '`str`', 'Texto de la respuesta (partes de texto unidas para contenido multipart)'],
            ['`prompt_tokens`', '`int`', 'Tokens del prompt según `usage`'],
            ['`completion_tokens`', '`int`', 'Tokens de la respuesta según `usage`'],
            ['`cost_usd`', '`Decimal`', 'Coste: según precios del catálogo, si no `usage.cost` de la API'],
            ['`catalog_cost_usd`', '`Decimal | None`', 'Coste según el catálogo — para conciliar con la facturación'],
            ['`model_used`', '`str`', 'El modelo que realmente respondió'],
            ['`latency_ms`', '`int`', 'Latencia del intento con éxito'],
            ['`raw`', '`dict`', 'Respuesta JSON en bruto de OpenRouter'],
          ],
        },
      ],
    },
    {
      id: 'pydantic-ai',
      group: 'Guías',
      title: 'Pydantic AI',
      lead: 'Adaptador opcional: un agente de Pydantic AI llama a OpenRouter a través de un perfil de uso. La cadena de modelos, los presupuestos, los límites, el kill switch y el registro siguen en django-openrouter.',
      blocks: [
        { type: 'callout', kind: 'info', text: "Tras actualizar a 0.8.0, ejecuta `python manage.py migrate django_openrouter`. Agrupa solicitudes con `agent_run` o `aagent_run` y configura límites por tarea en el panel de administración. `run_hooks()` cuenta las llamadas a herramientas. Usa `sync_models --embeddings` para cargar los modelos de embeddings." },
        {
          type: 'p',
          text: 'Instala el extra: `pip install "django-openrouter[pydantic-ai]"`. Instala `pydantic-ai-slim` 2.64+, no el metapaquete `pydantic-ai`. El adaptador no importa el SDK de OpenAI, así que el extra no trae `openai` y se resuelve junto a un proyecto fijado en `openai<2`. Importar `django_openrouter` no importa Pydantic AI. La clase es `django_openrouter.integrations.pydantic_ai.OpenRouterProfileModel`. Sin el extra ese import lanza `ImportError` e indica el comando de instalación.',
        },
        {
          type: 'p',
          text: 'Es un `Model` de Pydantic AI, no un `Provider`. Un provider solo entregaría un cliente HTTP, y Pydantic AI llamaría a OpenRouter por su cuenta: sin la cadena del perfil, la reserva de presupuesto, los límites, el kill switch, el registro ni `bound_username`. `OpenRouterProfileModel` arma el payload de chat completions y llama a `AsyncOpenRouterClient`. `Agent.run` y `Agent.run_sync` usan esos métodos async.',
        },
        { type: 'h3', text: 'Agente' },
        {
          type: 'code',
          lang: 'python',
          code: `from pydantic_ai import Agent

from django_openrouter.integrations.pydantic_ai import OpenRouterProfileModel

agent = Agent(OpenRouterProfileModel("chat"))
result = agent.run_sync("Hello")
print(result.output, result.usage.cost, result.response.model_name)`,
        },
        {
          type: 'p',
          text: '`profile` es el slug del perfil de uso. `None` usa el perfil de chat por defecto. Las capacidades de Pydantic AI van en `model_profile=`, porque aquí `profile` es el slug de Django. El id del modelo del agente sigue siendo `openrouter:<slug>`. `result.response.model_name` es el id del catálogo que respondió, después del fallback. `result.usage` trae tokens y `cost` en USD (`usage.cost` de la API si viene, si no la estimación del catálogo).',
        },
        {
          type: 'p',
          text: '`temperature` y `max_tokens` del agente quedan limitados por el perfil. Una temperature más baja se conserva. Si el agente no las envía, valen los defaults del perfil. `thinking` se envía como `reasoning` de OpenRouter (`False` pasa a `{"enabled": false}`, `"high"` a `{"enabled": true, "effort": "high"}`). `timeout` es el `request_timeout` de inactividad de esa llamada. Las imágenes de entrada (`ImageUrl`, `BinaryContent` de imagen) son partes `image_url`. Las imágenes que devuelve el modelo siguen en `ChatResult.images` y no se convierten en partes de imagen de Pydantic AI.',
        },
        {
          type: 'callout',
          kind: 'warning',
          title: 'Streaming',
          text: '`agent.run_stream` y `run_stream_sync` necesitan Streaming activado en los ajustes de OpenRouter. Los deltas de texto llegan con el SSE. Reasoning y tool calls se añaden desde el chunk final.',
        },
        {
          type: 'p',
          text: '`BudgetExceeded` y `RateLimitExceeded` llegan a quien llama. Se lanzan antes del HTTP y no cambian en silencio a otro modelo. El fallback HTTP se queda en la cadena del perfil (`402`, `408`, `429`, `5xx`).',
        },
        {
          type: 'p',
          text: '`Agent.run(conversation_id=...)` se guarda como `session_id` en el log y se envía en el cuerpo del chat, salvo que `bound_session()` ya esté activo. La sesión y el metadata de ese bloque prevalecen y también van en la petición. El adaptador no envía `trace_id`. Un span activo de OpenTelemetry — Django, Celery o `Agent(instrument=True)` — es el `trace_id` del log. Sin trazas, cada llamada al modelo tiene su propio id, compartido por los reintentos y fallbacks de esa llamada.',
        },
        { type: 'h3', text: 'Vista de Django' },
        {
          type: 'code',
          lang: 'python',
          title: 'views.py',
          code: `from django.http import JsonResponse
from django.views.decorators.http import require_POST
from pydantic_ai import Agent

from django_openrouter.exceptions import BudgetExceeded, RateLimitExceeded
from django_openrouter.integrations.pydantic_ai import OpenRouterProfileModel

agent = Agent(OpenRouterProfileModel("chat"))

@require_POST
def ask(request):
    try:
        result = agent.run_sync(request.POST["q"])
    except (BudgetExceeded, RateLimitExceeded) as exc:
        return JsonResponse({"error": str(exc)}, status=429)
    return JsonResponse(
        {
            "answer": result.output,
            "model": result.response.model_name,
            "cost_usd": str(result.usage.cost),
        }
    )`,
        },
        { type: 'h3', text: 'Tarea de Celery' },
        {
          type: 'p',
          text: 'Fuera de una petición, `bound_username` fija el nombre del registro. En HTTP ya lo hace `CurrentUserMiddleware`.',
        },
        {
          type: 'code',
          lang: 'python',
          title: 'tasks.py',
          code: `from celery import shared_task
from pydantic_ai import Agent

from django_openrouter.current_user import bound_username
from django_openrouter.integrations.pydantic_ai import OpenRouterProfileModel

agent = Agent(OpenRouterProfileModel("chat"))

@shared_task
def summarize(username: str, text: str) -> str:
    with bound_username(username):
        result = agent.run_sync(f"Summarize:\\n{text}")
    return result.output`,
        },
      ],
    },
    {
      id: 'transcription',
      group: 'Guías',
      title: 'Voz a texto',
      lead: 'transcribe() / atranscribe() envían audio del navegador o del servidor a OpenRouter POST /api/v1/audio/transcriptions. Los perfiles, los presupuestos y el registro de peticiones son la misma maquinaria que en el chat.',
      blocks: [
        {
          type: 'p',
          text: 'Los modelos de transcripción no están en el catálogo de chat habitual. `sync_models` también pide `GET /api/v1/models?output_modalities=transcription` y los guarda con modality `audio->transcription` y `output_modalities: ["transcription"]`. El sync del chat no cambia en lo demás: un modelo que desaparece de ambos catálogos se desactiva, y un modelo solo de transcripción no se desactiva solo porque falte en la lista de chat.',
        },
        { type: 'h3', text: 'Configurar un perfil de transcripción' },
        {
          type: 'p',
          text: 'En **Perfiles de uso** pon **Kind** en **Transcription**, elige solo modelos de transcripción (el autocompletado filtra por el campo de tipo) y, si hace falta, idioma, tamaño de subida y un tope de duración. En **OpenRouter settings** elige ese perfil como **Default transcription profile** si `transcribe()` debe funcionar sin slug. La API key, la base URL y el kill switch siguen en la misma fila de ajustes. No hay un singleton aparte para STT: los presupuestos y los logs ya viven en los perfiles, y una app puede separar el dictado de la transcripción de reuniones.',
        },
        {
          type: 'table',
          head: ['Campo del perfil', 'Función'],
          rows: [
            ['`kind`', '`chat` (por defecto) o `transcription`'],
            ['`language`', 'Pista ISO-639-1 (`en`, `ru`). Vacío = detección automática. Se ignora en el chat'],
            ['`max_audio_bytes`', 'Tope de subida. Vacío = 25 MiB'],
            ['`max_audio_seconds`', 'Segundos en el peor caso reservados para modelos con precio por segundo (Whisper: context length 0, el precio `prompt` es por segundo)'],
            ['`max_requests_*` / `budget_usd_*`', 'Los mismos límites diarios y mensuales que el chat. La reserva se concilia con `usage.cost`'],
          ],
        },
        {
          type: 'callout',
          kind: 'warning',
          title: 'Los presupuestos por duración necesitan max_audio_seconds',
          text: 'Un perfil de transcripción con presupuesto en USD y un modelo con precio por segundo lanza `ConfigurationError` hasta que se defina `max_audio_seconds`. Los modelos STT con precio por token (context length distinto de cero) reservan `context_length ×` el precio por token más alto, la misma idea que el chat.',
        },
        { type: 'h3', text: 'Llamar a transcribe()' },
        {
          type: 'code',
          lang: 'python',
          title: 'views.py',
          code: `from django.http import JsonResponse
from django.views.decorators.http import require_POST

from django_openrouter import transcribe
from django_openrouter.exceptions import (
    AudioTooLarge,
    BudgetExceeded,
    ConfigurationError,
    OpenRouterDisabled,
    UnsupportedAudioFormat,
)

@require_POST
def dictate(request):
    blob = request.FILES["audio"]
    try:
        result = transcribe(
            blob,
            filename=blob.name,
            content_type=blob.content_type,
            profile="dictation",  # o None → perfil de transcripción por defecto
            language="ru",
        )
    except OpenRouterDisabled:
        return JsonResponse({"error": "disabled"}, status=503)
    except (UnsupportedAudioFormat, AudioTooLarge, ConfigurationError) as exc:
        return JsonResponse({"error": str(exc)}, status=400)
    except BudgetExceeded:
        return JsonResponse({"error": "budget"}, status=429)
    return JsonResponse(
        {
            "text": result.text,
            "model": result.model_used,
            "cost_usd": str(result.cost_usd),
            "seconds": None if result.duration_seconds is None else str(result.duration_seconds),
        }
    )`,
        },
        {
          type: 'p',
          text: 'La librería no depende de ffmpeg. Envía un contenedor que OpenRouter acepte: webm, ogg, mp3, wav, m4a, flac o aac. Un blob de `MediaRecorder` del navegador (`audio/webm;codecs=opus`) vale. Para transcodificar antes, define `OPENROUTER["AUDIO_PREPARE"]` como un dotted path. El callable recibe `(data, *, filename, content_type)` y debe devolver `(bytes, filename, content_type)`.',
        },
        {
          type: 'code',
          lang: 'javascript',
          title: 'browser',
          code: `const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
const chunks = [];
recorder.ondataavailable = (event) => {
  if (event.data.size) chunks.push(event.data);
};
recorder.onstop = async () => {
  const blob = new Blob(chunks, { type: recorder.mimeType });
  const body = new FormData();
  body.append("audio", blob, "dictation.webm");
  const response = await fetch("/dictate/", {
    method: "POST",
    body,
    headers: { "X-CSRFToken": csrfToken },
  });
  const payload = await response.json();
  console.log(payload.text);
};
recorder.start();`,
        },
        {
          type: 'p',
          text: '`atranscribe()` y `OpenRouterClient.transcribe` / `AsyncOpenRouterClient.transcribe` son la misma llamada. `model=` solo puede reordenar un modelo que ya esté en ese perfil. `prompt=` se reenvía en el cuerpo JSON; OpenRouter ignora hoy un prompt de nivel superior en la API multipart, así que trátalo como texto de pista opcional y no como un sesgo garantizado. `TranscriptionResult` trae `text`, recuentos de tokens, `duration_seconds`, `cost_usd`, `catalog_cost_usd`, `model_used`, `latency_ms` y `raw`.',
        },
      ],
    },
    {
      id: 'models',
      group: 'Guías',
      title: 'Catálogo de modelos',
      lead: 'Cómo sync_models llena el catálogo y qué guarda OpenRouterModel.',
      blocks: [
        { type: 'h3', text: 'El comando sync_models' },
        { type: 'code', lang: 'bash', title: 'terminal', code: `python manage.py sync_models
python manage.py sync_models --api-key sk-or-...  # clave de un solo uso, no se guarda` },
        {
          type: 'p',
          text: 'El comando hace upsert del catálogo de chat (`GET /api/v1/models`) y del catálogo de transcripción (`GET /api/v1/models?output_modalities=transcription`), y luego enriquece ambos con métricas de `/endpoints` — latencia p50 y throughput. Nunca borra nada: los modelos que desaparecen de ambas listas reciben `is_active=False`. Los perfiles que referencian ese modelo no se rompen: las llamadas simplemente empiezan a fallar con `ModelDisabled` hasta que cambies el perfil.',
        },
        { type: 'h3', text: 'Campos del modelo' },
        {
          type: 'table',
          head: ['Campo', 'Descripción'],
          rows: [
            ['`model_id`', 'Identificador de OpenRouter, p. ej. `anthropic/claude-3.5-sonnet`'],
            ['`name`', 'Nombre legible'],
            ['`context_length`', 'Tamaño del contexto en tokens'],
            ['`pricing`', 'JSON con precios por token: `prompt`, `completion`, opcional `request`/`image`'],
            ['`prompt_price` / `completion_price`', 'Precios por token en decimal — para ordenar y filtrar en el admin'],
            ['`latency_ms`', 'p50 TTFT del mejor endpoint, en milisegundos'],
            ['`throughput`', 'p50 throughput del mejor endpoint, tokens/s'],
            ['`parameter_count`', 'Número aproximado de pesos (70B → 70000000000), para ordenar'],
            ['`parameter_label`', 'Tamaño para mostrar con unidad: `70B`, `340M`, `8x7B`'],
            ['`supported_parameters`', 'Lista de parámetros soportados'],
            ['`modality`', 'Modalidad, p. ej. `text->text` o `audio->transcription`'],
            ['`output_modalities`', 'Lista del catálogo, p. ej. `["text"]` o `["transcription"]`'],
            ['`is_active`', 'Si el modelo puede elegirse en los perfiles'],
            ['`last_synced_at`', 'Cuándo lo vio la sincronización por última vez'],
            ['`is_free` (property)', '`True` si los precios `prompt`/`completion`/`request` son cero'],
          ],
        },
        {
          type: 'callout',
          kind: 'tip',
          title: 'Solo modelos gratuitos',
          text: 'El flag de perfil `only_free_models` permite solo modelos con precio cero en el catálogo — útil para entornos de desarrollo y demos. Se aplica tanto al modelo principal como a cada fallback.',
        },
      ],
    },
    {
      id: 'limits',
      group: 'Guías',
      title: 'Límites, presupuestos y fallback',
      lead: 'Qué se comprueba antes de la petición, qué ocurre ante errores de OpenRouter y cuándo entra el fallback.',
      blocks: [
        { type: 'h3', text: 'Límites del perfil' },
        {
          type: 'p',
          text: 'El gasto se calcula desde `RequestLog` para el día y el mes naturales actuales (en el `TIME_ZONE` activo). Un campo de límite vacío (`null`) significa «sin límite».',
        },
        {
          type: 'table',
          head: ['Campo del perfil', 'Qué limita', 'Excepción'],
          rows: [
            ['`max_requests_per_day`', 'Número de peticiones al día', '`RateLimitExceeded`'],
            ['`max_requests_per_month`', 'Número de peticiones al mes', '`RateLimitExceeded`'],
            ['`budget_usd_per_day`', 'Suma de `cost_usd` al día', '`BudgetExceeded`'],
            ['`budget_usd_per_month`', 'Suma de `cost_usd` al mes', '`BudgetExceeded`'],
          ],
        },
        {
          type: 'p',
          text: 'Antes de cada intento HTTP, una transacción bloquea la fila del perfil y reserva una petición más el coste en el peor caso: la ventana de contexto completa al mayor precio por token (`prompt`, `completion`, `input_cache_read`, `input_cache_write`, `internal_reasoning`), más `request` / `web_search` e `image` × el número de partes `image_url`. Las llamadas correctas ajustan la reserva al uso real; las fallidas, interrumpidas o canceladas (`499`) la conservan hasta revisar la facturación. Un modelo con presupuesto necesita precios válidos, context length y salida de texto (`text+image->text` sirve); otros precios no nulos como `audio` se rechazan. Los reintentos fallidos con error HTTP no cuentan para el límite de peticiones.',
        },
        {
          type: 'p',
          text: 'Las reservas que deja un worker caído se liberan desde cron (estado `499`, coste `0`); las de respuestas sin `usage` se conservan:',
        },
        { type: 'code', lang: 'bash', title: 'terminal', code: `python manage.py release_stale_reservations --minutes 60 [--dry-run]` },
        {
          type: 'callout',
          kind: 'warning',
          title: 'Los límites requieren DatabaseBackend',
          text: 'Los agregados se calculan sobre la tabla `RequestLog`, así que `DatabaseBackend` debe permanecer en `LOG_BACKENDS` (es el valor por defecto). Si lo quitas, `check_limits()` no ve el gasto y los límites dejan de funcionar.',
        },
        {
          type: 'callout',
          kind: 'danger',
          title: 'Sin rodeos silenciosos',
          text: 'Agotar un límite o un presupuesto es una excepción (`BudgetExceeded` / `RateLimitExceeded`) lanzada antes de la llamada HTTP. La librería **no** cambia a otro modelo para colar la petición.',
        },
        { type: 'h3', text: 'Cadena de fallback' },
        {
          type: 'p',
          text: 'Los modelos de fallback solo entran cuando el propio OpenRouter devuelve `402`, `429` o `5xx`. El orden lo define el campo `order` en el admin; los duplicados de la cadena se descartan. Los modelos prohibidos por las reglas del perfil (inactivos, o de pago con `only_free_models`) se omiten.',
        },
        {
          type: 'list',
          items: [
            '**Errores de transporte y 5xx** — se reintentan hasta `max_retries` veces en el mismo modelo, luego fallback.',
            '**429 / 408** — reintento en el mismo modelo (respetando `Retry-After`) y luego el siguiente modelo de la cadena.',
            '**402** (créditos de la cuenta agotados) — solo se prueban los modelos gratuitos restantes de la cadena.',
            '**Otros 4xx** (p. ej. 400) — se lanzan de inmediato, sin fallback: la petición probablemente es inválida para todos los modelos.',
            '**Cada intento** — incluidos los fallidos — se escribe en el log.',
          ],
        },
        { type: 'h3', text: 'Kill switch global' },
        {
          type: 'p',
          text: 'La casilla `enabled` de **OpenRouter settings** lo detiene todo al instante: cualquier llamada a `chat()` lanza `OpenRouterDisabled` antes incluso de comprobar los límites. Útil para incidentes y paradas planificadas.',
        },
      ],
    },
    {
      id: 'logging',
      group: 'Guías',
      title: 'Backends de logs',
      lead: 'Cada llamada HTTP se escribe en todos los backends de OPENROUTER["LOG_BACKENDS"]: la base de datos del proyecto, un archivo JSONL, ClickHouse — o tu propia clase.',
      blocks: [
        {
          type: 'p',
          text: 'Cada entrada de la lista es un dotted path a una clase (configuración por defecto) o un diccionario con la clave `BACKEND` y parámetros. Si `LOG_BACKENDS` no está definido, los logs se escriben solo en la base de datos del proyecto (`RequestLog`).',
        },
        {
          type: 'code',
          lang: 'python',
          title: 'settings.py',
          code: `OPENROUTER = {
    "LOG_BACKENDS": [
        # 1. Project database (default): writes RequestLog rows.
        "django_openrouter.log_backends.DatabaseBackend",
        # 2. JSON Lines file with size-based rotation.
        {
            "BACKEND": "django_openrouter.log_backends.FileBackend",
            "PATH": "/var/log/myapp/openrouter-requests.jsonl",
            "MAX_BYTES": 10 * 1024 * 1024,  # rotate at 10 MB
            "BACKUP_COUNT": 5,
        },
        # 3. ClickHouse over its HTTP interface (uses httpx, no extra deps).
        {
            "BACKEND": "django_openrouter.log_backends.ClickHouseBackend",
            "URL": "http://localhost:8123",
            "DATABASE": "analytics",
            "TABLE": "openrouter_request_log",
            "USERNAME": "logger",
            "PASSWORD": "secret",
        },
    ],
}`,
        },
        { type: 'h3', text: 'DatabaseBackend (por defecto)' },
        {
          type: 'p',
          text: 'Escribe filas en el modelo `RequestLog`. Los límites y presupuestos diarios/mensuales se agregan desde esta tabla — mantén este backend activado si usas límites: sin él, `check_limits()` no ve el gasto.',
        },
        { type: 'h3', text: 'FileBackend' },
        {
          type: 'p',
          text: 'JSON Lines a un archivo con rotación por tamaño (`RotatingFileHandler`): una línea = un objeto JSON con los campos `created_at`, `profile`, `model`, `status_code`, `error_message`, `prompt_tokens`, `completion_tokens`, `cost_usd`, `latency_ms`, `username`, `trace_id`, `session_id`, `metadata`.',
        },
        { type: 'h3', text: 'ClickHouseBackend' },
        {
          type: 'p',
          text: 'Inserta `FORMAT JSONEachRow` a través de la interfaz HTTP de ClickHouse. Sin dependencias extra — usa el mismo `httpx`. Los nombres de base de datos y tabla se validan como identificadores para evitar inyecciones. La tabla se crea así:',
        },
        {
          type: 'code',
          lang: 'bash',
          title: 'clickhouse',
          code: `CREATE TABLE analytics.openrouter_request_log
(
    created_at DateTime,
    profile String,
    model String,
    status_code UInt16,
    error_message String,
    prompt_tokens UInt32,
    completion_tokens UInt32,
    cost_usd Decimal(20, 10),
    latency_ms UInt32,
    username String,
    trace_id String,
    session_id String,
    metadata String
)
ENGINE = MergeTree
ORDER BY (created_at, profile);`,
        },
        {
          type: 'callout',
          kind: 'info',
          title: 'Best-effort',
          text: 'Todos los backends configurados reciben cada registro, y un fallo de backend (disco lleno, ClickHouse inalcanzable) nunca rompe `chat()` — el error se registra en el logger `django_openrouter`.',
        },
        { type: 'h3', text: 'Quién hizo la petición' },
        {
          type: 'p',
          text: 'Cada registro lleva el username del usuario de Django que hizo la llamada. Lo aporta `django_openrouter.middleware.CurrentUserMiddleware` (después de `AuthenticationMiddleware`). Las llamadas sin usuario o fuera de una petición HTTP se registran como `anonymous`. En Celery y management commands define el nombre manualmente:',
        },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter.current_user import bound_username

with bound_username("worker"):
    chat("chat", messages=[...])`,
        },
        { type: 'h3', text: 'Backend personalizado' },
        {
          type: 'p',
          text: 'Hereda de `django_openrouter.log_backends.LogBackend`, implementa `write()` (y opcionalmente `awrite()`) y añade el dotted path de la clase a `LOG_BACKENDS`.',
        },
      ],
    },
    {
      id: 'tracing',
      group: "Guías",
      title: "Trazas y grupos de logs",
      lead: "Spans opcionales de OpenTelemetry y trace_id, session_id y metadata en cada log.",
      blocks: [
        {
          type: "p",
          text: "pip install django-openrouter[otel] instala solo opentelemetry-api. El SDK y el exportador los elige el proyecto. Sin el paquete no hay imports. Los spans siguen apagados hasta que OPENROUTER['OTEL'] es true.",
        },
        {
          type: "h3",
          text: "Spans",
        },
        {
          type: "p",
          text: "Una span padre por chat, stream, transcribe y generate_image (y sus variantes async). generate_image no abre otra span chat. Cada intento HTTP, reintento o fallback, es una span hija. El stream mide el tiempo hasta el primer token y mantiene la span hasta cerrar el generador. BudgetExceeded, RateLimitExceeded, timeouts y un stream cortado (499) marcan error.",
        },
        {
          type: "h3",
          text: "trace_id / session_id",
        },
        {
          type: "p",
          text: "RequestLog tiene trace_id y session_id indexados y anulables, y metadata JSON anulable. Los reintentos comparten trace_id: el id de OpenTelemetry si hay span, si no uno generado. session_id y metadata del chat siguen enviándose a OpenRouter. trace= son atributos locales. La transcripción los guarda y no los pone en el JSON de audio. En el admin hay filtro, búsqueda y enlaces a todas las llamadas de la sesión o de la traza. metadata es de solo lectura.",
        },
        {
          type: "code",
          lang: "python",
          title: "bound_session",
          code: "from django_openrouter import chat\nfrom django_openrouter.current_user import bound_session\n\nwith bound_session(\"ticket-42\", metadata={\"feature\": \"support\"}):\n    chat(\"chat\", messages=[{\"role\": \"user\", \"content\": \"Hi\"}])\n\nchat(\n    \"chat\",\n    messages=[{\"role\": \"user\", \"content\": \"Hi\"}],\n    session_id=\"other\",\n    metadata={\"feature\": \"billing\"},\n    trace={\"feature.flag\": \"beta\"},\n)",
        },
        {
          type: "p",
          text: 'Los argumentos de la llamada sustituyen a `bound_session` solo en esa llamada. Las claves de `metadata` de la llamada reemplazan las del bloque. El texto del prompt y de la respuesta se escribe en el span solo si `OTEL_CAPTURE_CONTENT` es true.',
        },
        {
          type: "h3",
          text: "Logfire, Langfuse, Jaeger, Tempo",
        },
        {
          type: "code",
          lang: "python",
          title: "OTLP",
          code: "pip install \"django-openrouter[otel]\" opentelemetry-sdk opentelemetry-exporter-otlp\n\n# Logfire: logfire.configure() sets the TracerProvider.\n# Langfuse via OTLP:\n#   OTEL_EXPORTER_OTLP_ENDPOINT=https://cloud.langfuse.com/api/public/otel\n#   OTEL_EXPORTER_OTLP_HEADERS=Authorization=Basic <base64 public:secret>\n# Jaeger or Grafana Tempo (OTLP/HTTP):\n#   OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318\n\nfrom opentelemetry import trace\nfrom opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter\nfrom opentelemetry.sdk.trace import TracerProvider\nfrom opentelemetry.sdk.trace.export import BatchSpanProcessor\n\nprovider = TracerProvider()\nprovider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter()))\ntrace.set_tracer_provider(provider)",
        },
      ],
    },
    {
      id: 'admin',
      group: 'Guías',
      title: 'El admin',
      lead: 'Toda la política de runtime vive en el Django admin: settings, catálogo de modelos, perfiles de uso, log de peticiones y un panel de gasto.',
      blocks: [
        {
          type: 'table',
          head: ['Sección', 'Qué hace'],
          rows: [
            ['**OpenRouter settings**', 'Kill switch, API key cifrada, streaming, timeouts'],
            ['**OpenRouter models**', 'El catálogo de OpenRouter: precio, latencia, throughput'],
            ['**Usage profiles**', 'Cadena de modelos, límites, presupuestos, estadísticas de gasto'],
            ['**Request logs**', 'Tokens, coste y latencia de cada llamada (solo lectura)'],
            ['**Usage dashboard**', 'Gasto, tasa de error, latencia y tokens frente a los presupuestos del perfil'],
          ],
        },
        { type: 'h3', text: 'OpenRouter settings' },
        {
          type: 'p',
          text: 'Un singleton: la lista redirige a la única fila y no puede borrarse. Aquí se reúnen todos los ajustes globales de la integración:',
        },
        {
          type: 'list',
          items: [
            '**Enabled** — el kill switch global. Desactivado → cada `chat()` / `stream()` lanza `OpenRouterDisabled`.',
            '**API key** — write-only, cifrada con Fernet derivada de `SECRET_KEY`. Un campo vacío conserva la clave actual; un valor nuevo la reemplaza; la casilla **Clear stored API key** borra la clave de la base de datos — entonces se usa `OPENROUTER_API_KEY` / `settings.OPENROUTER["API_KEY"]`.',
            '**Base URL** — la raíz de la API de OpenRouter (`https://openrouter.ai/api/v1`).',
            '**Default profile** — el perfil usado cuando `chat(messages=...)` se llama sin nombre.',
            '**Request timeout** / **Max retries** — timeout HTTP y número de reintentos ante errores de transporte/5xx antes de pasar al siguiente modelo de la cadena.',
            '**Streaming enabled** — permite SSE vía `stream()` / `astream()` y `chat(stream=True)`. Desactivado por defecto.',
            '**Max parallel requests** — tope de llamadas HTTP simultáneas en este proceso (`0` = sin límite).',
          ],
        },
        {
          type: 'image',
          src: 'admin-settings.png',
          alt: 'Django admin — OpenRouter settings: enabled, estado de la clave, base url, default profile, timeout, reintentos, streaming, límite de paralelismo',
          caption: 'OpenRouter settings: kill switch, API key write-only, perfil por defecto, timeouts, streaming y límite de paralelismo.',
        },
        { type: 'h3', text: 'OpenRouter models' },
        {
          type: 'p',
          text: 'El catálogo de `GET /api/v1/models` más las métricas de `/endpoints` (latencia y throughput). Las filas no pueden añadirse ni borrarse a mano, y la ficha del modelo es de solo lectura.',
        },
        {
          type: 'list',
          items: [
            '**Columnas:** nombre, `latency_ms` (p50 TTFT), throughput (tokens/s), precios prompt/completion por 1M de tokens, tamaño de pesos (`70B` / `8x7B`), `is_active`. Ordenación con clic en la columna — los valores vacíos siempre al final.',
            '**Filtros:** actividad, modalidad, precio (free / < $1 / $1–10 / ≥ $10 por 1M), velocidad (< 400 ms / 400–1200 / ≥ 1200).',
            '**Sync catalog with OpenRouter** (acción) — upsert del catálogo; los modelos desaparecidos reciben `is_active=False`.',
            '**Assign to usage profile…** (acción) — añade los modelos seleccionados al final de la cadena de un perfil; duplicados, inactivos y de pago (con `only_free_models`) se omiten con un informe.',
          ],
        },
        {
          type: 'callout',
          kind: 'info',
          text: 'Al abrir la lista por primera vez se actualiza desde la API y luego se sirve desde la base de datos durante 10 minutos (`CATALOG_CACHE_TIMEOUT`). La misma sincronización desde la consola: `python manage.py sync_models`.',
        },
        {
          type: 'image',
          src: 'admin-models.png',
          alt: 'Django admin — catálogo de modelos de OpenRouter: nombre, latency, throughput, precio por 1M, tamaño de pesos, actividad; filtros a la derecha',
          caption: 'Catálogo de modelos: ordenación por precio/latencia, filtros por precio y velocidad, acciones de sync y assign to profile.',
        },
        { type: 'h3', text: 'Usage profiles' },
        {
          type: 'p',
          text: 'Un perfil es el slug que pasa tu código (`chat`, `translation`, …) más una lista ordenada de modelos: el primero se prueba primero, el resto hace fallback ante `402` / `429` / `5xx`. Los límites agotados lanzan una excepción en lugar de cambiar de modelo en silencio.',
        },
        {
          type: 'list',
          items: [
            '**Lista de perfiles:** nombre, modelo principal, actividad, only-free, límites diarios de peticiones/presupuesto y agregados del log — número de peticiones, latencia media y total, coste medio y total (un GROUP BY por página).',
            '**Formulario:** `max_tokens`, `temperature` (0–2), límites diarios/mensuales de peticiones y USD (vacío = sin límite), **only free models**, **is active**.',
            '**Inline Models (priority order):** autocompletado sobre el catálogo — la etiqueta muestra precio y latencia, y aplican los mismos filtros de precio/velocidad que en el catálogo. El orden se renormaliza al guardar, y el primer modelo de la cadena se sincroniza con el campo `model`.',
          ],
        },
        {
          type: 'image',
          src: 'admin-profiles.png',
          alt: 'Django admin — lista de perfiles de uso con agregados de peticiones, latencia y coste',
          caption: 'Perfiles de uso: cadena de modelos, límites y agregados de gasto directamente en la lista.',
        },
        { type: 'h3', text: 'Request logs' },
        {
          type: 'p',
          text: 'Un log de solo lectura. Cada intento HTTP (incluidos fallbacks y errores) se convierte en una fila cuando `DatabaseBackend` está activado (por defecto). Los límites diarios y mensuales se agregan desde esta tabla.',
        },
        {
          type: 'list',
          items: [
            '**Columnas:** hora, username, perfil, modelo, estado HTTP, tokens prompt/completion, coste, latencia.',
            '**Resumen sobre la tabla:** número de peticiones y total en USD del filtro actual. Filtros: perfil, estado, fecha; búsqueda por texto de error y username.',
            '**Username** lo aporta `CurrentUserMiddleware`; sin él las filas quedan como `anonymous`. En Celery y management commands — `bound_username("worker")` (ver «Backends de logs»).',
            '**Permisos:** el permiso independiente `view_usage_logs` permite dar a soporte acceso al gasto sin acceso a los settings.',
          ],
        },
        {
          type: 'image',
          src: 'admin-logs.png',
          alt: 'Django admin — log de peticiones: hora, username, perfil, modelo, estado, tokens, coste, latencia; resumen arriba',
          caption: 'Log de peticiones: cada intento con tokens, coste y latencia, con el resumen del filtro sobre la tabla.',
        },
        { type: 'h3', text: 'Panel de gasto' },
        {
          type: 'p',
          text: 'El staff con `view_usage_logs` (y los superusuarios) abre **Usage dashboard** desde el índice de OpenRouter o desde el resumen del log. La vista va en `RequestLogAdmin.get_urls`, envuelta en `admin_view`, así que un `AdminSite` propio que registre `RequestLog` sirve la misma página. En el admin por defecto la ruta es `/admin/django_openrouter/requestlog/dashboard/`.',
        },
        {
          type: 'list',
          items: [
            '**Ventana.** Día agrupa por hora (máximo 7 días). Mes agrupa por día (máximo 366 días). Filtros de perfil y modelo.',
            '**Gráficos.** Chart.js incluido (MIT, sin build, sin CDN, sin script inline). Los datos van en `json_script`: coste, peticiones, tasa de error, latencia y tokens media/p95, en total y por perfil y modelo. El color de cada serie es estable y sigue el tema claro y oscuro del admin. Las tarjetas comparan la ventana con el periodo anterior de la misma duración. Cuenta como error todo lo que no sea 200–299, incluidos 402, 429, 499, 5xx y el estado 0.',
            '**Presupuestos.** Día y mes naturales frente a los límites de peticiones y USD, con el porcentaje usado. El p95 se calcula en Python sobre como mucho 20.000 filas recientes.',
          ],
        },
        {
          type: 'image',
          src: 'admin-dashboard.png',
          alt: 'Django admin — panel de gasto: filtros, coste, peticiones, tasa de error, latencia, tokens y presupuestos',
          caption: 'Panel de gasto: coste, errores y latencia del día o mes elegido, junto al presupuesto de cada perfil.',
        },
        {
          type: 'image',
          src: 'admin-dashboard-dark.png',
          alt: 'Django admin — panel de gasto en tema oscuro: filtros, coste, peticiones, tasa de error, latencia, tokens y presupuestos',
          caption: 'Tema oscuro: los mismos gráficos siguen el interruptor de tema de Django admin.',
        },
        { type: 'h3', text: 'Protección de la API key' },
        {
          type: 'list',
          items: [
            '**Cifrado.** El campo `api_key` es un `EncryptedTextField`: Fernet, clave derivada de `SECRET_KEY`.',
            '**Write-only.** Tras guardarla, el valor no puede verse — solo reemplazarse o borrarse.',
            '**Alternativa sin base de datos.** La clave puede vivir solo en el entorno (`OPENROUTER_API_KEY`), dejando el campo del admin vacío.',
          ],
        },
        {
          type: 'callout',
          kind: 'danger',
          title: 'Rotación de SECRET_KEY',
          text: 'La clave Fernet se deriva de `SECRET_KEY`. Al cambiar `SECRET_KEY`, las API keys guardadas en la base de datos se vuelven ilegibles — habrá que introducirlas de nuevo.',
        },
        { type: 'h3', text: 'Validaciones' },
        {
          type: 'list',
          items: [
            '`temperature` — solo en el rango 0…2.',
            'Los modelos principal y de fallback deben estar activos.',
            'Con `only_free_models`, todos los modelos del perfil deben ser gratuitos.',
            'El par `(profile, model)` de la cadena de fallback es único.',
          ],
        },
      ],
    },
    {
      id: 'api',
      group: 'Referencia',
      title: 'Referencia de la API',
      lead: 'Imports públicos de django_openrouter: fachadas, clientes, el resultado y las excepciones.',
      blocks: [
        { type: 'h3', text: 'chat() / achat()' },
        {
          type: 'code',
          lang: 'python',
          title: 'django_openrouter',
          code: `def chat(
    profile_name: str | None = None,
    messages: Sequence[Mapping[str, Any]] | None = None,
    **overrides: Any,
) -> ChatResult: ...

async def achat(
    profile_name: str | None = None,
    messages: Sequence[Mapping[str, Any]] | None = None,
    **overrides: Any,
) -> ChatResult: ...

def stream(
    profile_name: str | None = None,
    messages: Sequence[Mapping[str, Any]] | None = None,
    **overrides: Any,
) -> Iterator[ChatChunk]: ...

async def astream(
    profile_name: str | None = None,
    messages: Sequence[Mapping[str, Any]] | None = None,
    **overrides: Any,
) -> AsyncIterator[ChatChunk]: ...

def transcribe(
    audio: bytes | BinaryIO,
    *,
    filename: str | None = None,
    content_type: str | None = None,
    profile: str | None = None,
    model: str | None = None,
    language: str | None = None,
    prompt: str | None = None,
) -> TranscriptionResult: ...

async def atranscribe(
    audio: bytes | BinaryIO,
    *,
    filename: str | None = None,
    content_type: str | None = None,
    profile: str | None = None,
    model: str | None = None,
    language: str | None = None,
    prompt: str | None = None,
) -> TranscriptionResult: ...`,
        },
        {
          type: 'p',
          text: '`profile_name=None` usa el perfil por defecto de los settings. Llamar sin `messages` es un `TypeError`. Si el perfil no existe o está inactivo — `ConfigurationError`.',
        },
        { type: 'h3', text: 'OpenRouterClient / AsyncOpenRouterClient' },
        {
          type: 'code',
          lang: 'python',
          code: `class OpenRouterClient:
    def __init__(self, profile_name: str | None = None) -> None: ...
    def chat(self, messages: ChatMessages, **overrides: Any) -> ChatResult: ...
    def stream(self, messages: ChatMessages, **overrides: Any) -> Iterator[ChatChunk]: ...

class AsyncOpenRouterClient:
    def __init__(self, profile_name: str | None = None) -> None: ...
    async def chat(self, messages: ChatMessages, **overrides: Any) -> ChatResult: ...
    def stream(self, messages: ChatMessages, **overrides: Any) -> AsyncIterator[ChatChunk]: ...`,
        },
        { type: 'h3', text: 'ChatResult' },
        {
          type: 'code',
          lang: 'python',
          code: `@dataclass(frozen=True)
class ChatResult:
    content: str
    prompt_tokens: int
    completion_tokens: int
    cost_usd: Decimal
    catalog_cost_usd: Decimal | None
    model_used: str
    latency_ms: int
    raw: dict[str, Any]`,
        },
        { type: 'h3', text: 'ChatChunk' },
        {
          type: 'code',
          lang: 'python',
          code: `@dataclass(frozen=True)
class ChatChunk:
    delta: str                      # texto del chunk actual
    content: str                    # texto acumulado de la respuesta
    model_used: str = ""
    done: bool = False              # True en el chunk final
    result: ChatResult | None = None  # resultado completo en el chunk final
    raw: dict[str, Any] = field(default_factory=dict)`,
        },
        { type: 'h3', text: 'Excepciones' },
        {
          type: 'table',
          head: ['Excepción', 'Cuándo'],
          rows: [
            ['`OpenRouterError`', 'Clase base de todas las excepciones de la librería'],
            ['`ConfigurationError`', 'Sin clave, perfil o perfil por defecto; streaming desactivado'],
            ['`OpenRouterDisabled`', 'Kill switch: `enabled=False` en los settings'],
            ['`ModelDisabled`', 'Perfil/modelo inactivo o violación de `only_free_models`'],
            ['`RateLimitExceeded`', 'Límite diario/mensual de peticiones agotado'],
            ['`BudgetExceeded`', 'Presupuesto diario/mensual agotado'],
            ['`OpenRouterAPIError`', 'Error de la API tras reintentos y fallback; lleva `status_code`'],
            ['`UnsupportedAudioFormat`', 'El audio de transcripción no es webm/ogg/mp3/wav/m4a/flac/aac'],
            ['`AudioTooLarge`', 'El audio de transcripción supera el límite del perfil (25 MiB por defecto)'],
          ],
        },
        {
          type: 'code',
          lang: 'python',
          title: 'manejo de errores',
          code: `from django_openrouter import chat
from django_openrouter.exceptions import (
    BudgetExceeded,
    OpenRouterAPIError,
    RateLimitExceeded,
)

try:
    result = chat("chat", messages=messages)
except (BudgetExceeded, RateLimitExceeded):
    show_quota_page()
except OpenRouterAPIError as exc:
    log.warning("openrouter failed: %s (status=%s)", exc, exc.status_code)`,
        },
        { type: 'h3', text: 'UsageProfile.get_usage()' },
        {
          type: 'code',
          lang: 'python',
          code: `stats = profile.get_usage("day")    # o "month"
stats.request_count  # int
stats.total_cost     # Decimal
stats.since          # inicio del periodo (datetime)`,
        },
        {
          type: 'p',
          text: 'Seguro de llamar tanto dentro como fuera de `transaction.atomic()` — el wrapper se crea automáticamente. El bloqueo se toma sobre la fila del perfil, no sobre los logs, así que el crecimiento de la tabla `RequestLog` no dispara los bloqueos.',
        },
      ],
    },
    {
      id: 'faq',
      group: 'Referencia',
      title: 'FAQ',
      lead: 'Preguntas frecuentes y trampas comunes.',
      blocks: [
        { type: 'h3', text: 'Los cambios del admin no se aplican' },
        {
          type: 'p',
          text: 'Lo más probable es que ejecutes varios procesos con `LocMemCache`: la invalidación de caché solo ocurrió en el proceso donde pulsaste «Guardar». Cambia a Redis/Memcached y define el alias en `OPENROUTER["CACHE_ALIAS"]`.',
        },
        { type: 'h3', text: '«No usage profile specified and default_profile is not set»' },
        {
          type: 'p',
          text: 'Llamaste a `chat()` sin nombre de perfil y no hay perfil por defecto. Pasa el slug como primer argumento o elige un **default profile** en **OpenRouter settings**.',
        },
        { type: 'h3', text: '«Usage profile X is not found or inactive»' },
        {
          type: 'p',
          text: 'No existe un perfil con ese slug o su casilla `is_active` está desmarcada. Solo los perfiles activos llegan a la configuración de runtime.',
        },
        { type: 'h3', text: '¿Hay soporte de streaming?' },
        {
          type: 'p',
          text: 'Sí. Activa **Streaming enabled** en **OpenRouter settings** y usa `stream()` / `astream()` o `chat(stream=True)`. Un `chat()` normal sin `stream=True` siempre devuelve una respuesta JSON.',
        },
        { type: 'h3', text: 'Los límites no saltan' },
        {
          type: 'p',
          text: 'Comprueba que `django_openrouter.log_backends.DatabaseBackend` esté en `OPENROUTER["LOG_BACKENDS"]` (lo está por defecto): los límites y presupuestos se agregan desde la tabla `RequestLog`, y sin este backend el gasto es invisible para las comprobaciones.',
        },
        { type: 'h3', text: '¿Cómo pongo el admin en mi idioma?' },
        {
          type: 'p',
          text: 'Todas las etiquetas del admin están envueltas en `gettext_lazy`, y los catálogos de traducción para decenas de locales se incluyen en el paquete (`locale/<locale_de_django>/LC_MESSAGES/django.po`). El proyecto anfitrión decide qué idiomas están activos: configura `LANGUAGE_CODE` / `LANGUAGES` y conecta `LocaleMiddleware`. Tras editar los `.po`, compila los catálogos — `python manage.py compilemessages -l es`. Ojo: el inglés del paquete es `en_GB` / `en-gb`; no existe un catálogo base `en`.',
        },
        { type: 'h3', text: '¿Cómo calculo el gasto a mano?' },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter.models import RequestLog

RequestLog.objects.filter(profile__name="chat").values_list(
    "cost_usd", "prompt_tokens", "completion_tokens",
)`,
        },
        { type: 'h3', text: '¿Puedo usarlo sin el admin?' },
        {
          type: 'p',
          text: 'No — esa es la idea de la librería: la política (modelos, límites, presupuestos) vive en la base de datos y la gestiona un operador. La clave, eso sí, puede vivir solo en el entorno.',
        },
      ],
    },
  ],
}

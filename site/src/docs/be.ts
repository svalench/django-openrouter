import type { DocsContent } from './types'

export const be: DocsContent = {
  meta: {
    name: 'django-openrouter',
    tagline: 'OpenRouter для Django — мадэлі, профілі, бюджэты і логі запытаў праз адмінку',
    version: '0.8.0',
    github: 'https://github.com/svalench/django-openrouter',
    pypi: 'https://pypi.org/project/django-openrouter/',
  },
  nav: {
    searchPlaceholder: 'Пошук па дакументацыі…',
    searchEmpty: 'Нічога не знойдзена. Паспрабуйце іншы запыт.',
    onThisPage: 'На гэтай старонцы',
    copied: 'Скапіравана',
    copy: 'Капіраваць',
    editGithub: 'GitHub',
    prev: 'Назад',
    next: 'Далей',
    heroBadge: 'MIT · Python ≥ 3.11 · Django ≥ 4.2',
    heroCta: 'Пачаць за 3 хвіліны',
    heroGithub: 'Рэпазіторый',
    builtWith: 'Дакументацыя па праекце',
    license: 'Ліцэнзія MIT',
  },
  ui: {
    theme: 'Пераключыць тэму',
    language: 'Мова',
    openMenu: 'Адкрыць меню',
    closeMenu: 'Закрыць меню',
  },
  sections: [
    {
      id: 'intro',
      group: 'Пачатак працы',
      title: 'Уводзіны',
      lead: 'Паўторна выкарыстоўваемая Django-праграма, якая ператварае OpenRouter у кіраваны рэсурс: мадэлі, профілі выкарыстання, бюджэты і логі запытаў жывуць у базе і наладжаюцца праз адмінку — без паўторнага дэплою.',
      blocks: [
        {
          type: 'p',
          text: 'Код прадукту — пераклады, чат, рэзюмэ — звяртаецца да OpenRouter праз гэтую бібліятэку, а не праз жорстка прапісаныя ключы і ID мадэляў у `settings.py`. Аператар выбірае актыўныя мадэлі, задае дзённыя і месячныя ліміты і глядзіць выдаткі проста ў адмінцы.',
        },
        { type: 'h3', text: 'Чаму не settings.py?' },
        {
          type: 'p',
          text: 'Радок накшталт `OPENROUTER_MODEL = "anthropic/claude-3.5-sonnet"` у наладах азначае дэплой пры кожнай змене мадэлі, бюджэту ці аварыйным выключэнні. `django-openrouter` трымае гэтую runtime-палітыку ў базе, кэшуе яе і правярае ліміты перад кожным запытам.',
        },
        {
          type: 'list',
          items: [
            '**Каталог мадэляў у базе.** `sync_models` цягне каталог OpenRouter (`GET /api/v1/models` + `/endpoints`) з цэнамі, затрымкай p50 TTFT, прапускной здольнасцю і колькасцю параметраў.',
            '**Профілі выкарыстання.** Стабільны slug (`chat`, `translation`) → упарадкаваны ланцуг мадэляў, `max_tokens`, `temperature`, ліміты і бюджэты.',
            '**Ліміты перад запытам.** Дзённыя/месячныя ліміты запытаў і бюджэты ў USD правяраюцца перад HTTP-выклікам. Вычарпанне — гэта выключэнне, а не ціхі fallback.',
            '**Стрымінг (SSE).** `stream()` / `astream()` аддаюць адказ кавалкамі; уключаецца адным чэкбоксам у наладах.',
            '**Кожны выклік лагуецца.** Кожная спроба пішацца ў БД, JSONL-файл ці ClickHouse (падключальныя бэкенды) — разам з імем карыстальніка, які выклікаў.',
            '**Бяспечныя ключы.** API-ключ у адмінцы шыфруецца (Fernet, ад `SECRET_KEY`) і толькі для запісу: пасля захавання яго можна толькі замяніць або ачысціць.',
            '**Аварыйны выключальнік і паралелізм.** Чэкбокс `enabled` імгненна спыняе ўсе выклікі, а `max_parallel_requests` абмяжоўвае паралельныя HTTP-запыты на працэс.',
          ],
        },
        { type: 'h3', text: 'Магчымасці' },
        {
          type: 'table',
          head: ['Магчымасць', 'Статус'],
          rows: [
            ['Сінхронны і асінхронны кліенты', '`OpenRouterClient`, `AsyncOpenRouterClient`'],
            ['Аднарадковыя фасады', '`chat()`, `achat()`, `stream()`, `astream()`'],
            ['Ланцугі fallback мадэляў', 'Пры 402 / 429 / 5xx, у зададзеным парадку'],
            ['Паўторы пры памылках транспарту', 'Наладжвальны `max_retries`'],
            ['Стрымінг (SSE)', '`stream()` / `astream()` / `chat(stream=True)`, па змаўчанні выключаны'],
            ['Бэкенды логаў', 'База (па змаўчанні), ротацыйны JSONL-файл, ClickHouse'],
            ['Ліміт паралелізму', '`max_parallel_requests`, па змаўчанні 10'],
            ['Адмінка на вашай мове', 'Каталогі перакладаў для дзясяткаў locale у пакеце'],
            ['Падказкі тыпаў', 'Пакет пастаўляецца з `py.typed`'],
          ],
        },
        {
          type: 'callout',
          kind: 'info',
          title: 'Сумяшчальнасць',
          text: 'Python 3.11–3.13, Django 4.2, 5.0, 5.1, 5.2 і 6.0. Залежнасці: `django>=4.2`, `httpx>=0.27`, `cryptography>=42`.',
        },
      ],
    },
    {
      id: 'quickstart',
      group: 'Пачатак працы',
      title: 'Хуткі старт',
      lead: 'Ад усталёўкі да першага адказу мадэлі — чатыры крокі.',
      blocks: [
        {
          type: 'steps',
          items: [
            {
              title: 'Усталюйце пакет',
              text: 'Адна каманда з PyPI: `pip install django-openrouter`.',
            },
            {
              title: 'Падключыце праграму і middleware',
              text: 'Дадайце `django_openrouter` у `INSTALLED_APPS` і `django_openrouter.middleware.CurrentUserMiddleware` у `MIDDLEWARE`, затым выканайце `python manage.py migrate`.',
            },
            {
              title: 'Наладзьце ў адмінцы',
              text: 'Адкрыйце **OpenRouter → OpenRouter settings**: устаўце API-ключ (ён будзе зашыфраваны) або пакіньце поле пустым і задайце `OPENROUTER_API_KEY` у асяроддзі.',
            },
            {
              title: 'Сінхранізуйце каталог і стварыце профіль',
              text: 'Выканайце `python manage.py sync_models`, затым стварыце **Usage profile** са slug `chat`, дадайце мадэлі ў парадку прыярытэту і пры жаданні зрабіце яго профілем па змаўчанні.',
            },
          ],
        },
        { type: 'h3', text: '1. Усталёўка' },
        { type: 'code', lang: 'bash', title: 'terminal', code: `pip install django-openrouter` },
        { type: 'h3', text: '2. Падключэнне і міграцыі' },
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
          text: '`CurrentUserMiddleware` ставіцца **пасля** `AuthenticationMiddleware` і запісвае імя карыстальніка ў лог запытаў. Без яго кожны радок пазначаецца як `anonymous`. Для `StreamingHttpResponse` username захоўваецца і падчас аддачы цела, таму `stream()` у струменевай view лагуецца пад патрэбным карыстальнікам.',
        },
        { type: 'h3', text: '3. Наладка ў Django admin' },
        {
          type: 'list',
          ordered: true,
          items: [
            'Адкрыйце **OpenRouter → OpenRouter settings**. Устаўце API-ключ — ён шыфруецца і больш не паказваецца — або пакіньце поле пустым і задайце `OPENROUTER_API_KEY` у асяроддзі.',
            'Выканайце `python manage.py sync_models`, каб падцягнуць каталог мадэляў (`GET /api/v1/models`).',
            'Стварыце **Usage profile** (slug `translation`, `chat`, …) і дадайце адну ці некалькі мадэляў у парадку прыярытэту (першая спрабуецца першай), плюс ліміты і бюджэты.',
            'Прызначце профіль **default profile**, калі хочаце выклікаць `chat(messages=...)` без імя.',
          ],
        },
        {
          type: 'callout',
          kind: 'tip',
          title: 'Скрыншоты',
          text: 'Усе чатыры раздзелы адмінкі — налады, каталог, профілі і лог — пакрытыя скрыншотамі ў раздзеле «Адмінка».',
        },
        { type: 'h3', text: '4. Першы выклік' },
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
          title: 'Праверка без захаванага ключа',
          text: 'Каталог можна сінхранізаваць аднаразовым ключом: `python manage.py sync_models --api-key sk-or-...` — ён не захаваецца ў базе.',
        },
      ],
    },
    {
      id: 'configuration',
      group: 'Даведнікі',
      title: 'Канфігурацыя',
      lead: 'Парадак пошуку API-ключа, слоўнік settings.OPENROUTER і як працуе кэш runtime-канфігурацыі.',
      blocks: [
        { type: 'h3', text: 'Адкуль бярэцца API-ключ' },
        {
          type: 'p',
          text: 'Калі поле ключа ў адмінцы пустое, бібліятэка шукае ключ у такім парадку:',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            '`settings.OPENROUTER["API_KEY"]`',
            '`settings.OPENROUTER_API_KEY` (налада верхняга ўзроўню)',
            'зменная асяроддзя `OPENROUTER_API_KEY`',
          ],
        },
        {
          type: 'callout',
          kind: 'info',
          text: 'Ключ, захаваны ў адмінцы, заўсёды перамагае ўсе тры варыянты вышэй. Ён захоўваецца зашыфраваным (Fernet, ад `SECRET_KEY`) і пасля захавання нечытэльны.',
        },
        { type: 'h3', text: 'settings.OPENROUTER' },
        {
          type: 'table',
          head: ['Ключ', 'Па змаўчанні', 'Апісанне'],
          rows: [
            ['`CACHE_TIMEOUT`', '`60`', 'Колькі секунд трымаць runtime-канфігурацыю ў кэшы Django'],
            ['`CACHE_ALIAS`', '`"default"`', 'Аліяс кэша (`django.core.cache`)'],
            ['`CATALOG_CACHE_TIMEOUT`', '`600`', 'Колькі секунд адмінка не перасінхранізоўвае каталог мадэляў'],
            ['`API_KEY`', 'не зададзены', 'Рэзервовы ключ, калі поле ў адмінцы пустое'],
            ['`HTTP_REFERER`', 'не зададзены', 'Загаловак `HTTP-Referer` (атрыбуцыя праграмы ў OpenRouter)'],
            ['`X_TITLE`', 'не зададзены', 'Загаловак `X-Title`'],
            ['`LOG_BACKENDS`', 'толькі БД', 'Куды пішуцца логі запытаў — гл. раздзел «Бэкенды логаў»'],
            ["`OTEL`", "`false`", "Спаны. Выключана, нават калі opentelemetry-api усталяваны"],
            ["`OTEL_CAPTURE_CONTENT`", "`false`", "Пісаць на спан адрэдагаваныя промпт і адказ"],
            ["`OTEL_CONTENT_REDACTOR`", "не зададзены", "Dotted path fn(text, *, kind) -> str"],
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
          text: 'Стандартнага `LocMemCache` дастаткова. Redis ці Memcached — па жаданні: дастаткова паказаць на іх праз `CACHE_ALIAS`.',
        },
        {
          type: 'callout',
          kind: 'info',
          title: 'Налады жывуць у адмінцы, не ў settings.py',
          text: 'Таймаўт, колькасць паўтораў, аварыйны выключальнік, стрымінг (`streaming_enabled`) і ліміт паралельных запытаў (`max_parallel_requests`) знаходзяцца ў **OpenRouter settings** адмінкі — падрабязнасці са скрыншотам у раздзеле «Адмінка».',
        },
        { type: 'h3', text: 'Як працуе кэш' },
        {
          type: 'p',
          text: 'Кліент не чытае базу наўпрост, а кэшаваны здымак `RuntimeConfig`: налады, актыўныя профілі і іх fallback-мадэлі. Сігналы `post_save` / `post_delete` на ўсіх мадэлях праграмы імгненна інвалідуюць кэш — праўкі ў адмінцы дзейнічаюць без перазапуску, а `CACHE_TIMEOUT` — толькі страхоўка.',
        },
        {
          type: 'callout',
          kind: 'warning',
          title: 'LocMemCache і некалькі працэсаў',
          text: 'Пры `LocMemCache` кожны працэс трымае ўласную копію кэша: інвалідацыя адбываецца толькі ў тым працэсе, дзе вы захавалі ў адмінцы. Для шматпрацэсных дэплояў выкарыстоўвайце Redis/Memcached праз `CACHE_ALIAS`.',
        },
      ],
    },
    {
      id: 'usage',
      group: 'Даведнікі',
      title: 'Выкарыстанне',
      lead: 'Фасады chat() / achat() / stream() / astream(), класы кліентаў, перавызначэнні на выклік і структура выніку.',
      blocks: [
        { type: 'h3', text: 'Фасад chat()' },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter import chat

result = chat(
    "translation",  # profile slug; None → default profile
    messages=[{"role": "user", "content": "Translate to French: hello"}],
)`,
        },
        { type: 'h3', text: 'Сінхронны кліент' },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter import OpenRouterClient

client = OpenRouterClient("chat")
result = client.chat(messages=[{"role": "user", "content": "Hello"}])`,
        },
        { type: 'h3', text: 'Асінхронны выклік' },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter import achat, AsyncOpenRouterClient

result = await achat("chat", messages=[{"role": "user", "content": "Hello"}])

# or the class
client = AsyncOpenRouterClient("chat")
result = await client.chat(messages=[{"role": "user", "content": "Hello"}])`,
        },
        {
          type: 'p',
          text: 'Асінхронны кліент паўтарае сінхронны: аперацыі ORM ідуць праз `sync_to_async`, HTTP — праз `httpx.AsyncClient`.',
        },
        { type: 'h3', text: 'Стрымінг (SSE)' },
        {
          type: 'p',
          text: 'Стрымінг па змаўчанні выключаны. Уключыце **Streaming enabled** у **OpenRouter settings**, тады `stream()` і `astream()` аддаюць адказ кавалкамі `ChatChunk`:',
        },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter import stream, astream

for chunk in stream("chat", messages=[{"role": "user", "content": "Hello"}]):
    print(chunk.delta, end="", flush=True)

# final chunk: done=True, chunk.result holds the full ChatResult

async for chunk in astream("chat", messages=[{"role": "user", "content": "Hello"}]):
    print(chunk.delta, end="", flush=True)`,
        },
        {
          type: 'p',
          text: '`chat(..., stream=True)` выкарыстоўвае той жа SSE-транспарт і вяртае поўны `ChatResult`. Звычайны `chat()` заўсёды ідзе звычайным JSON-запытам, нават пры ўключаным стрымінгу. Выклік пры выключаным стрымінгу кідае `ConfigurationError` яшчэ да HTTP-запыту.',
        },
        {
          type: 'table',
          head: ['Поле ChatChunk', 'Тып', 'Апісанне'],
          rows: [
            ['`delta`', '`str`', 'Тэкст бягучага кавалка'],
            ['`content`', '`str`', 'Тэкст, назапашаны дагэтуль'],
            ['`model_used`', '`str`', 'Мадэль, якая генеруе адказ'],
            ['`done`', '`bool`', '`True` на апошнім кавалку'],
            ['`result`', '`ChatResult | None`', 'Поўны вынік на апошнім кавалку'],
            ['`raw`', '`dict`', 'Сырая SSE-падзея'],
          ],
        },
        {
          type: 'callout',
          kind: 'warning',
          title: 'Fallback і стрымінг',
          text: 'Пераход да наступнай мадэлі магчымы толькі да адпраўкі першага кавалка. Калі мадэль пачала стрыміць і ўпала пасярэдзіне, памылка вяртаецца выклікальніку: частка адказу ўжо пайшла кліенту.',
        },
        { type: 'h3', text: 'Перавызначэнні на выклік' },
        {
          type: 'p',
          text: 'Любыя `**overrides` перадаюцца ў цела запыту. `max_tokens` і `temperature` перакрываюць значэнні профілю, а `model` часова ставіць указаную мадэль першай у ланцугу:',
        },
        {
          type: 'code',
          lang: 'python',
          code: `result = chat(
    "chat",
    messages=[{"role": "user", "content": "Hello"}],
    temperature=0.2,
    max_tokens=512,
    model="openai/gpt-4o-mini",        # must exist in the catalog
    response_format={"type": "json_object"},  # any OpenRouter parameter
)`,
        },
        { type: 'h3', text: 'Паралелізм' },
        {
          type: 'p',
          text: 'Поле **Max parallel requests** у наладах (па змаўчанні `10`, `0` = без ліміту) абмяжоўвае колькасць паралельных HTTP-запытаў да OpenRouter у бягучым працэсе — і для `chat()`, і для `stream()`, сінхронна і асінхронна.',
        },
        { type: 'h3', text: 'Вынік: ChatResult' },
        {
          type: 'table',
          head: ['Поле', 'Тып', 'Апісанне'],
          rows: [
            ['`content`', '`str`', 'Тэкст адказу (тэкставыя часткі злепленыя пры шматчастковым змесце)'],
            ['`prompt_tokens`', '`int`', 'Токены промпту з `usage`'],
            ['`completion_tokens`', '`int`', 'Токены completion з `usage`'],
            ['`cost_usd`', '`Decimal`', 'Кошт: з цэн каталога, інакш `usage.cost` з API'],
            ['`catalog_cost_usd`', '`Decimal | None`', 'Кошт з каталога — для звярання з білінгам'],
            ['`model_used`', '`str`', 'Мадэль, якая рэальна адказала'],
            ['`latency_ms`', '`int`', 'Затрымка паспяховай спробы'],
            ['`raw`', '`dict`', 'Сыры JSON-адказ ад OpenRouter'],
          ],
        },
      ],
    },
    {
      id: 'pydantic-ai',
      group: 'Даведнікі',
      title: 'Pydantic AI',
      lead: 'Неабавязковы адаптар: агент Pydantic AI кліча OpenRouter праз профіль выкарыстання. Ланцуг мадэляў, бюджэты, ліміты, kill switch і журнал запытаў застаюцца ў django-openrouter.',
      blocks: [
        { type: 'callout', kind: 'info', text: "Пасля абнаўлення да 0.8.0 выканайце `python manage.py migrate django_openrouter`. Групуйце запыты праз `agent_run` або `aagent_run`, задайце ліміты ў панэлі кіравання і падключыце `run_hooks()` для ўліку выклікаў інструментаў. Каб загрузіць мадэлі эмбедынгаў, выканайце `sync_models --embeddings`." },
        {
          type: 'p',
          text: 'Дадатковая залежнасць: `pip install "django-openrouter[pydantic-ai]"`. Ставіцца `pydantic-ai-slim` 2.64+, а не метапакет `pydantic-ai`. Адаптар не імпартуе SDK OpenAI, таму extra не цягне `openai` і ставіцца побач з праектам, дзе замацаваны `openai<2`. Імпарт `django_openrouter` не цягне Pydantic AI. Клас — `django_openrouter.integrations.pydantic_ai.OpenRouterProfileModel`. Без extra гэты імпарт кідае `ImportError` і падказвае каманду ўсталявання.',
        },
        {
          type: 'p',
          text: 'Гэта `Model` Pydantic AI, а не `Provider`. Правайдар аддаў бы толькі HTTP-кліент, і Pydantic AI сам паклікаў бы OpenRouter — міма ланцуга профілю, рэзерву бюджэту, лімітаў, kill switch, журнала і `bound_username`. `OpenRouterProfileModel` збірае chat completions і кліча `AsyncOpenRouterClient`. `Agent.run` і `Agent.run_sync` абодва ідуць у гэтыя async-метады.',
        },
        { type: 'h3', text: 'Агент' },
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
          text: '`profile` — слаг профілю. `None` бярэ чат-профіль па змаўчанні. Магчымасці Pydantic AI перадаюцца як `model_profile=`: тут `profile` — слаг Django. Ідэнтыфікатар мадэлі агента застаецца `openrouter:<slug>`. `result.response.model_name` — id з каталога, які рэальна адказаў, ужо пасля fallback. У `result.usage` токены і `cost` у USD (`usage.cost` з API, калі ён ёсць, інакш ацэнка па каталогу).',
        },
        {
          type: 'p',
          text: '`temperature` і `max_tokens` агента абмяжоўваюцца профілем. Ніжэйшая temperature захоўваецца. Калі агент іх не перадаў, застаюцца значэнні профілю. `thinking` ідзе як OpenRouter `reasoning` (`False` → `{"enabled": false}`, `"high"` → `{"enabled": true, "effort": "high"}`). `timeout` — гэта idle `request_timeout` аднаго выкліку. Выявы на ўваходзе (`ImageUrl`, image `BinaryContent`) становяцца часткамі `image_url`. Выявы ў адказе мадэлі застаюцца ў `ChatResult.images` і не ператвараюцца ў image-часткі Pydantic AI.',
        },
        {
          type: 'callout',
          kind: 'warning',
          title: 'Стрымінг',
          text: '`agent.run_stream` і `run_stream_sync` патрабуюць уключанага Streaming у наладах OpenRouter. Тэкставыя дэльты прыходзяць па меры SSE. Reasoning і tool calls дапісваюцца з фінальнага чанка.',
        },
        {
          type: 'p',
          text: '`BudgetExceeded` і `RateLimitExceeded` даходзяць да выклікальнага кода. Яны падымаюцца да HTTP і не пераключаюць выклік на іншую мадэль. HTTP-fallback застаецца ўнутры ланцуга профілю (`402`, `408`, `429`, `5xx`).',
        },
        {
          type: 'p',
          text: '`Agent.run(conversation_id=...)` трапляе ў журнал як `session_id` і ў цела chat, калі `bound_session()` яшчэ не ўключаны. Сесія і metadata з гэтага блока важнейшыя і таксама ідуць у запыт. Адаптар не перадае `trace_id`. Актыўны спан OpenTelemetry — Django, Celery або `Agent(instrument=True)` — становіцца `trace_id` у журнале. Без трасіроўкі ў кожнага выкліку мадэлі свой id, агульны для retry і fallback гэтага выкліку.',
        },
        { type: 'h3', text: 'Django view' },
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
        { type: 'h3', text: 'Задача Celery' },
        {
          type: 'p',
          text: 'Па-за запытам імя ў журнале задае `bound_username`. Для HTTP гэта ўжо робіць `CurrentUserMiddleware`.',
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
      group: 'Даведнікі',
      title: 'Маўленне ў тэкст',
      lead: 'transcribe() / atranscribe() адпраўляюць аўдыё браўзера або сервера на OpenRouter POST /api/v1/audio/transcriptions. Профілі, бюджэты і журнал запытаў — той самы механізм, што і ў чата.',
      blocks: [
        {
          type: 'p',
          text: 'Мадэляў транскрыпцыі няма ў звычайным чат-каталогу. `sync_models` дадаткова запытвае `GET /api/v1/models?output_modalities=transcription` і захоўвае іх з modality `audio->transcription` і `output_modalities: ["transcription"]`. Сінк чата ў астатнім той самы: мадэль, якая знікла з абодвух спісаў, дэактывуецца, а мадэль толькі для транскрыпцыі не выключаецца толькі таму, што яе няма ў чат-спісе.',
        },
        { type: 'h3', text: 'Наладзіць профіль транскрыпцыі' },
        {
          type: 'p',
          text: 'У **Профілях выкарыстання** пастаўце **Kind** на **Transcription**, выберыце толькі мадэлі транскрыпцыі (аўтакампліт фільтруецца па полі тыпу) і пры патрэбе мову, ліміт памеру і абмежаванне працягласці. У **OpenRouter settings** укажыце гэты профіль як **Default transcription profile**, калі `transcribe()` павінен працаваць без слага. API-ключ, base URL і kill switch застаюцца на тым жа радку налад. Асобнага singleton для STT няма: бюджэты і логі ўжо жывуць на профілях, і праграма можа трымаць дыктоўку і расшыфроўку сустрэч асобна.',
        },
        {
          type: 'table',
          head: ['Поле профілю', 'Роля'],
          rows: [
            ['`kind`', '`chat` (па змаўчанні) або `transcription`'],
            ['`language`', 'Падказка ISO-639-1 (`en`, `ru`). Пуста = аўтавызначэнне. Для чата ігнаруецца'],
            ['`max_audio_bytes`', 'Ліміт загрузкі. Пуста = 25 МіБ'],
            ['`max_audio_seconds`', 'Горшы выпадак у секундах для рэзерву бюджэту мадэляў з цаной за секунду (Whisper: context length 0, цана `prompt` — за секунду)'],
            ['`max_requests_*` / `budget_usd_*`', 'Тыя самыя дзённыя і месячныя ліміты, што ў чата. Рэзерв сыходзіцца да `usage.cost`'],
          ],
        },
        {
          type: 'callout',
          kind: 'warning',
          title: 'Бюджэт duration-мадэлі патрабуе max_audio_seconds',
          text: 'Профіль транскрыпцыі з бюджэтам у USD і мадэллю з цаной за секунду кідае `ConfigurationError`, пакуль не зададзены `max_audio_seconds`. Токенныя STT-мадэлі (ненулявы context length) рэзервуюць `context_length ×` найвышэйшую цану за токен — тая ж ідэя, што ў чата.',
        },
        { type: 'h3', text: 'Выклік transcribe()' },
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
            profile="dictation",  # або None → профіль транскрыпцыі па змаўчанні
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
          text: 'Бібліятэка не залежыць ад ffmpeg. Дасылайце кантэйнер, які прымае OpenRouter: webm, ogg, mp3, wav, m4a, flac або aac. Блоб браўзернага `MediaRecorder` (`audio/webm;codecs=opus`) падыходзіць. Каб спачатку перакадаваць, задайце `OPENROUTER["AUDIO_PREPARE"]` як dotted path. Функцыя атрымлівае `(data, *, filename, content_type)` і мусіць вярнуць `(bytes, filename, content_type)`.',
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
          text: '`atranscribe()` і метады `OpenRouterClient.transcribe` / `AsyncOpenRouterClient.transcribe` — той самы выклік. `model=` можа толькі пераставіць мадэль, якая ўжо ёсць у профілі. `prompt=` перадаецца ў JSON-целе; OpenRouter зараз ігнаруе prompt верхняга ўзроўню ў multipart API, таму лічыце яго неабавязковай падказкай, а не гарантаваным зрухам слоўніка. `TranscriptionResult` нясе `text`, лічыльнікі токенаў, `duration_seconds`, `cost_usd`, `catalog_cost_usd`, `model_used`, `latency_ms` і `raw`.',
        },
      ],
    },
    {
      id: 'models',
      group: 'Даведнікі',
      title: 'Каталог мадэляў',
      lead: 'Як sync_models напаўняе каталог і што захоўвае OpenRouterModel.',
      blocks: [
        { type: 'h3', text: 'Каманда sync_models' },
        { type: 'code', lang: 'bash', title: 'terminal', code: `python manage.py sync_models
python manage.py sync_models --api-key sk-or-...  # one-off key, never stored` },
        {
          type: 'p',
          text: 'Каманда робіць upsert чат-каталога (`GET /api/v1/models`) і каталога транскрыпцыі (`GET /api/v1/models?output_modalities=transcription`), затым узбагачае абодва метрыкамі `/endpoints` — затрымка p50 і прапускная здольнасць. Нічога не выдаляе: мадэлі, якія зніклі з абодвух спісаў, атрымліваюць `is_active=False`. Профілі, якія спасылаюцца на такую мадэль, не ламаюцца — выклікі пачынаюць падаць з `ModelDisabled`, пакуль вы не пераключыце профіль.',
        },
        { type: 'h3', text: 'Палі мадэлі' },
        {
          type: 'table',
          head: ['Поле', 'Апісанне'],
          rows: [
            ['`model_id`', 'Ідэнтыфікатар OpenRouter, напрыклад `anthropic/claude-3.5-sonnet`'],
            ['`name`', 'Чалавекачытэльная назва'],
            ['`context_length`', 'Памер кантэксту ў токенах'],
            ['`pricing`', 'JSON з цэнамі за токен: `prompt`, `completion`, апцыянальна `request`/`image`'],
            ['`prompt_price` / `completion_price`', 'Цэны за токен як decimal — для сартавання і фільтраў у адмінцы'],
            ['`latency_ms`', 'p50 TTFT найлепшага эндпоінта, у мілісекундах'],
            ['`throughput`', 'p50 прапускная здольнасць найлепшага эндпоінта, токены/с'],
            ['`parameter_count`', 'Прыблізная колькасць вагаў (70B → 70000000000), для сартавання'],
            ['`parameter_label`', 'Памер з адзінкай: `70B`, `340M`, `8x7B`'],
            ['`supported_parameters`', 'Спіс падтрыманых параметраў'],
            ['`modality`', 'Мадальнасць, напрыклад `text->text` або `audio->transcription`'],
            ['`output_modalities`', 'Спіс з каталога, напрыклад `["text"]` або `["transcription"]`'],
            ['`is_active`', 'Ці можна выбраць мадэль у профілях'],
            ['`last_synced_at`', 'Калі сінхранізацыя апошні раз бачыла гэтую мадэль'],
            ['`is_free` (уласнасць)', '`True`, калі цэны `prompt`/`completion`/`request` роўныя нулю'],
          ],
        },
        {
          type: 'callout',
          kind: 'tip',
          title: 'Толькі бясплатныя мадэлі',
          text: 'Сцяг профілю `only_free_models` дазваляе толькі мадэлі з нулявой цаной у каталогу — зручна для дэвавых стэндаў і дэма. Дзейнічае і для асноўнай мадэлі, і для кожнага fallback.',
        },
      ],
    },
    {
      id: 'limits',
      group: 'Даведнікі',
      title: 'Ліміты, бюджэты і fallback',
      lead: 'Што правяраецца перад запытам, што адбываецца пры памылках OpenRouter і калі ўключаецца fallback.',
      blocks: [
        { type: 'h3', text: 'Ліміты профілю' },
        {
          type: 'p',
          text: 'Выдаткі лічацца з `RequestLog` за бягучы каляндарны дзень і месяц (у актыўным `TIME_ZONE`). Пустое (`null`) поле ліміту азначае «без ліміту».',
        },
        {
          type: 'table',
          head: ['Поле профілю', 'Што абмяжоўвае', 'Выключэнне'],
          rows: [
            ['`max_requests_per_day`', 'Колькасць запытаў за дзень', '`RateLimitExceeded`'],
            ['`max_requests_per_month`', 'Колькасць запытаў за месяц', '`RateLimitExceeded`'],
            ['`budget_usd_per_day`', 'Сума `cost_usd` за дзень', '`BudgetExceeded`'],
            ['`budget_usd_per_month`', 'Сума `cost_usd` за месяц', '`BudgetExceeded`'],
          ],
        },
        {
          type: 'p',
          text: 'Перад кожнай HTTP-спробай транзакцыя блакуе радок профілю і рэзервуе адзін запыт і кошт горшага выпадку: увесь кантэкст мадэлі па максімальнай цане за токен (`prompt`, `completion`, `input_cache_read`, `input_cache_write`, `internal_reasoning`), плюс `request` / `web_search` і `image` × колькасць частак `image_url`. Паспяховы выклік звярае рэзерв з фактычным usage; няўдалыя, перапыненыя і адмененыя выклікі (статус `499`) захоўваюць рэзерв да звяркі з білінгам. Для бюджэту мадэлі патрэбныя карэктныя цэны, context length і тэкставы выхад (`text+image->text` падыходзіць); іншыя ненулявыя цэны, напрыклад `audio`, адхіляюцца. Паўторы з HTTP-памылкай не расходуюць ліміт запытаў.',
        },
        {
          type: 'p',
          text: 'Рэзервы, што засталіся пасля забітага воркера, вызваляюцца з cron (статус `499`, кошт `0`); рэзервы адказаў без `usage` не чапаюцца:',
        },
        { type: 'code', lang: 'bash', title: 'terminal', code: `python manage.py release_stale_reservations --minutes 60 [--dry-run]` },
        {
          type: 'callout',
          kind: 'warning',
          title: 'Лімітам патрэбны DatabaseBackend',
          text: 'Агрэгаты лічацца з табліцы `RequestLog`, таму `DatabaseBackend` мусіць застацца ў `LOG_BACKENDS` (гэта стандарт). Калі яго прыбраць, `check_limits()` не бачыць выдаткаў і ліміты перастаюць працаваць.',
        },
        {
          type: 'callout',
          kind: 'danger',
          title: 'Без ціхіх абходных шляхоў',
          text: 'Вычарпанне ліміту ці бюджэту — гэта выключэнне (`BudgetExceeded` / `RateLimitExceeded`) да HTTP-выкліку. Бібліятэка **не** пераключаецца на іншую мадэль, каб прапіхнуць запыт.',
        },
        { type: 'h3', text: 'Ланцуг fallback' },
        {
          type: 'p',
          text: 'Fallback-мадэлі ўключаюцца толькі калі сам OpenRouter вяртае `402`, `429` ці `5xx`. Парадак задае поле `order` у адмінцы; дублікаты ў ланцугу адкідаюцца. Мадэлі, забароненыя правіламі профілю (неактыўныя ці платныя пры `only_free_models`), прапускаюцца.',
        },
        {
          type: 'list',
          items: [
            '**Памылкі транспарту і 5xx** — паўтараюцца да `max_retries` разоў на той жа мадэлі, потым fallback.',
            '**429 / 408** — паўтор на той жа мадэлі (з улікам `Retry-After`), потым наступная мадэль ланцуга.',
            '**402** (скончыліся крэдыты акаўнта) — далей спрабуюцца толькі бясплатныя мадэлі ланцуга.',
            '**Іншыя 4xx** (напрыклад 400) — кідаюцца адразу, без fallback: запыт, хутчэй за ўсё, няправільны для ўсіх мадэляў.',
            '**Кожная спроба** — у тым ліку няўдалая — пішацца ў лог.',
          ],
        },
        { type: 'h3', text: 'Глабальны аварыйны выключальнік' },
        {
          type: 'p',
          text: 'Чэкбокс `enabled` у **OpenRouter settings** спыняе ўсё імгненна: любы `chat()` кідае `OpenRouterDisabled` яшчэ да праверкі лімітаў. Зручна пры інцыдэнтах і планавых работах.',
        },
      ],
    },
    {
      id: 'logging',
      group: 'Даведнікі',
      title: 'Бэкенды логаў',
      lead: 'Кожны HTTP-выклік пішацца ва ўсе бэкенды з OPENROUTER["LOG_BACKENDS"]: база праекта, JSONL-файл, ClickHouse — або ваш уласны клас.',
      blocks: [
        {
          type: 'p',
          text: 'Кожны элемент спісу — гэта або кропкавы шлях да класа (стандартныя налады), або dict з ключом `BACKEND` і параметрамі. Калі `LOG_BACKENDS` не зададзены, логі пішуцца толькі ў базу праекта (`RequestLog`).',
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
        { type: 'h3', text: 'DatabaseBackend (па змаўчанні)' },
        {
          type: 'p',
          text: 'Піша радкі ў мадэль `RequestLog`. Дзённыя/месячныя ліміты і бюджэты агрэгуюцца з гэтай табліцы — пакіньце гэты бэкенд уключаным, калі карыстаецеся лімітамі: без яго `check_limits()` не бачыць выдаткаў.',
        },
        { type: 'h3', text: 'FileBackend' },
        {
          type: 'p',
          text: 'JSON Lines у файл з ротацыяй па памеры (`RotatingFileHandler`): адзін радок = адзін JSON-аб’ект з палямі `created_at`, `profile`, `model`, `status_code`, `error_message`, `prompt_tokens`, `completion_tokens`, `cost_usd`, `latency_ms`, `username`, `trace_id`, `session_id`, `metadata`.',
        },
        { type: 'h3', text: 'ClickHouseBackend' },
        {
          type: 'p',
          text: 'Устаўляе `FORMAT JSONEachRow` праз HTTP-інтэрфейс ClickHouse. Без дадатковых залежнасцей — выкарыстоўваецца той жа `httpx`. Імёны базы і табліцы правяраюцца як ідэнтыфікатары, каб прадухіліць ін’екцыю. Табліцу стварыце так:',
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
          text: 'Кожны наладжаны бэкенд атрымлівае кожны запіс, а збой бэкенда (поўны дыск, недасягальны ClickHouse) ніколі не ламае `chat()` — памылка пішацца ў логер `django_openrouter`.',
        },
        { type: 'h3', text: 'Хто зрабіў запыт' },
        {
          type: 'p',
          text: 'Кожны запіс нясе імя карыстальніка Django, які зрабіў выклік. Яго дае `django_openrouter.middleware.CurrentUserMiddleware` (пасля `AuthenticationMiddleware`). Выклікі без карыстальніка або па-за HTTP-запытам лагуюцца як `anonymous`. У Celery і management-камандах задайце імя ўручную:',
        },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter.current_user import bound_username

with bound_username("worker"):
    chat("chat", messages=[...])`,
        },
        { type: 'h3', text: 'Уласны бэкенд' },
        {
          type: 'p',
          text: 'Успадкуйце `django_openrouter.log_backends.LogBackend`, рэалізуйце `write()` (і пры жаданні `awrite()`) і дадайце кропкавы шлях класа ў `LOG_BACKENDS`.',
        },
      ],
    },
    {
      id: 'tracing',
      group: "Даведнікі",
      title: "Трэйсінг і групы логаў",
      lead: "Неабавязковыя спаны OpenTelemetry і палі trace_id, session_id, metadata ў журнале.",
      blocks: [
        {
          type: "p",
          text: "pip install django-openrouter[otel] ставіць толькі opentelemetry-api. SDK і экспарцёр застаюцца ў праекце. Без пакета імпарту няма. Спаны выключаны, пакуль OPENROUTER['OTEL'] не true.",
        },
        {
          type: "h3",
          text: "Spans",
        },
        {
          type: "p",
          text: "Адзін бацькоўскі спан на chat, stream, transcribe і generate_image і іх async-варыянты. generate_image не дадае ўкладзены спан chat. Кожная HTTP-спроба, retry і fallback — даччыны спан. Стрым піша час да першага токена і трымае спан да канца генератара. BudgetExceeded, RateLimitExceeded, таймаўты і перарваны стрым (499) — памылкі.",
        },
        {
          type: "h3",
          text: "trace_id / session_id",
        },
        {
          type: "p",
          text: "RequestLog мае nullable індэксы trace_id і session_id і nullable JSON metadata. Retry аднаго выкліку дзеляць trace_id: id трэйса OpenTelemetry, калі спан пішацца, інакш згенераваны id. session_id і metadata чата па-ранейшаму ідуць у OpenRouter. trace= — лакальныя атрыбуты. Транскрыпцыя захоўвае палі і не кладзе іх у JSON аўдыя. У адмінцы ёсць фільтр, пошук і спасылкі на ўсе выклікі сесіі або трэйса. metadata толькі для чытання.",
        },
        {
          type: "code",
          lang: "python",
          title: "bound_session",
          code: "from django_openrouter import chat\nfrom django_openrouter.current_user import bound_session\n\nwith bound_session(\"ticket-42\", metadata={\"feature\": \"support\"}):\n    chat(\"chat\", messages=[{\"role\": \"user\", \"content\": \"Hi\"}])\n\nchat(\n    \"chat\",\n    messages=[{\"role\": \"user\", \"content\": \"Hi\"}],\n    session_id=\"other\",\n    metadata={\"feature\": \"billing\"},\n    trace={\"feature.flag\": \"beta\"},\n)",
        },
        {
          type: "p",
          text: 'Аргументы выкліку перакрываюць `bound_session` толькі для гэтага выкліку. Ключы `metadata` выкліку замяняюць ключы блока. Тэкст промпта і адказу пішацца на спан, толькі калі `OTEL_CAPTURE_CONTENT` роўны true.',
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
      group: 'Даведнікі',
      title: 'Адмінка',
      lead: 'Уся runtime-палітыка жыве ў Django admin: налады, каталог мадэляў, профілі выкарыстання, логі запытаў і панэль выдаткаў.',
      blocks: [
        {
          type: 'table',
          head: ['Раздзел', 'Што робіць'],
          rows: [
            ['**OpenRouter settings**', 'Аварыйны выключальнік, зашыфраваны API-ключ, стрымінг, таймаўты'],
            ['**OpenRouter models**', 'Каталог з OpenRouter: цана, затрымка, прапускная здольнасць'],
            ['**Usage profiles**', 'Ланцуг мадэляў, ліміты, бюджэты, статыстыка выдаткаў'],
            ['**Request logs**', 'Токены, кошт і затрымка кожнага выкліку (толькі чытанне)'],
            ['**Usage dashboard**', 'Выдаткі, доля памылак, затрымка і токены побач з бюджэтамі профілю'],
          ],
        },
        { type: 'h3', text: 'OpenRouter settings' },
        {
          type: 'p',
          text: 'Сінглтон: спіс перанакіроўвае на адзіны радок, і яго нельга выдаліць. Тут сабраныя ўсе глабальныя налады інтэграцыі:',
        },
        {
          type: 'list',
          items: [
            '**Enabled** — глабальны аварыйны выключальнік. Выключаны → кожны `chat()` / `stream()` кідае `OpenRouterDisabled`.',
            '**API key** — толькі для запісу, шыфруецца Fernet ад `SECRET_KEY`. Пустое поле захоўвае бягучы ключ; новае значэнне замяняе яго; чэкбокс **Clear stored API key** чысціць ключ з базы — тады выкарыстоўваецца `OPENROUTER_API_KEY` / `settings.OPENROUTER["API_KEY"]`.',
            '**Base URL** — корань API OpenRouter (`https://openrouter.ai/api/v1`).',
            '**Default profile** — профіль, які выкарыстоўваецца, калі `chat(messages=...)` выклікаецца без імя.',
            '**Request timeout** / **Max retries** — HTTP-таймаўт і колькасць паўтораў пры памылках транспарту/5xx перад пераходам да наступнай мадэлі ў ланцугу.',
            '**Streaming enabled** — дазваляе SSE праз `stream()` / `astream()` і `chat(stream=True)`. Па змаўчанні выключана.',
            '**Max parallel requests** — ліміт паралельных HTTP-выклікаў у гэтым працэсе (`0` = без ліміту).',
          ],
        },
        {
          type: 'image',
          src: 'admin-settings.png',
          alt: 'Django admin — OpenRouter settings: уключана, статус ключа, base url, профіль па змаўчанні, таймаўт, паўторы, стрымінг, ліміт паралелізму',
          caption: 'OpenRouter settings: аварыйны выключальнік, API-ключ толькі для запісу, профіль па змаўчанні, таймаўты, стрымінг і ліміт паралелізму.',
        },
        { type: 'h3', text: 'OpenRouter models' },
        {
          type: 'p',
          text: 'Каталог з `GET /api/v1/models` плюс метрыкі `/endpoints` (затрымка і прапускная здольнасць). Радкі нельга дадаваць ці выдаляць уручную, картка мадэлі — толькі для чытання.',
        },
        {
          type: 'list',
          items: [
            '**Калонкі:** назва, `latency_ms` (p50 TTFT), прапускная здольнасць (токены/с), цэны prompt/completion за 1M токенаў, памер вагаў (`70B` / `8x7B`), `is_active`. Сартаванне клікам, пустыя значэнні заўсёды ў канцы.',
            '**Фільтры:** актыўнасць, мадальнасць, цана (бясплатныя / < $1 / $1–10 / ≥ $10 за 1M), хуткасць (< 400 ms / 400–1200 / ≥ 1200).',
            '**Sync catalog with OpenRouter** (дзеянне) — upsert каталога; зніклыя мадэлі атрымліваюць `is_active=False`.',
            '**Assign to usage profile…** (дзеянне) — дапісвае выбраныя мадэлі ў канец ланцуга профілю; дублікаты, неактыўныя і платныя мадэлі (пры `only_free_models`) прапускаюцца са справаздачай.',
          ],
        },
        {
          type: 'callout',
          kind: 'info',
          text: 'Пры першым адкрыцці спіс абнаўляецца з API, потым 10 хвілін аддаецца з базы (`CATALOG_CACHE_TIMEOUT`). Тая ж сінхранізацыя з кансолі: `python manage.py sync_models`.',
        },
        {
          type: 'image',
          src: 'admin-models.png',
          alt: 'Django admin — каталог мадэляў OpenRouter: назва, затрымка, прапускная здольнасць, цана за 1M, памер вагаў, актыўнасць; фільтры справа',
          caption: 'Каталог мадэляў: сартаванне па цане/затрымцы, фільтры цаны і хуткасці, дзеянні сінхранізацыі і прызначэння ў профіль.',
        },
        { type: 'h3', text: 'Usage profiles' },
        {
          type: 'p',
          text: 'Профіль — гэта slug, які перадае ваш код (`chat`, `translation`, …), плюс упарадкаваны спіс мадэляў: першая спрабуецца першай, астатнія — fallback пры `402` / `429` / `5xx`. Вычарпаныя ліміты кідаюць выключэнне замест ціхай змены мадэлі.',
        },
        {
          type: 'list',
          items: [
            '**Спіс профіляў:** назва, асноўная мадэль, актыўнасць, толькі-бясплатныя, дзённыя ліміты запытаў/бюджэту і агрэгаты з лога — колькасць запытаў, сярэдняя і сумарная затрымка, сярэдні і сумарны кошт (адзін GROUP BY на старонку).',
            '**Форма:** `max_tokens`, `temperature` (0–2), дзённыя/месячныя ліміты запытаў і USD (пустае = без ліміту), **only free models**, **is active**.',
            '**Models (priority order) inline:** аўтадапаўненне па каталогу — цана і затрымка ў подпісе, тыя ж фільтры цаны/хуткасці, што ў каталогу. Парадак пералічваецца пры захаванні, а першая мадэль ланцуга сінхранізуецца ў поле `model`.',
          ],
        },
        {
          type: 'image',
          src: 'admin-profiles.png',
          alt: 'Django admin — спіс профіляў выкарыстання з агрэгатамі запытаў, затрымкі і кошту',
          caption: 'Профілі выкарыстання: ланцуг мадэляў, ліміты і агрэгаты выдаткаў проста ў спісе.',
        },
        { type: 'h3', text: 'Request logs' },
        {
          type: 'p',
          text: 'Лог толькі для чытання. Кожная HTTP-спроба (у тым ліку fallback і памылкі) становіцца радком, калі ўключаны `DatabaseBackend` (па змаўчанні). Дзённыя і месячныя ліміты агрэгуюцца з гэтай табліцы.',
        },
        {
          type: 'list',
          items: [
            '**Калонкі:** час, імя карыстальніка, профіль, мадэль, HTTP-статус, токены prompt/completion, кошт, затрымка.',
            '**Зводка над табліцай:** колькасць запытаў і сума USD для бягучага фільтра. Фільтры: профіль, статус, дата; пошук па тэксце памылкі і імені карыстальніка.',
            '**Username** дае `CurrentUserMiddleware`; без яго радкі пазначаюцца `anonymous`. У Celery і management-камандах — `bound_username("worker")` (гл. «Бэкенды логаў»).',
            '**Правы:** асобны дазвол `view_usage_logs` дазваляе даць падтрымцы доступ да выдаткаў без доступу да налад.',
          ],
        },
        {
          type: 'image',
          src: 'admin-logs.png',
          alt: 'Django admin — лог запытаў: час, карыстальнік, профіль, мадэль, статус, токены, кошт, затрымка; зводка зверху',
          caption: 'Логі запытаў: кожная спроба з токенамі, коштам і затрымкай, са зводкай фільтра над табліцай.',
        },
        { type: 'h3', text: 'Панэль выдаткаў' },
        {
          type: 'p',
          text: 'Супрацоўнік з правам `view_usage_logs` (і суперкарыстальнік) адкрывае **Usage dashboard** з індэкса OpenRouter або са зводкі лога. Старонка рэгіструецца ў `RequestLogAdmin.get_urls` і абгортваецца ў `admin_view`, таму ўласны `AdminSite` з `RequestLog` аддае тую ж старонку. У стандартнай адмінцы шлях — `/admin/django_openrouter/requestlog/dashboard/`.',
        },
        {
          type: 'list',
          items: [
            '**Акно.** Дзень групуе па гадзінах (не больш за 7 дзён). Месяц — па днях (не больш за 366 дзён). Фільтры: профіль і мадэль.',
            '**Графікі.** Убудаваны Chart.js (MIT, без зборкі, без CDN і без inline-скрыпта). Даныя ідуць праз `json_script`: кошт, лік запытаў, доля памылак, сярэдняя і p95 затрымка і токены — разам і па профілі ды мадэлі. Колер серыі сталы і ідзе за светлай і цёмнай тэмай адмінкі. Карткі параўноўваюць акно з папярэднім перыядам той жа даўжыні. Памылка — усё па-за 200–299, уключна з 402, 429, 499, 5xx і статусам 0.',
            '**Бюджэты.** Бягучы каляндарны дзень і месяц супраць лімітаў запытаў і USD, з працэнтам. p95 лічыцца ў Python не больш чым па 20 000 самых свежых радках.',
          ],
        },
        {
          type: 'image',
          src: 'admin-dashboard.png',
          alt: 'Django admin — панэль выдаткаў: фільтры, кошт, запыты, доля памылак, затрымка, токены і бюджэты',
          caption: 'Панэль выдаткаў: выдаткі, памылкі і затрымка за абраны дзень або месяц побач з бюджэтам профілю.',
        },
        {
          type: 'image',
          src: 'admin-dashboard-dark.png',
          alt: 'Django admin — панэль выдаткаў у цёмнай тэме: фільтры, кошт, запыты, доля памылак, затрымка, токены і бюджэты',
          caption: 'Цёмная тэма: тыя ж графікі ідуць за пераключальнікам тэмы Django admin.',
        },
        { type: 'h3', text: 'Ахова API-ключа' },
        {
          type: 'list',
          items: [
            '**Шыфраванне.** Поле `api_key` — гэта `EncryptedTextField`: Fernet, ключ ад `SECRET_KEY`.',
            '**Толькі для запісу.** Пасля захавання значэнне нельга паглядзець — толькі замяніць або ачысціць.',
            '**Альтэрнатыва без базы.** Ключ можа жыць толькі ў асяроддзі (`OPENROUTER_API_KEY`), а поле ў адмінцы застаецца пустым.',
          ],
        },
        {
          type: 'callout',
          kind: 'danger',
          title: 'Ротацыя SECRET_KEY',
          text: 'Ключ Fernet выводзіцца з `SECRET_KEY`. Змена `SECRET_KEY` робіць API-ключы ў базе нечытэльнымі — іх трэба ўвесці зноў.',
        },
        { type: 'h3', text: 'Праверкі' },
        {
          type: 'list',
          items: [
            '`temperature` — толькі ў межах 0…2.',
            'Асноўная і fallback-мадэлі мусяць быць актыўнымі.',
            'Пры `only_free_models` усе мадэлі ў профілі мусяць быць бясплатнымі.',
            'Пара `(profile, model)` у ланцугу fallback унікальная.',
          ],
        },
      ],
    },
    {
      id: 'api',
      group: 'Даведка',
      title: 'API Reference',
      lead: 'Публічныя імпарты з django_openrouter: фасады, кліенты, вынік і выключэнні.',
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
          text: '`profile_name=None` выкарыстоўвае профіль па змаўчанні з налад. Выклік без `messages` — гэта `TypeError`. Калі профіль не знойдзены або неактыўны — `ConfigurationError`.',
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
    delta: str                      # text of the current chunk
    content: str                    # accumulated response text
    model_used: str = ""
    done: bool = False              # True on the final chunk
    result: ChatResult | None = None  # full result on the final chunk
    raw: dict[str, Any] = field(default_factory=dict)`,
        },
        { type: 'h3', text: 'Выключэнні' },
        {
          type: 'table',
          head: ['Выключэнне', 'Калі'],
          rows: [
            ['`OpenRouterError`', 'Базавы клас усіх выключэнняў бібліятэкі'],
            ['`ConfigurationError`', 'Няма ключа, профілю ці профілю па змаўчанні; стрымінг выключаны'],
            ['`OpenRouterDisabled`', 'Аварыйны выключальнік: `enabled=False` у наладах'],
            ['`ModelDisabled`', 'Профіль/мадэль неактыўныя або парушаюць `only_free_models`'],
            ['`RateLimitExceeded`', 'Вычарпаны дзённы/месячны ліміт запытаў'],
            ['`BudgetExceeded`', 'Вычарпаны дзённы/месячны бюджэт'],
            ['`OpenRouterAPIError`', 'Памылка API пасля паўтораў і fallback; нясе `status_code`'],
            ['`UnsupportedAudioFormat`', 'Аўдыё транскрыпцыі не ў фармаце webm/ogg/mp3/wav/m4a/flac/aac'],
            ['`AudioTooLarge`', 'Аўдыё транскрыпцыі перавышае ліміт профілю (па змаўчанні 25 МіБ)'],
          ],
        },
        {
          type: 'code',
          lang: 'python',
          title: 'error handling',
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
          code: `stats = profile.get_usage("day")    # or "month"
stats.request_count  # int
stats.total_cost     # Decimal
stats.since          # period start (datetime)`,
        },
        {
          type: 'p',
          text: 'Бяспечна выклікаць і ўнутры, і па-за `transaction.atomic()` — абгортка ствараецца аўтаматычна. Лок бярэцца на радку профілю, не на логах, таму растучая табліца `RequestLog` не раздзімае блакіроўкі.',
        },
      ],
    },
    {
      id: 'faq',
      group: 'Даведка',
      title: 'FAQ',
      lead: 'Частыя пытанні і пасткі.',
      blocks: [
        { type: 'h3', text: 'Змены ў адмінцы не прымяняюцца' },
        {
          type: 'p',
          text: 'Хутчэй за ўсё вы запускаеце некалькі працэсаў з `LocMemCache`: інвалідацыя кэша адбылася толькі ў тым працэсе, дзе вы націснулі «Save». Пераключыцеся на Redis/Memcached і задайце аліяс у `OPENROUTER["CACHE_ALIAS"]`.',
        },
        { type: 'h3', text: '“No usage profile specified and default_profile is not set”' },
        {
          type: 'p',
          text: 'Вы выклікалі `chat()` без імя профілю і профіль па змаўчанні не зададзены. Альбо перадайце slug першым аргументам, альбо выберыце **default profile** у **OpenRouter settings**.',
        },
        { type: 'h3', text: '“Usage profile X is not found or inactive”' },
        {
          type: 'p',
          text: 'Няма профілю з такім slug, або яго чэкбокс `is_active` выключаны. У runtime-канфігурацыю трапляюць толькі актыўныя профілі.',
        },
        { type: 'h3', text: 'Ці падтрымліваецца стрымінг?' },
        {
          type: 'p',
          text: 'Так. Уключыце **Streaming enabled** у **OpenRouter settings** і карыстайцеся `stream()` / `astream()` або `chat(stream=True)`. Звычайны `chat()` без `stream=True` заўсёды вяртае звычайны JSON-адказ.',
        },
        { type: 'h3', text: 'Ліміты не спрацоўваюць' },
        {
          type: 'p',
          text: 'Праверце, што `django_openrouter.log_backends.DatabaseBackend` ёсць у `OPENROUTER["LOG_BACKENDS"]` (па змаўчанні ёсць): ліміты і бюджэты агрэгуюцца з табліцы `RequestLog`, і без гэтага бэкенда праверкі не бачаць выдаткаў.',
        },
        { type: 'h3', text: 'Як зрабіць адмінку на сваёй мове?' },
        {
          type: 'p',
          text: 'Усе подпісы адмінкі абгорнутыя ў `gettext_lazy`, а каталогі перакладаў для дзясяткаў locale пастаўляюцца ў пакеце (`locale/<locale_django>/LC_MESSAGES/django.po`). Хост-праект вырашае, якія мовы актыўныя: наладзьце `LANGUAGE_CODE` / `LANGUAGES` і падключыце `LocaleMiddleware`. Пасля праўкі `.po` скампілюйце каталогі — `python manage.py compilemessages -l be`. Увага: англійская ў пакеце — гэта `en_GB` / `en-gb`; базавага каталога `en` няма.',
        },
        { type: 'h3', text: 'Як палічыць выдаткі ўручную?' },
        {
          type: 'code',
          lang: 'python',
          code: `from django_openrouter.models import RequestLog

RequestLog.objects.filter(profile__name="chat").values_list(
    "cost_usd", "prompt_tokens", "completion_tokens",
)`,
        },
        { type: 'h3', text: 'Ці можна карыстацца без адмінкі?' },
        {
          type: 'p',
          text: 'Не — у гэтым і сэнс бібліятэкі: палітыка (мадэлі, ліміты, бюджэты) жыве ў базе і кіруецца аператарам. Ключ, аднак, можа жыць толькі ў асяроддзі.',
        },
      ],
    },
  ],
}

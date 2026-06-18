# Arcana · Tarot interpretado por IA

A tarot oracle that runs as a **console application** in the browser: one
terminal window where you type commands, the cards print as ASCII art, and an
AI-generated interpretation (free, OpenAI-compatible LLM API) streams into the
log. No backend, no build step — static files you can drop on GitHub Pages.

## Files

| File | Purpose |
|------|---------|
| `index.html` | The terminal markup (`#log` + `#cmd` prompt) |
| `style.css`  | Terminal theme — monospace, window chrome, aged gold + violet |
| `cards.js`   | The 78-card dataset + deck / spread / tradition tables |
| `art.js`     | ASCII art for all 78 cards, keyed by name |
| `app.js`     | REPL: command parser, ASCII card/spread rendering, prompt construction, LLM calls |

Everything is plain `<script>` (no ES modules), so it also runs by just opening
`index.html` from disk (`file://`).

## Features

- **Decks:** Rider-Waite-Smith, Tarot de Marseille, Thoth — each with its own
  card names (incl. the historical VIII/XI Strength–Justice swap, Thoth's
  esoteric small-card titles, French/Marseille naming) and its own reading style.
- **Spreads:** One card · Three cards (Past/Present/Future) · Celtic Cross (10) ·
  Secret of the High Priestess (7). Complex spreads use true geometry — the
  Celtic Cross has its crossing card and staff; each spread declares its grid
  coords in `cards.js` (`positions[].r/c`, `cross`), placed by `app.js`.
- **Traditions:** Traditional/Esoteric · Psychological/Jungian · Practical ·
  Astrological — each changes the lens given to the model.
- **Reversals** with a configurable probability (default 30%); in the terminal a
  reversed card is the upright ASCII art rotated 180° in text.
- **Streaming** responses, command history (↑/↓), `clear` / ctrl+l.
- Output language toggle (Español / English).

## Commands

Type at the `arcana$` prompt (`help` lists them all; an empty id lists options):

```
draw                 echar las cartas y leerlas
clarify [foco]       carta de aclaración/validación + re-lee la tirada
read                 re-interpretar la tirada actual
deck   <id>          rws | marseille | thoth
spread <id>          one | three | celtic | priestess
school <id>          traditional | jungian | practical | astrological
lang   es|en         idioma de la lectura
ask    <texto>       fijar la pregunta (vacío = lectura abierta)
reversed <0-100>     probabilidad de carta invertida
setup                guía de claves y modelos por proveedor (con enlaces)
key    <clave>       guardar tu clave API (vacío = instrucciones)
provider <id> · model <m> · stream on|off · status · clear
```

## Setup — get a free API key

Run `setup` for a per-provider guide (key + model links), then `key <your-key>`
(and optionally `provider <id>` / `model <id>`). Running `key`, `model` or
`provider` with no argument prints instructions and the relevant links. The key
is stored only in your browser's `localStorage` and is sent only to the provider
you pick.

| Provider | Default model | Get a key |
|----------|---------------|-----------|
| **Groq** *(recommended — free + browser-friendly)* | `llama-3.3-70b-versatile` | https://console.groq.com/keys |
| **DeepSeek** | `deepseek-chat` | https://platform.deepseek.com/api_keys |
| **OpenRouter** | `deepseek/deepseek-chat-v3-0324:free` (editable) | https://openrouter.ai/keys |

> If a provider blocks direct browser calls (CORS), try Groq or OpenRouter.

## Host on GitHub Pages

1. Push these files to a repo.
2. **Settings → Pages →** deploy from `main` / root.
3. Open the published URL. Done — the card draw works offline; only the
   interpretation needs the network.

## Customising the reading

The prompt is assembled in `app.js → buildMessages()`, which is heavily
commented. The **system** message sets the deck tradition, interpretive lens,
language and voice; the **user** message lists the spread and one line per card
(position, meaning, deck name, upright/reversed, keywords). Edit those strings,
or the tables in `cards.js`, to change the reader's character.

## Credits

Card ASCII art (`art.js`) by **Kathryn Isabelle Lawrence** —
[ascii-tarot](https://github.com/lawreka/ascii-tarot), MIT License
(see `ASCII-ART-LICENSE.txt`). Reversed cards reuse the upright art rotated 180°.

/* ============================================================================
   app.js — Arcana, a tarot oracle that runs as a console application.
   ----------------------------------------------------------------------------
   The whole UI is a terminal: a scrolling #log and a #cmd prompt. You type
   commands (help, deck thoth, spread celta, ask …, draw, read, key <k>);
   cards print as ASCII art (reversed = the art rotated 180° in text) and the
   AI reading streams into the log. Depends on cards.js (window.TAROT) and
   art.js (window.TAROT_ART) being loaded first.
   ============================================================================ */
(function () {
  'use strict';

  const { CARDS, DECKS, SPREADS, TRADITIONS } = window.TAROT;
  const ART = window.TAROT_ART || {};

  /* ---- Provider catalogue (all OpenAI-compatible) -----------------------
     keyUrl   : where to create an API key
     modelsUrl: the provider's model list / docs
     models   : a few suggested model ids (the chooser offers these)
     note     : one-line guidance (cost / CORS / free tier)               */
  const PROVIDERS = {
    groq: {
      label: 'Groq', endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      model: 'llama-3.3-70b-versatile',
      models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'gemma2-9b-it'],
      keyUrl: 'https://console.groq.com/keys',
      modelsUrl: 'https://console.groq.com/docs/models',
      note: 'gratis y muy rápido · funciona desde el navegador (CORS ok) · lo más fácil para empezar.'
    },
    deepseek: {
      label: 'DeepSeek', endpoint: 'https://api.deepseek.com/chat/completions',
      model: 'deepseek-chat',
      models: ['deepseek-chat', 'deepseek-reasoner'],
      keyUrl: 'https://platform.deepseek.com/api_keys',
      modelsUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
      note: 'muy económico · puede bloquear llamadas directas desde el navegador (CORS).'
    },
    openrouter: {
      label: 'OpenRouter', endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      model: 'deepseek/deepseek-chat-v3-0324:free',
      models: ['deepseek/deepseek-chat-v3-0324:free', 'meta-llama/llama-3.3-70b-instruct:free', 'google/gemini-2.0-flash-exp:free'],
      keyUrl: 'https://openrouter.ai/keys',
      modelsUrl: 'https://openrouter.ai/models',
      note: 'cientos de modelos, varios gratis (sufijo «:free») · funciona desde el navegador.'
    }
  };

  /* ---- Persistent state ------------------------------------------------- */
  const SETTINGS_KEY = 'arcana.settings.v1';
  const PREFS_KEY = 'arcana.prefs.v1';

  const settings = Object.assign({
    provider: 'groq', apiKey: '', model: PROVIDERS.groq.model, reversedProb: 0.30, streaming: true
  }, loadJSON(SETTINGS_KEY));

  const state = Object.assign({
    deck: 'rws', spread: 'three', tradition: 'traditional', lang: 'es',
    question: '', drawn: [], clarifiers: [], revealed: false
  }, loadJSON(PREFS_KEY));

  let currentAbort = null;

  function loadJSON(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }
  function savePrefs() {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      deck: state.deck, spread: state.spread, tradition: state.tradition, lang: state.lang
    }));
  }

  /* ---- Randomness — crypto-grade Fisher–Yates --------------------------- */
  function randInt(max) { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] % max; }
  function chance(p) { const u = new Uint32Array(1); crypto.getRandomValues(u); return (u[0] / 4294967296) < p; }
  function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = randInt(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---- Card naming / orientation ---------------------------------------- */
  function deckCardName(card, deckId) {
    const d = DECKS[deckId];
    if (card.arcana === 'major') return d.majors[card.id] || card.name;
    let name = d.ranks[card.rank] + ' ' + d.connector + ' ' + d.suits[card.suit];
    if (d.titles && d.titles[card.id]) name += ' — ' + d.titles[card.id];
    return name;
  }
  // Thoth reads "dignity" from neighbours rather than reversals, so it is never reversed.
  const NO_REVERSAL_DECKS = { thoth: true };
  function isReversed(d) { return d.reversed && !NO_REVERSAL_DECKS[state.deck]; }

  /* ---- DOM helpers ------------------------------------------------------ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ===================================================================== */
  /*  Terminal I/O                                                          */
  /* ===================================================================== */
  const logEl = () => $('#log');
  function scrollDown() { const l = logEl(); l.scrollTop = l.scrollHeight; }
  function print(text, cls) { const d = el('div', 'line' + (cls ? ' ' + cls : '')); d.textContent = (text == null ? '' : text); logEl().appendChild(d); scrollDown(); return d; }
  function printHTML(html, cls) { const d = el('div', 'line' + (cls ? ' ' + cls : '')); d.innerHTML = html; logEl().appendChild(d); scrollDown(); return d; }
  function printArt(text) { const p = el('pre', 'art'); p.textContent = text; logEl().appendChild(p); scrollDown(); return p; }
  function blank() { print(''); }
  function echo(text) { printHTML('<b>arcana$</b> ' + escapeHtml(text), 'echo'); }
  function printLink(prefix, url, cls) {
    const short = url.replace(/^https?:\/\//, '');
    return printHTML(escapeHtml(prefix) + '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener">' + escapeHtml(short) + '</a>', cls);
  }

  /* interactive menu rendered into the log: navigate with ↑/↓, number keys or a
     click; Enter confirms, Esc cancels. Only one open at a time. */
  let activeMenu = null;
  function closeMenu() { if (activeMenu) activeMenu.cancel(); }
  function chooser(title, options, currentId, onPick) {
    closeMenu();
    const cmd = $('#cmd');
    print(title + '   (↑/↓ · enter · 1-9 · esc · o clic)', 'muted');
    const box = el('div', 'menu');
    let idx = Math.max(0, options.findIndex(o => o.id === currentId));
    const rows = options.map((o, i) => { const r = el('div', 'menu-item'); r.addEventListener('click', () => choose(i)); box.appendChild(r); return r; });
    logEl().appendChild(box); scrollDown();

    function paint() { options.forEach((o, i) => { rows[i].className = 'menu-item' + (i === idx ? ' sel' : ''); rows[i].textContent = (i === idx ? '▸ ' : '  ') + (i + 1) + '. ' + o.label; }); }
    function done() { document.removeEventListener('keydown', onKey, true); box.remove(); activeMenu = null; cmd.focus(); }
    function choose(i) { done(); onPick(options[i].id); }
    function cancel() { done(); print('(cancelado)', 'muted'); }
    function finish(e, fn) { e.preventDefault(); e.stopPropagation(); fn(); }
    function onKey(e) {
      if (e.key === 'ArrowDown') idx = (idx + 1) % options.length;
      else if (e.key === 'ArrowUp') idx = (idx - 1 + options.length) % options.length;
      else if (e.key === 'Enter') return finish(e, () => choose(idx));
      else if (e.key === 'Escape') return finish(e, cancel);
      else if (/^[1-9]$/.test(e.key)) { const n = +e.key - 1; if (n < options.length) finish(e, () => choose(n)); return; }
      else return;
      e.preventDefault(); e.stopPropagation(); paint();
    }
    paint();
    document.addEventListener('keydown', onKey, true);
    cmd.blur();
    activeMenu = { cancel };
  }

  /* normalise for matching: lowercase, strip accents */
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  // resolve a free-text arg to a map key: exact id → alias → id-prefix → label substring
  function resolveId(map, arg, aliases) {
    const a = norm(arg);
    if (!a) return null;
    if (map[arg]) return arg;
    if (aliases && aliases[a]) return aliases[a];
    const keys = Object.keys(map);
    for (const k of keys) if (norm(k) === a) return k;
    for (const k of keys) if (norm(k).startsWith(a)) return k;
    for (const k of keys) if (norm(map[k].label || '').includes(a)) return k;
    return null;
  }
  const ALIASES = {
    deck:      { marsella: 'marseille', rider: 'rws', waite: 'rws' },
    spread:    { celta: 'celtic', cruz: 'celtic', secreto: 'priestess', sacerdotisa: 'priestess', una: 'one', tres: 'three' },
    tradition: { trad: 'traditional', jung: 'jungian', prac: 'practical', astro: 'astrological' }
  };

  /* ===================================================================== */
  /*  ASCII cards & spread tableau                                          */
  /* ===================================================================== */
  const ART_W = 21;
  const BLANK = ' '.repeat(ART_W);
  function padTo(s, w) { s = (s == null ? '' : String(s)); return s.length >= w ? s.slice(0, w) : s + ' '.repeat(w - s.length); }

  // 180° rotation in text: reverse line order, reverse each line, mirror the
  // glyphs that have a mirror. Symmetric map ⇒ flip180(flip180(x)) === x.
  const FLIP = {
    '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<',
    '{': '}', '}': '{', '[': ']', ']': '[',
    'b': 'q', 'q': 'b', 'd': 'p', 'p': 'd', 'n': 'u', 'u': 'n', 'm': 'w', 'w': 'm'
  };
  function flip180(art) {
    return art.split('\n').reverse()
      .map(line => line.split('').reverse().map(ch => FLIP[ch] || ch).join(''))
      .join('\n');
  }

  function artLines(d) {
    let raw = ART[d.card.name] || '(sin arte)';
    if (isReversed(d)) raw = flip180(raw);
    return raw.split('\n').map(l => padTo(l, ART_W));
  }

  // Compose the drawn cards into a 2D monospace tableau honouring the spread
  // geometry (positions[].r/c). A `cross` card stacks under the card it crosses.
  function asciiTableau(drawn, spread) {
    const blocks = drawn.map(artLines);
    const H = Math.max.apply(null, blocks.map(b => b.length));
    // short centered index (full position names are listed under the tableau)
    const head = i => { const t = '[' + (i + 1) + ']' + (isReversed(drawn[i]) ? ' ⇅' : ''); const pad = Math.max(0, ART_W - t.length), l = pad >> 1; return ' '.repeat(l) + t + ' '.repeat(pad - l); };
    const padBlock = b => { const o = b.slice(); while (o.length < H) o.push(BLANK); return o; };

    const cells = {};
    spread.positions.forEach((p, i) => {
      const key = p.r + ',' + p.c;
      const block = [head(i)].concat(padBlock(blocks[i]));
      cells[key] = cells[key] ? cells[key].concat([padTo('  ╳ cruza', ART_W)], block) : block;
    });

    const vcenter = (cell, rh) => { const pad = rh - cell.length, top = pad >> 1; return Array(top).fill(BLANK).concat(cell, Array(pad - top).fill(BLANK)); };
    const out = [];
    for (let r = 1; r <= spread.grid.rows; r++) {
      const row = [];
      for (let c = 1; c <= spread.grid.cols; c++) row.push(cells[r + ',' + c] || null);
      if (row.every(x => !x)) continue;
      const rh = Math.max.apply(null, row.map(x => x ? x.length : 0));
      const padded = row.map(x => vcenter(x || [], rh));
      for (let ln = 0; ln < rh; ln++) out.push(padded.map(cell => cell[ln] != null ? cell[ln] : BLANK).join('   ').replace(/\s+$/, ''));
      out.push('');
    }
    return out.join('\n').replace(/\n+$/, '');
  }

  /* ===================================================================== */
  /*  Drawing                                                               */
  /* ===================================================================== */
  function draw() {
    const spread = SPREADS[state.spread];
    const deck = shuffle(CARDS);
    state.drawn = deck.slice(0, spread.count).map(card => ({ card, reversed: chance(settings.reversedProb) }));
    state.clarifiers = [];
    state.revealed = true;
  }

  function cmdClarify(rest) {
    const es = state.lang === 'es';
    if (!state.drawn.length) { print(es ? 'primero echa las cartas:  draw' : 'draw the cards first:  draw', 'err'); return; }
    const used = new Set(state.drawn.concat(state.clarifiers).map(d => d.card.id));
    const pool = CARDS.filter(c => !used.has(c.id));
    if (!pool.length) { print(es ? 'no quedan cartas en la baraja.' : 'no cards left in the deck.', 'err'); return; }
    const d = { card: shuffle(pool)[0], reversed: chance(settings.reversedProb), note: rest };
    state.clarifiers.push(d);
    const n = state.clarifiers.length;
    print((es ? 'robando una carta de aclaración… #' : 'drawing a clarifier… #') + n, 'muted');
    blank();
    printArt(artLines(d).join('\n'));
    print('  ✦ ' + (es ? 'aclaración' : 'clarifier') + ' #' + n + ' · ' + deckCardName(d.card, state.deck) + (isReversed(d) ? (es ? ' (invertida)' : ' (reversed)') : ''), 'muted');
    if (rest) print('     ' + (es ? 'foco: ' : 'focus: ') + '"' + rest + '"', 'muted');
    blank();
    afterDraw();   // re-interpret with the clarifier folded in (or print the no-key note)
  }

  function cmdDraw() {
    const spread = SPREADS[state.spread];
    print('barajando 78 cartas…', 'muted');
    draw();
    print('✦ ' + spread.label + ' — ' + spread.count + (spread.count > 1 ? ' cartas' : ' carta'), 'ok');
    blank();
    printArt(asciiTableau(state.drawn, spread));
    state.drawn.forEach((d, i) => {
      const p = spread.positions[i];
      print('  [' + (i + 1) + '] ' + p.es + ' · ' + deckCardName(d.card, state.deck) + (isReversed(d) ? ' (invertida)' : ''), 'muted');
    });
    blank();
    afterDraw();
  }

  function afterDraw() {
    const es = state.lang === 'es';
    if (!settings.apiKey) {
      print(es ? 'sin clave API — la lectura por IA está desactivada.' : 'no API key — AI reading disabled.', 'warn');
      printLink((es ? 'consigue una clave de ' : 'get a key for ') + PROVIDERS[settings.provider].label + ': ', PROVIDERS[settings.provider].keyUrl);
      print(es ? "luego:  key <tu-clave>   ·   guía completa:  setup" : "then:  key <your-key>   ·   full guide:  setup", 'muted');
      return;
    }
    interpret();
  }

  /* ===================================================================== */
  /*  PROMPT CONSTRUCTION  (edit these strings to change the reader)        */
  /* ===================================================================== */
  function buildMessages() {
    const deck = DECKS[state.deck];
    const tradition = TRADITIONS[state.tradition];
    const spread = SPREADS[state.spread];
    const es = state.lang === 'es';

    const langLine = es
      ? 'Write your entire interpretation in Spanish (español), in an evocative yet clear literary register.'
      : 'Write your entire interpretation in English, in an evocative yet clear literary register.';

    const system =
      'You are an expert tarot reader working in the tradition of ' + deck.style + '\n' +
      'You interpret the cards through the lens of ' + tradition.prompt + '.\n' +
      langLine + '\n' +
      'Speak with warmth, depth and specificity. Ground every statement in the actual cards ' +
      'drawn, their positions, and the relationships between them — never generic filler. ' +
      'Treat a reversed card as a distinct, more shadowed, blocked or internalised expression ' +
      'of its energy. Do not present the reading as fixed fate; offer reflection, insight and ' +
      'perspective, and leave the querent with agency. Avoid stating medical, legal or financial ' +
      'directives as fact.';

    // shared per-card facts (name, orientation, keywords, astro/element)
    const facts = d => {
      const rev = isReversed(d);
      const display = deckCardName(d.card, state.deck), base = d.card.name;
      return {
        orient: rev ? 'Reversed' : 'Upright',
        keywords: (rev ? d.card.rev : d.card.up).join(', '),
        nameBit: (display !== base && !display.includes(base)) ? display + ' (' + base + ')' : display,
        extra: cardExtra(d.card)
      };
    };

    const cardLines = state.drawn.map((d, i) => {
      const pos = spread.positions[i], f = facts(d);
      return '- Position ' + (i + 1) + ' — ' + pos.en + ' [' + pos.meaning + ']: ' + f.nameBit + ', ' + f.orient + '.' + f.extra + ' Keywords: ' + f.keywords + '.';
    }).join('\n');

    const clarLines = state.clarifiers.map((d, i) => {
      const f = facts(d);
      return '- Clarifier ' + (i + 1) + (d.note ? ' (focus: "' + d.note + '")' : '') + ': ' + f.nameBit + ', ' + f.orient + '.' + f.extra + ' Keywords: ' + f.keywords + '.';
    }).join('\n');

    const question = state.question.trim()
      ? 'The querent asks: "' + state.question.trim() + '"'
      : 'This is an open reading — the querent has posed no specific question.';

    const lengthGuide = spread.count === 1
      ? 'Give a focused interpretation of 2–3 paragraphs.'
      : spread.count === 3
        ? 'Give a coherent interpretation of 3–5 paragraphs: address each position, then their interplay.'
        : 'Give a thorough reading — interpret each position in turn, then close with one or two paragraphs of synthesis. Keep it flowing and readable, not a dry list.';

    let user =
      'Spread: ' + spread.label + ' (' + spread.count + ' card' + (spread.count > 1 ? 's' : '') + ').\n' +
      question + '\n\n' +
      'The cards drawn:\n' + cardLines;
    if (clarLines) user += '\n\nClarifying card(s) drawn afterwards to deepen or validate the reading:\n' + clarLines +
      '\n\nAddress the clarifier(s) explicitly: say what each one adds, whether it confirms or qualifies the reading, and answer any stated focus.';
    user += '\n\n' + lengthGuide + ' Weave the cards into one unified narrative that speaks directly to the querent.';

    return [{ role: 'system', content: system }, { role: 'user', content: user }];
  }

  function cardExtra(card) {
    if (state.tradition !== 'astrological') return '';
    if (card.arcana === 'major') return ' (astrological attribution: ' + card.astro + ')';
    return ' (element: ' + card.element + ')';
  }

  /* ===================================================================== */
  /*  LLM call (OpenAI-compatible, optional SSE streaming)                  */
  /* ===================================================================== */
  async function interpret() {
    const es = state.lang === 'es';
    if (!state.drawn.length) { print(es ? 'primero echa las cartas:  draw' : 'draw the cards first:  draw', 'err'); return; }
    if (!settings.apiKey) { print(es ? 'falta la clave API:  key <tu-clave>' : 'missing API key:  key <your-key>', 'err'); return; }

    if (currentAbort) currentAbort.abort();
    currentAbort = new AbortController();

    const status = print(es ? 'consultando los arcanos…' : 'consulting the arcana…', 'muted');
    const out = el('div', 'reading');
    logEl().appendChild(out);

    const provider = PROVIDERS[settings.provider];
    const messages = buildMessages();
    let acc = '', raf = false;
    function sched() { if (raf) return; raf = true; requestAnimationFrame(() => { raf = false; out.innerHTML = renderMarkdown(acc); out.classList.add('cursor'); scrollDown(); }); }

    try {
      const res = await fetch(provider.endpoint, {
        method: 'POST',
        signal: currentAbort.signal,
        headers: Object.assign(
          { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + settings.apiKey },
          settings.provider === 'openrouter' ? { 'HTTP-Referer': location.origin || 'https://localhost', 'X-Title': 'Arcana Tarot' } : {}
        ),
        body: JSON.stringify({ model: settings.model || provider.model, messages, temperature: 0.9, stream: !!settings.streaming })
      });

      if (!res.ok) { const detail = await safeErrorDetail(res); throw new Error('HTTP ' + res.status + (detail ? ' — ' + detail : '')); }

      if (settings.streaming && res.body && res.body.getReader) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n');
          buffer = parts.pop();
          for (const raw of parts) {
            const line = raw.trim();
            if (!line || !line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (payload === '[DONE]') continue;
            try {
              const json = JSON.parse(payload);
              const delta = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
              if (delta) { if (status.parentNode) status.remove(); acc += delta; sched(); }
            } catch (e) { /* keep-alive / malformed line */ }
          }
        }
      } else {
        const json = await res.json();
        acc = (json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content) || '';
      }

      if (!acc.trim()) throw new Error(es ? 'La respuesta llegó vacía.' : 'The response came back empty.');
      if (status.parentNode) status.remove();
      out.classList.remove('cursor');
      out.innerHTML = renderMarkdown(acc);
      scrollDown();
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (status.parentNode) status.remove();
      out.classList.remove('cursor');
      out.innerHTML = errorHTML(err);
      scrollDown();
    } finally {
      currentAbort = null;
    }
  }

  async function safeErrorDetail(res) {
    try { const data = await res.json(); return (data.error && (data.error.message || data.error)) || JSON.stringify(data).slice(0, 200); }
    catch (e) { try { return (await res.text()).slice(0, 200); } catch (e2) { return ''; } }
  }

  function errorHTML(err) {
    const es = state.lang === 'es';
    const msg = String(err.message || err);
    let tip = '';
    if (/401|403|invalid|unauthor/i.test(msg)) tip = es ? 'Revisa que tu clave sea correcta y corresponda al proveedor.' : 'Check the key is correct and matches the provider.';
    else if (/429|rate|quota/i.test(msg)) tip = es ? 'Límite de uso superado; espera o cambia de modelo.' : 'Rate/quota limit hit; wait or switch model.';
    else if (/failed to fetch|networkerror|load failed|cors/i.test(msg)) tip = es ? 'Error de red o CORS. El proveedor puede bloquear llamadas desde el navegador; prueba Groq u OpenRouter.' : 'Network/CORS error. Try Groq or OpenRouter.';
    return '<div class="error-box"><b>' + (es ? 'No se pudo obtener la lectura.' : 'Could not retrieve the reading.') + '</b><br>' + escapeHtml(msg) + (tip ? '<br><br>' + tip : '') + '</div>';
  }

  /* ---- minimal, safe Markdown ------------------------------------------ */
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function renderMarkdown(md) {
    let html = escapeHtml(md);
    html = html.replace(/^\s{0,3}#{2,6}\s*(.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    return html.split(/\n{2,}/).map(b => b.trim()).filter(Boolean)
      .map(b => /^<h3>/.test(b) ? b : '<p>' + b.replace(/\n/g, '<br>') + '</p>').join('');
  }

  /* ===================================================================== */
  /*  Commands                                                              */
  /* ===================================================================== */
  function cmdSet(key, map, arg) {
    const noun = key === 'deck' ? 'baraja' : key === 'spread' ? 'tirada' : 'escuela';
    const apply = id => {
      state[key] = id;
      if (key === 'spread' && state.drawn.length) { state.drawn = []; state.clarifiers = []; }
      savePrefs();
      print('✓ ' + noun + ' → ' + map[id].label, 'ok');
    };
    if (!arg) {
      const opts = Object.keys(map).map(k => ({ id: k, label: map[k].label + (map[k].count ? '  (' + map[k].count + ')' : '') }));
      chooser('elige ' + noun, opts, state[key], apply);
      return;
    }
    const id = resolveId(map, arg, ALIASES[key]);
    if (!id) { print('no reconozco «' + arg + '». opciones: ' + Object.keys(map).join(', '), 'err'); return; }
    apply(id);
  }
  function cmdLang(a) {
    const apply = v => { state.lang = v; savePrefs(); print('✓ idioma → ' + (v === 'es' ? 'español' : 'english'), 'ok'); };
    const n = norm(a);
    if (!n) { chooser('elige idioma', [{ id: 'es', label: 'Español' }, { id: 'en', label: 'English' }], state.lang, apply); return; }
    const v = n.startsWith('es') ? 'es' : (n.startsWith('en') || n.startsWith('in')) ? 'en' : null;
    if (!v) { print('uso: lang es | en', 'err'); return; }
    apply(v);
  }
  function cmdAsk(rest) {
    state.question = rest;
    print(rest ? '✓ pregunta: "' + rest + '"' : '✓ pregunta borrada (lectura abierta)', 'ok');
  }
  function cmdReversed(a) {
    if (!a) { print('invertidas: ' + Math.round(settings.reversedProb * 100) + '%'); return; }
    const n = parseInt(a, 10);
    if (isNaN(n) || n < 0 || n > 100) { print('uso: reversed <0-100>', 'err'); return; }
    settings.reversedProb = n / 100; saveSettings(); print('✓ prob. invertida → ' + n + '%', 'ok');
  }
  function cmdStream(a) {
    const n = norm(a);
    if (!n) { print('stream: ' + (settings.streaming ? 'on' : 'off')); return; }
    settings.streaming = !(n === 'off' || n === '0' || n === 'no');
    saveSettings(); print('✓ streaming → ' + (settings.streaming ? 'on' : 'off'), 'ok');
  }
  function cmdProvider(a) {
    const apply = id => {
      settings.provider = id;
      if (!settings.model || Object.values(PROVIDERS).some(p => p.model === settings.model)) settings.model = PROVIDERS[id].model;
      saveSettings();
      const p = PROVIDERS[id];
      print('✓ proveedor → ' + p.label + '  ·  modelo ' + settings.model, 'ok');
      print('   ' + p.note, 'muted');
      if (!settings.apiKey) { printLink('   consigue tu clave en  ', p.keyUrl); print("   luego pégala con:  key <tu-clave>", 'muted'); }
    };
    if (!a) { chooser('elige proveedor', Object.keys(PROVIDERS).map(k => ({ id: k, label: PROVIDERS[k].label + ' — ' + PROVIDERS[k].note })), settings.provider, apply); return; }
    const id = resolveId(PROVIDERS, a, {});
    if (!id) { print('proveedores: ' + Object.keys(PROVIDERS).join(', '), 'err'); return; }
    apply(id);
  }
  function cmdKey(rest) {
    const p = PROVIDERS[settings.provider];
    if (!rest) {
      print('cómo añadir tu clave de ' + p.label + ':', 'muted');
      printLink('   1. consíguela en   ', p.keyUrl);
      print('   2. pégala con:     key <tu-clave>');
      print('   ' + p.note, 'muted');
      print("   (otros proveedores: provider · guía completa: setup)", 'muted');
      return;
    }
    settings.apiKey = rest.trim(); saveSettings();
    print('✓ clave guardada para ' + p.label + ' (solo en este navegador). lista — escribe: draw', 'ok');
  }
  function cmdModel(rest) {
    const p = PROVIDERS[settings.provider];
    if (!rest) {
      printLink('modelos de ' + p.label + ': ', p.modelsUrl);
      const cur = settings.model || p.model;
      const opts = (p.models || [p.model]).map(m => ({ id: m, label: m + (m === p.model ? '  (por defecto)' : '') }));
      chooser('elige modelo  (o escribe: model <id>)', opts, cur, id => { settings.model = id; saveSettings(); print('✓ modelo → ' + id, 'ok'); });
      return;
    }
    settings.model = rest.trim(); saveSettings(); print('✓ modelo → ' + settings.model, 'ok');
  }
  function cmdSetup() {
    print('configurar la lectura por IA — elige UN proveedor y pega su clave:', 'ok');
    blank();
    Object.keys(PROVIDERS).forEach(id => {
      const p = PROVIDERS[id];
      print('● ' + p.label + '   (provider ' + id + ')', 'banner');
      print('   ' + p.note, 'muted');
      printLink('   clave:    ', p.keyUrl);
      printLink('   modelos:  ', p.modelsUrl);
      print('   modelo por defecto: ' + p.model, 'muted');
      blank();
    });
    print('pasos:  provider <id>   →   key <tu-clave>   →   (opcional) model <id>', 'ok');
    print('tu clave se guarda solo en este navegador (localStorage); nunca se envía salvo al proveedor.', 'muted');
  }
  function cmdStatus() {
    const s = state, S = settings;
    print('configuración actual:', 'muted');
    print('   baraja    ' + DECKS[s.deck].label);
    print('   tirada    ' + SPREADS[s.spread].label + ' (' + SPREADS[s.spread].count + ')');
    print('   escuela   ' + TRADITIONS[s.tradition].label);
    print('   idioma    ' + (s.lang === 'es' ? 'español' : 'english'));
    print('   pregunta  ' + (s.question ? '"' + s.question + '"' : '(abierta)'));
    if (s.clarifiers.length) print('   aclaraciones ' + s.clarifiers.length);
    print('   invertida ' + Math.round(S.reversedProb * 100) + '%   ·   stream ' + (S.streaming ? 'on' : 'off'));
    print('   proveedor ' + S.provider + '   ·   modelo ' + (S.model || PROVIDERS[S.provider].model) + '   ·   clave ' + (S.apiKey ? '✓' : '—'));
  }
  function cmdHelp() {
    const rows = [
      ['draw', 'echar las cartas y leerlas'],
      ['clarify [foco]', 'carta de aclaración/validación + re-lee la tirada'],
      ['read', 're-interpretar la tirada actual'],
      ['deck [id]', 'elegir baraja: ' + Object.keys(DECKS).join(' / ')],
      ['spread [id]', 'elegir tirada: ' + Object.keys(SPREADS).join(' / ')],
      ['school [id]', 'escuela: ' + Object.keys(TRADITIONS).join(' / ')],
      ['lang es|en', 'idioma de la lectura'],
      ['ask <texto>', 'fijar tu pregunta (vacío = abierta)'],
      ['reversed <n>', 'prob. de carta invertida (0-100)'],
      ['setup', 'guía de claves y modelos por proveedor (con enlaces)'],
      ['key <clave>', 'guardar tu clave API (local) · vacío = instrucciones'],
      ['provider <id>', 'proveedor: ' + Object.keys(PROVIDERS).join(' / ')],
      ['model <m>', 'modelo · vacío = enlaces + lista'],
      ['stream on|off', 'respuesta en streaming'],
      ['status', 'ver configuración actual'],
      ['clear', 'limpiar la pantalla']
    ];
    print('comandos: (un id vacío lista las opciones)', 'muted');
    rows.forEach(([c, d]) => print('   ' + padTo(c, 15) + ' ' + d));
    print("atajos: ↑/↓ historial · ctrl+l limpiar · click para enfocar.", 'muted');
  }

  function banner() {
    const w = 46, line = ch => ch.repeat(w - 2);
    const mid = s => '║' + padTo(' ' + s, w - 2) + '║';
    print('╔' + line('═') + '╗', 'banner');
    print(mid('A R C A N A   ·   oráculo de tarot   v1.0'), 'banner');
    print('╚' + line('═') + '╝', 'banner');
    print('tarot de 78 cartas · 3 barajas · 4 escuelas · lectura por IA', 'muted');
    print("escribe 'help' para los comandos · 'draw' para tirar.", 'muted');
    blank();
  }

  /* ---- dispatch + history ---------------------------------------------- */
  const history = [];
  let histIdx = -1;

  function run(input) {
    const raw = input.trim();
    if (!raw) return;
    const sp = raw.indexOf(' ');
    const cmd = (sp < 0 ? raw : raw.slice(0, sp)).toLowerCase();
    const rest = (sp < 0 ? '' : raw.slice(sp + 1)).trim();

    // never echo a secret
    echo((cmd === 'key' || cmd === 'clave') && rest ? cmd + ' ' + '•'.repeat(Math.min(rest.length, 12)) : raw);
    history.unshift(raw); histIdx = -1;

    switch (cmd) {
      case 'help': case 'ayuda': case '?': cmdHelp(); break;
      case 'status': case 'estado': cmdStatus(); break;
      case 'deck': case 'baraja': cmdSet('deck', DECKS, rest); break;
      case 'spread': case 'tirada': cmdSet('spread', SPREADS, rest); break;
      case 'school': case 'escuela': case 'tradition': cmdSet('tradition', TRADITIONS, rest); break;
      case 'lang': case 'idioma': cmdLang(rest); break;
      case 'ask': case 'pregunta': case 'q': cmdAsk(rest); break;
      case 'reversed': case 'invertidas': cmdReversed(rest); break;
      case 'stream': cmdStream(rest); break;
      case 'provider': case 'proveedor': cmdProvider(rest); break;
      case 'key': case 'clave': cmdKey(rest); break;
      case 'model': case 'modelo': cmdModel(rest); break;
      case 'setup': case 'apis': case 'claves': cmdSetup(); break;
      case 'draw': case 'echar': case 'tirar': cmdDraw(); break;
      case 'clarify': case 'aclarar': case 'clarity': case 'validar': cmdClarify(rest); break;
      case 'read': case 'leer': case 'interpret': case 'interpretar': interpret(); break;
      case 'clear': case 'cls': case 'limpiar': logEl().innerHTML = ''; break;
      case 'banner': banner(); break;
      default: print('comando desconocido: ' + cmd + "   (prueba 'help')", 'err');
    }
  }

  /* ===================================================================== */
  /*  Background constellation canvas                                       */
  /* ===================================================================== */
  function initStars() {
    const canvas = $('#bg');
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, dpr = 1, stars = [];
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.width = Math.floor(innerWidth * dpr);
      h = canvas.height = Math.floor(innerHeight * dpr);
      canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
      const count = Math.round(Math.min(120, (innerWidth * innerHeight) / 14000));
      stars = [];
      for (let i = 0; i < count; i++) stars.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.06 * dpr, vy: (Math.random() - 0.5) * 0.06 * dpr, r: (Math.random() * 1.1 + 0.4) * dpr, tw: Math.random() * Math.PI * 2 });
    }
    let raf;
    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      const linkDist = 130 * dpr;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.x += s.vx; s.y += s.vy;
        if (s.x < 0) s.x = w; else if (s.x > w) s.x = 0;
        if (s.y < 0) s.y = h; else if (s.y > h) s.y = 0;
        for (let j = i + 1; j < stars.length; j++) {
          const o = stars[j], dx = s.x - o.x, dy = s.y - o.y, dist = Math.hypot(dx, dy);
          if (dist < linkDist) { const a = (1 - dist / linkDist) * 0.14; ctx.strokeStyle = 'rgba(201,168,74,' + a.toFixed(3) + ')'; ctx.lineWidth = dpr * 0.5; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(o.x, o.y); ctx.stroke(); }
        }
        const tw = 0.55 + 0.45 * Math.sin(t * 0.001 + s.tw);
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = (i % 7 === 0) ? 'rgba(124,92,196,' + (0.5 * tw).toFixed(3) + ')' : 'rgba(230,200,115,' + (0.55 * tw).toFixed(3) + ')';
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    resize();
    window.addEventListener('resize', resize);
    if (reduce) frame(0); else raf = requestAnimationFrame(frame);
  }

  /* ---- self-check (cheap; logs to console only on failure) -------------- */
  function selfTest() {
    const s = '/(b)\\ XII no\\u';
    console.assert(flip180(flip180(s)) === s, 'flip180 not involutive');
    console.assert(resolveId(SPREADS, 'celta', ALIASES.spread) === 'celtic', 'resolveId alias failed');
    console.assert(resolveId(DECKS, 'thoth', ALIASES.deck) === 'thoth', 'resolveId id failed');
  }

  /* ===================================================================== */
  /*  Wire up                                                               */
  /* ===================================================================== */
  function init() {
    initStars();
    selfTest();
    banner();
    cmdStatus();
    if (!settings.apiKey) print("· sin clave aún — 'draw' funciona; usa 'setup' para configurar la lectura por IA.", 'warn');
    blank();

    const form = $('#promptForm'), cmd = $('#cmd');
    form.addEventListener('submit', e => { e.preventDefault(); if (activeMenu) return; const v = cmd.value; cmd.value = ''; run(v); });
    cmd.addEventListener('keydown', e => {
      if (activeMenu) return;
      if (e.key === 'ArrowUp') { if (histIdx < history.length - 1) { histIdx++; cmd.value = history[histIdx] || ''; e.preventDefault(); cmd.setSelectionRange(cmd.value.length, cmd.value.length); } }
      else if (e.key === 'ArrowDown') { if (histIdx > 0) { histIdx--; cmd.value = history[histIdx] || ''; } else { histIdx = -1; cmd.value = ''; } e.preventDefault(); }
      else if ((e.key === 'l' || e.key === 'L') && e.ctrlKey) { e.preventDefault(); logEl().innerHTML = ''; }
    });
    // click anywhere (that isn't a text selection or a link) refocuses the prompt
    $('#term').addEventListener('click', e => { if (e.target.tagName !== 'A' && !window.getSelection().toString()) cmd.focus(); });
    cmd.focus();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

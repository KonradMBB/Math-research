# Collatz on the Cylinder

A scrolling article with interactive pictures: the 3x+1 map drawn on a clock face
(the binary mantissa φ₂), a ternary clock, a torus, a Gray-code clock and a clock builder.
Every statement is stamped **KNOWN** (with a source), **TRIVIAL** (with a one-line proof) or **OPEN**.

Static HTML + CSS + JavaScript, no build step, no server. Everything is computed in the browser (BigInt for exact arithmetic).

- `index.html`: the article
- `js/collatz.js`: all the math (no DOM), tested by `test/collatz.test.mjs`
- `js/widgets/*.js`: the interactive figures
- `SPEC.md`: the spec the page was built from

Run the tests (Node 18+):

    node --test

View locally (ES modules do not load from `file://`):

    python3 -m http.server 8000   # then open http://localhost:8000

An amateur exploration, made with the help of an AI assistant.

## Cache busting

GitHub Pages lets browsers keep JS and CSS for 10 minutes. Every import, the script tag, the stylesheet and the worker URL carry `?v=<version>`. After changing any JS or CSS, bump the version everywhere:

```
grep -rl "?v=OLD" index.html js | xargs sed -i "s/?v=OLD/?v=NEW/g"
```

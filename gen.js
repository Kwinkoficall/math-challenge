/* Генератор математических примеров.
 * Работает и в браузере (window.MathGen), и в Node (require) — для тестов.
 * Токены: числа — это Number, операции и скобки — строки: + − × ÷ ( )
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathGen = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const OPS = {
    '+': (a, b) => a + b,
    '−': (a, b) => a - b,
    '×': (a, b) => a * b,
    '÷': (a, b) => a / b,
  };

  // Считает выражение с учётом приоритета и скобок, записывая шаги.
  function evaluate(tokens) {
    let i = 0;
    let ok = true;
    const steps = [];

    function apply(a, op, b) {
      if (op === '÷' && (b === 0 || a % b !== 0)) { ok = false; return 0; }
      const r = OPS[op](a, b);
      if (r < 0) ok = false; // отрицательные промежуточные результаты не используем
      steps.push({ a, op, b, r });
      return r;
    }
    function factor() {
      const t = tokens[i++];
      if (t === '(') { const v = expr(); i++; return v; }
      return t;
    }
    function term() {
      let v = factor();
      while (tokens[i] === '×' || tokens[i] === '÷') {
        const op = tokens[i++];
        v = apply(v, op, factor());
      }
      return v;
    }
    function expr() {
      let v = term();
      while (tokens[i] === '+' || tokens[i] === '−') {
        const op = tokens[i++];
        v = apply(v, op, term());
      }
      return v;
    }
    const value = expr();
    return { value, steps, ok };
  }

  const LEVELS = {
    easy: {
      minNums: 2, maxNums: 3, ops: ['+', '−'],
      addRange: [2, 20], mulRange: [2, 9],
      minResult: 0, maxResult: 60, minSteps: 1,
    },
    medium: {
      minNums: 3, maxNums: 4, ops: ['+', '−', '×'], requireOps: ['×'],
      addRange: [10, 60], mulRange: [2, 12],
      minResult: 1, maxResult: 400, minSteps: 2,
    },
    hard: {
      minNums: 4, maxNums: 5, ops: ['+', '−', '×', '÷'], requireOps: ['×', '÷'],
      parens: true,
      addRange: [5, 60], mulRange: [2, 12],
      minResult: 1, maxResult: 999, minSteps: 3,
    },
  };

  function buildOnce(cfg) {
    const n = rnd(cfg.minNums, cfg.maxNums);
    const ops = [];
    for (let i = 0; i < n - 1; i++) ops.push(pick(cfg.ops));
    if (cfg.requireOps && !ops.some((o) => cfg.requireOps.includes(o))) return null;

    const nums = [];
    for (let k = 0; k < n; k++) {
      const left = ops[k - 1];
      const right = ops[k];
      const mul = left === '×' || left === '÷' || right === '×' || right === '÷';
      const [lo, hi] = mul ? cfg.mulRange : cfg.addRange;
      nums.push(rnd(lo, hi));
    }

    // Плоские токены без скобок
    const flat = [];
    for (let k = 0; k < n; k++) {
      flat.push(nums[k]);
      if (k < n - 1) flat.push(ops[k]);
    }

    let tokens = flat;
    if (cfg.parens) {
      // скобки вокруг 2–3 подряд идущих чисел, но не вокруг всего выражения
      const len = rnd(2, Math.min(3, n - 1));
      const start = rnd(0, n - len);
      tokens = [];
      for (let k = 0; k < n; k++) {
        if (k === start) tokens.push('(');
        tokens.push(nums[k]);
        if (k === start + len - 1) tokens.push(')');
        if (k < n - 1) tokens.push(ops[k]);
      }
      // скобки должны менять ответ — иначе это "ловушка" без смысла
      const noParens = evaluate(flat);
      const withParens = evaluate(tokens);
      if (!noParens.ok || noParens.value === withParens.value) return null;
    }

    const ev = evaluate(tokens);
    if (!ev.ok) return null;
    if (ev.value < cfg.minResult || ev.value > cfg.maxResult) return null;
    if (ev.steps.length < cfg.minSteps) return null;
    return { tokens, answer: ev.value, steps: ev.steps };
  }

  function generate(level, avoidText) {
    const cfg = LEVELS[level] || LEVELS.easy;
    for (let attempt = 0; attempt < 50000; attempt++) {
      const r = buildOnce(cfg);
      if (!r) continue;
      const text = toText(r.tokens);
      if (text === avoidText) continue;
      return { level, tokens: r.tokens, text, answer: r.answer, steps: r.steps };
    }
    // запасной вариант, сюда почти не попадаем
    return { level, tokens: [16, '−', 4, '+', 10], text: '16 − 4 + 10', answer: 22,
      steps: [{ a: 16, op: '−', b: 4, r: 12 }, { a: 12, op: '+', b: 10, r: 22 }] };
  }

  function toText(tokens) {
    return tokens.join(' ').replace(/\( /g, '(').replace(/ \)/g, ')');
  }

  return { generate, evaluate, toText, LEVELS };
});

/**
 * Calculator Service
 * Safe, local mathematical computation engine for JARVIS.
 * Evaluates arithmetic, percentages, powers, roots, and common trigonometric/algebraic queries.
 */

export interface MathResult {
  expressionStr: string;
  result: number;
  formattedResult: string;
  responseMessage: string;
}

function cleanCommandPrefix(input: string): string {
  return input
    .trim()
    .replace(/^(hey\s+|ok\s+|hi\s+|hello\s+)?(jarvis|friday|edith|veronica)[,:\s-]*/i, '')
    .replace(/^(please\s+|could\s+you\s+|can\s+you\s+|would\s+you\s+|i\s+want\s+you\s+to\s+|help\s+me\s+|tell\s+me\s+)/i, '')
    .trim();
}

export const calculatorService = {
  /**
   * Evaluates if a given input text contains a solvable math expression
   */
  canHandle(input: string): boolean {
    const clean = cleanCommandPrefix(input).toLowerCase().trim().replace(/[.!?]+$/, '');

    // Direct math symbols or calculation keywords
    if (/^(calculate|compute|solve|what is|what's|how much is)\s+/i.test(clean)) {
      const rest = clean.replace(/^(calculate|compute|solve|what is|what's|how much is)\s+/i, '').replace(/\?+$/, '').trim();
      if (/[0-9]/.test(rest) && (/[+\-*/×÷%^]/.test(rest) || /percent of|times|multiplied|divided|plus|minus|sqrt|square root/i.test(rest))) {
        return true;
      }
    }

    // Pure math expression like "245 * 38", "125 + 87", "245 × 38", "25% of 800"
    if (/[0-9]/.test(clean)) {
      if (/^\s*[0-9\s.+\-*/×÷%^()xX÷]+\s*$/.test(clean) && /[+\-*/×÷^xX÷]/.test(clean)) {
        return true;
      }
      if (/\b(percent of|% of|\+|\-|\*|×|\/|÷|\^)\b/i.test(clean)) {
        return true;
      }
      if (/^(sqrt|square root of)\s+[0-9.]+/i.test(clean)) {
        return true;
      }
    }

    return false;
  },

  /**
   * Safely calculates the expression and formats the natural JARVIS response
   */
  calculate(input: string, userTitle = 'Sir'): MathResult | null {
    try {
      let text = cleanCommandPrefix(input);

      // Clean prefix phrases
      text = text.replace(/^(please\s+)?(calculate|compute|solve|what is|what's|how much is)\s+/i, '');
      text = text.replace(/[.!?]+$/, '').trim();

      // Check percentage pattern: "X% of Y" or "X percent of Y"
      const percentMatch = text.match(/([0-9.]+)\s*(?:%|percent)\s+(?:of\s+)?([0-9.]+)/i);
      if (percentMatch) {
        const rate = parseFloat(percentMatch[1]);
        const base = parseFloat(percentMatch[2]);
        if (!isNaN(rate) && !isNaN(base)) {
          const res = (rate / 100) * base;
          const formatted = formatNumber(res);
          return {
            expressionStr: `${rate}% of ${formatNumber(base)}`,
            result: res,
            formattedResult: formatted,
            responseMessage: `That comes to ${formatted}.`,
          };
        }
      }

      // Check square root pattern
      const sqrtMatch = text.match(/(?:sqrt|square\s+root(?:\s+of)?)\s*\(?([0-9.]+)\)?/i);
      if (sqrtMatch) {
        const val = parseFloat(sqrtMatch[1]);
        if (!isNaN(val) && val >= 0) {
          const res = Math.sqrt(val);
          const formatted = formatNumber(res);
          return {
            expressionStr: `√${val}`,
            result: res,
            formattedResult: formatted,
            responseMessage: `That comes to ${formatted}.`,
          };
        }
      }

      // Normalize word operators to math symbols
      let expr = text
        .replace(/multiplied\s+by/gi, '*')
        .replace(/times/gi, '*')
        .replace(/divided\s+by/gi, '/')
        .replace(/plus/gi, '+')
        .replace(/minus/gi, '-')
        .replace(/to\s+the\s+power\s+of/gi, '^')
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/\b(x|X)\b/g, '*')
        .replace(/\^/g, '**');

      // Sanitize: allow only numbers, decimal points, parentheses, and math operators
      expr = expr.replace(/[^0-9+\-*/().\s]/g, '').trim();

      if (!expr || !/[0-9]/.test(expr)) {
        return null;
      }

      // Safe evaluation using tokenizer and mathematical parser
      const computed = safeEvaluate(expr);
      if (computed === null || isNaN(computed) || !isFinite(computed)) {
        return null;
      }

      const formatted = formatNumber(computed);
      return {
        expressionStr: input.replace(/^(jarvis,?\s*)/i, '').replace(/\?+$/, '').trim(),
        result: computed,
        formattedResult: formatted,
        responseMessage: `That comes to ${formatted}.`,
      };
    } catch (err) {
      console.warn('[CalculatorService] Calculation error:', err);
      return null;
    }
  },
};

/**
 * Format numbers cleanly with standard thousands separators
 */
function formatNumber(num: number): string {
  if (Number.isInteger(num)) {
    return num.toLocaleString('en-US');
  }
  return Number(num.toFixed(6)).toLocaleString('en-US', {
    maximumFractionDigits: 6,
  });
}

/**
 * Safe expression evaluator without eval / Function injection risks.
 * Supports +, -, *, /, ** and parentheses.
 */
function safeEvaluate(expression: string): number | null {
  try {
    // Tokenize
    const tokens: string[] = [];
    let current = '';

    for (let i = 0; i < expression.length; i++) {
      const char = expression[i];
      if (/\s/.test(char)) continue;

      if (/[0-9.]/.test(char)) {
        current += char;
      } else {
        if (current) {
          tokens.push(current);
          current = '';
        }
        if (char === '*' && expression[i + 1] === '*') {
          tokens.push('**');
          i++;
        } else {
          tokens.push(char);
        }
      }
    }
    if (current) tokens.push(current);

    if (tokens.length === 0) return null;

    // Recursive descent parser for operator precedence
    let pos = 0;

    function parsePrimary(): number {
      const token = tokens[pos];
      if (!token) throw new Error('Unexpected end of expression');

      if (token === '+') {
        pos++;
        return parsePrimary();
      }
      if (token === '-') {
        pos++;
        return -parsePrimary();
      }
      if (token === '(') {
        pos++;
        const val = parseExpression();
        if (tokens[pos] !== ')') {
          throw new Error('Missing closing parenthesis');
        }
        pos++;
        return val;
      }

      const num = parseFloat(token);
      if (isNaN(num)) throw new Error(`Invalid token: ${token}`);
      pos++;
      return num;
    }

    function parseExponent(): number {
      let left = parsePrimary();
      while (tokens[pos] === '**') {
        pos++;
        const right = parseExponent(); // right associative
        left = Math.pow(left, right);
      }
      return left;
    }

    function parseMultiplication(): number {
      let left = parseExponent();
      while (tokens[pos] === '*' || tokens[pos] === '/') {
        const op = tokens[pos];
        pos++;
        const right = parseExponent();
        if (op === '*') {
          left = left * right;
        } else {
          if (right === 0) throw new Error('Division by zero');
          left = left / right;
        }
      }
      return left;
    }

    function parseExpression(): number {
      let left = parseMultiplication();
      while (tokens[pos] === '+' || tokens[pos] === '-') {
        const op = tokens[pos];
        pos++;
        const right = parseMultiplication();
        if (op === '+') {
          left = left + right;
        } else {
          left = left - right;
        }
      }
      return left;
    }

    const result = parseExpression();
    if (pos < tokens.length) {
      // Extra unexpected tokens
      return null;
    }
    return result;
  } catch (e) {
    return null;
  }
}

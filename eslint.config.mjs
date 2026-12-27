import globals from 'globals';

const sharedRules = {
  'no-undef': 'error',
  'no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none' }],
  'no-redeclare': 'error',
  'no-eval': 'error',
  'no-new-func': 'error',
  'no-cond-assign': 'error',
  'no-var': 'warn',
  'prefer-const': 'warn',
  'eqeqeq': ['warn', 'smart'],
};

const userscriptGlobals = {
  GM: 'readonly',
  GM_info: 'readonly',
  GM_xmlhttpRequest: 'readonly',
  GM_getValue: 'readonly',
  GM_setValue: 'readonly',
  unsafeWindow: 'readonly',
  JSZip: 'readonly',
};

export default [
  {
    ignores: [
      'node_modules/**',
      'coverage/**',
      '.vitest/**',
      'e-hentai-ultimate-downloader.user.js',
      'src/vendor/**',
    ],
  },
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...userscriptGlobals,
      },
    },
    rules: sharedRules,
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
        ...userscriptGlobals,
      },
    },
    rules: sharedRules,
  },
  {
    files: ['*.mjs', 'scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
    rules: sharedRules,
  },
];

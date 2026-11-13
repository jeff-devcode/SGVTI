// @ts-check
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const prettier = require('eslint-config-prettier');

module.exports = tseslint.config(
    {
        ignores: ['dist/**', '.angular/**', 'node_modules/**', 'coverage/**']
    },
    {
        files: ['**/*.ts'],
        extends: [eslint.configs.recommended, ...tseslint.configs.recommended, ...angular.configs.tsRecommended],
        processor: angular.processInlineTemplates,
        rules: {
            // El proyecto usa el prefijo app- en componentes y directivas.
            '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'app', style: 'kebab-case' }],
            '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'app', style: 'kebab-case' }],
            // Los DTOs del backend llegan sin tipos estrictos en algunos puntos;
            // se deja como advertencia para no romper el build por deuda existente.
            '@typescript-eslint/no-explicit-any': 'warn',
            '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
            '@typescript-eslint/no-empty-function': 'warn',
            'no-console': ['warn', { allow: ['warn', 'error'] }],
            // Migraciones de estilo pendientes (no bloquean el build):
            // pasar constructor injection a inject() y *ngIf/*ngFor a @if/@for.
            '@angular-eslint/prefer-inject': 'off',
            '@angular-eslint/template/prefer-control-flow': 'off'
        }
    },
    {
        files: ['**/*.html'],
        extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
        rules: {
            // Se mantienen como advertencia: la plantilla usa clics en elementos
            // no interactivos en varios componentes heredados.
            '@angular-eslint/template/click-events-have-key-events': 'warn',
            '@angular-eslint/template/interactive-supports-focus': 'warn',
            '@angular-eslint/template/alt-text': 'warn',
            '@angular-eslint/template/label-has-associated-control': 'warn',
            '@angular-eslint/template/prefer-control-flow': 'off'
        }
    },
    prettier
);

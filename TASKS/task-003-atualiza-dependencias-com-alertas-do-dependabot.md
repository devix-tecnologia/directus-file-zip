# 🧩 Task 003 — Atualiza dependências com alertas do Dependabot

- Status: in-review
- Type: chore
- Assignee: sidarta

## Description

Atualiza vite e axios e revisa os overrides das dependências transitivas com alerta aberto.

## Tasks

- [x] `vite` para `^8.3.7`, `axios` para `^1.22.0` e `taskin` para `^5.3.2`
- [x] `@directus/api` removido: nenhum código o importava, e quase todos os alertas vinham dele
- [x] `overrides` antigos retirados; ficam só `joi`, `terser` e `ws`
- [x] `SECURITY.md` atualizado
- [x] Auditoria, tipagem, lint, build e testes conferidos

## Notes

- `pnpm audit` sem vulnerabilidade conhecida em 29/12/2026.
- Feita sobre a branch da task-002.

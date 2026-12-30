# Segurança das dependências

Não há vulnerabilidade conhecida em aberto.

## Como as correções são aplicadas

- Dependência direta com alerta: atualizada no `package.json`.
- Dependência transitiva presa a uma versão com alerta: forçada em `overrides`, no `pnpm-workspace.yaml`. Cada entrada sai quando o pacote de origem passa a pedir a versão corrigida.

## Como verificar

Execute `pnpm audit`. O CI roda `pnpm audit --audit-level=high` e falha com alertas **high** e **critical**.

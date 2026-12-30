# 🧩 Task 004 — Publica no npm por trusted publishing, sem token

- Status: in-progress
- Type: chore
- Assignee: sidarta

## Description

O workflow de release passa a publicar pela identidade OIDC do GitHub Actions, como nos projetos recentes da Devix.

## Tasks

- [x] Job `release` com `id-token: write` e sem `NPM_TOKEN`, no molde dos projetos recentes
- [ ] Trusted publisher do pacote no npm, ligado ao `release.yml` deste repositório
- [ ] Primeira versão publicada pelo workflow
- [ ] Segredo `NPM_TOKEN` apagado do repositório, depois da primeira publicação

## Notes

- Feita sobre a branch da task-003.
- O npm usado pelo semantic-release é o 11.21.1; o trusted publishing pede 11.5.1 ou mais novo.

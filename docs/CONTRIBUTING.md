# Contributing to Stellar Milestones

## Branching

- `main` — production-ready
- `develop` — integration branch
- Feature branches: `feat/<name>`, Bug fixes: `fix/<name>`

## Setup

```bash
git clone https://github.com/damiedee96/Stellar-Milestones.git
cd Stellar-Milestones
cp .env.example .env
npm install
docker-compose up -d postgres redis
npm run dev
```

## Commit style

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add DAO voting for milestone approval
fix: correct escrow release condition
chore: update stellar-sdk to v12
```

## Pull requests

- Keep PRs focused and small
- Add tests for new features
- Update docs if API changes

## Code style

- TypeScript strict mode throughout
- ESLint enforced on all `.ts`/`.tsx` files
- Rust `clippy` for Soroban contracts

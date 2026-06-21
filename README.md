# Stellar Milestones

A blockchain-powered project execution and payment coordination system built on the Stellar network.

## Overview

Stellar Milestones enables organizations, freelancers, DAOs, and enterprises to structure work into verifiable milestones with automated or semi-automated payouts. The platform connects work delivery, verification, and payment release into a single transparent workflow.

## Architecture

```
stellar-milestones/
├── frontend/          # Next.js web application
├── backend/           # Node.js microservices
│   ├── api-gateway/   # API Gateway service
│   ├── project-service/   # Project & milestone management
│   ├── payment-service/   # Stellar payment processing
│   ├── auth-service/      # Authentication & authorization
│   └── notification-service/ # Notifications
├── contracts/         # Stellar/Soroban smart contracts
├── shared/            # Shared types, utilities, constants
├── infra/             # Infrastructure as code (Docker, CI/CD)
└── docs/              # Documentation
```

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL (primary), Redis (caching)
- **Blockchain**: Stellar Network, Soroban smart contracts
- **Storage**: IPFS / AWS S3 for deliverables
- **Infrastructure**: Docker, Docker Compose

## Getting Started

### Prerequisites

- Node.js >= 18
- Docker & Docker Compose
- PostgreSQL 15+
- Redis 7+

### Installation

```bash
# Clone the repository
git clone https://github.com/damiedee96/Stellar-Milestones.git
cd Stellar-Milestones

# Install root dependencies
npm install

# Install all service dependencies
npm run install:all

# Copy environment files
cp .env.example .env

# Start all services with Docker
docker-compose up -d

# Run database migrations
npm run migrate

# Start development servers
npm run dev
```

### Environment Variables

See `.env.example` for all required environment variables.

## Development

```bash
# Start frontend only
npm run dev:frontend

# Start backend only
npm run dev:backend

# Run all tests
npm run test

# Lint all code
npm run lint
```

## Implementation Phases

- **Phase 1 (MVP)**: Milestone creation, task tracking, manual approval, basic payments
- **Phase 2**: Stellar escrow integration, automated payment release
- **Phase 3**: Team collaboration, file submission, client review workflows
- **Phase 4**: DAO integration, reputation system, marketplace

## Contributing

Please read [CONTRIBUTING.md](docs/CONTRIBUTING.md) before submitting pull requests.

## License

MIT License — see [LICENSE](LICENSE) for details.

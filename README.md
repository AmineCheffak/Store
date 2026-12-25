# Store — Full-Stack E-Commerce Platform

A full-stack e-commerce application with a **React 19 + Vite** frontend, **Spring Boot 3.4** REST API, and **MariaDB** database. The repository includes Dockerfiles and a Docker Compose setup for local deployment.

> **Project status:** Core shopping features are implemented, including product browsing, authentication, cart management, and order management. A payment gateway is not currently documented as implemented.

## Table of contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Repository structure](#repository-structure)
- [Run with Docker Compose](#run-with-docker-compose-recommended)
- [Run locally without Docker](#run-locally-without-docker)
- [Application URLs](#application-urls)
- [API overview](#api-overview)
- [Configuration](#configuration)
- [Useful commands](#useful-commands)
- [Documentation](#documentation)
- [Security notes](#security-notes)

## Features

### Storefront
- Browse products with pagination.
- View product details.
- Search products and filter by category.
- Register and sign in.
- Manage a shopping cart.
- Create orders and view order history.

### Administration and order management
- Create, update, and delete products (admin).
- Manage customer accounts and roles (admin).
- Review orders, confirm them, and update their status (admin).
- Cancel eligible orders; the backend restores stock when an order is cancelled.

### Backend capabilities
- REST API built with Spring MVC.
- Persistence with Spring Data JPA and Hibernate.
- JWT-based authentication and role-based authorization.
- Password hashing with BCrypt.
- Request validation and centralized API response/error handling.
- Dockerized backend and frontend.

## Technology stack

| Area | Technologies |
| --- | --- |
| Backend | Java 21, Spring Boot 3.4.5, Spring MVC |
| Security | Spring Security, JWT (JJWT 0.12.6), BCrypt |
| Persistence | Spring Data JPA, Hibernate |
| Database | MariaDB 11.4 |
| Frontend | React 19, JavaScript, React Router |
| Build tools | Maven Wrapper, npm, Vite 8 |
| Styling and UI | Tailwind CSS 4, Material UI |
| Deployment | Docker, Docker Compose, Nginx |

## Architecture

The frontend communicates with the Spring Boot REST API. In the Docker setup, Nginx serves the built React application and forwards requests under `/api/` to the backend container. The backend uses a layered architecture:

```text
Browser
  |
  v
React application (Vite build)
  |
  | /api/*
  v
Nginx reverse proxy
  |
  v
Spring Boot REST API
  |
  +--> Controllers (HTTP endpoints)
  |
  +--> Services (business rules)
  |
  +--> Repositories (data access)
  |
  v
Spring Data JPA / Hibernate
  |
  v
MariaDB
```

### Backend layers

| Package | Responsibility |
| --- | --- |
| `Config` | JWT filter, token helper, Spring Security configuration |
| `dto` | Request and response data-transfer objects |
| `entities` | JPA entities such as Client, Product, Cart, and Order |
| `http` | REST controllers |
| `repository` | Spring Data repositories |
| `service` | Business logic |
| `response` | Shared response and exception handling |

### Main domain entities

- **Client:** account details, password hash, and role (`USER` or `ADMIN`).
- **Product:** name, description, category, price, stock, and image URLs.
- **Cart:** associates a client with a product. A client cannot have duplicate entries for the same product.
- **Order:** associates a client with products, total price, creation date, and status.

## Repository structure

```text
Store/
├── Spring/
│   ├── src/main/java/com/amine/ecommerce/
│   │   ├── Config/
│   │   ├── dto/
│   │   ├── entities/
│   │   ├── http/
│   │   ├── repository/
│   │   ├── response/
│   │   └── service/
│   ├── src/main/resources/
│   ├── Dockerfile
│   └── pom.xml
├── reactjs/
│   ├── src/
│   │   ├── Page/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── section/
│   │   └── utils/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
└── README.md
```

## Run with Docker Compose (recommended)

### Prerequisites

Install:
- Git
- Docker Engine
- Docker Compose plugin

Check that Docker is available:

```bash
docker --version
docker compose version
```

### 1. Clone the repository

```bash
git clone https://github.com/AmineCheffak/Store.git
cd Store
```

### 2. Configure environment variables

The Compose stack uses a **separate local database named `store_local`**. It does not connect to your AWS production database. Copy the example environment file and replace every placeholder:

```bash
cp .env.example .env
# Generate a JWT secret, then paste it into .env:
openssl rand -base64 32
```

Set unique values for `DB_USERNAME`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`, and `JWT_SECRET` in `.env`. Compose will refuse to start if required values are missing.

Do not commit your real `.env` file. Use unique credentials for every environment.

### 3. Build and start the containers

```bash
docker compose up --build -d
```

Compose starts:
- `db`: MariaDB 11.4, with a persistent named volume.
- `backend`: Spring Boot API on container port 8080.
- `frontend`: Nginx serving the production React build on container port 80.

The backend waits for the database health check before starting.

### 4. Check container status and logs

```bash
docker compose ps
docker compose logs -f backend
```

To inspect all services:

```bash
docker compose logs -f
```

### 5. Open the application

Visit [http://localhost](http://localhost) in your browser. The frontend sends API requests through Nginx at `/api`.

### Stop the application

```bash
docker compose down
```

This stops and removes the containers but keeps the MariaDB named volume. **Do not use `docker compose down -v` unless you intentionally want to delete the persisted database data.**

## Run locally without Docker

This option is useful when developing the frontend and backend separately.

### Prerequisites

- Java 21
- Node.js and npm
- MariaDB 11.4 (or a compatible MariaDB server)

### 1. Create the database

Create a **local-only** database for development:

```sql
CREATE DATABASE store_local;
```

Create a database user and grant it access, or use an existing local development account.

### 2. Configure the backend

The backend configuration is in `Spring/src/main/resources/application.properties`. Supply your local database URL, username, password, and a private JWT signing secret through environment variables or a local-only configuration. Never publish credentials or signing secrets.

The expected JDBC URL for a local MariaDB instance is:

```text
jdbc:mariadb://localhost:3306/store_local
```

### 3. Start the backend

```bash
cd Spring
chmod +x mvnw
./mvnw spring-boot:run
```

The API listens on port `8080` by default.

### 4. Start the frontend

Open a second terminal:

```bash
cd reactjs
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite development proxy forwards `/api` requests to `http://localhost:8080` and removes the `/api` prefix before forwarding.

## Application URLs

| Component | URL |
| --- | --- |
| Docker frontend | [http://localhost](http://localhost) |
| Vite development frontend | [http://localhost:5173](http://localhost:5173) |
| Backend API (direct) | [http://localhost:8080](http://localhost:8080) |
| Products endpoint (direct) | `http://localhost:8080/products/v1?page=0&size=5` |

## API overview

The API base path is the Spring Boot server. Main resource groups:

| Resource | Base path | Purpose |
| --- | --- | --- |
| Authentication and users | `/auth/v1` | Register, login, and account administration |
| Products | `/products/v1` | Browse, search, and manage products |
| Cart | `/carts/v1` | Add, list, count, and remove cart entries |
| Orders | `/orders/v1` | Create and manage orders |

See [API documentation](docs/API.md) for endpoint details, example payloads, and authorization requirements.

## Configuration

The Docker Compose setup reads the following variables:

| Variable | Purpose | Default for local Compose |
| --- | --- | --- |
| `DB_USERNAME` | Local database username | Set in `.env` |
| `DB_PASSWORD` | Local database password | Set in `.env` |
| `DB_ROOT_PASSWORD` | Local MariaDB root password | Set in `.env` |
| `JWT_SECRET` | JWT signing secret | Set in `.env` |
| `DB_URL` | JDBC URL for manual local runs | `jdbc:mariadb://localhost:3306/store_local` |

The Docker Compose file is intended for local development only. Keep AWS production connection details in your deployment platform's protected environment variables or secret manager; never put them in this repository.

## Useful commands

```bash
# Rebuild and start
docker compose up --build -d

# View service status
docker compose ps

# Follow backend logs
docker compose logs -f backend

# Restart one service
docker compose restart backend

# Stop containers (preserve database volume)
docker compose down

# Frontend production build
cd reactjs && npm run build

# Frontend lint and tests
cd reactjs && npm run lint && npm test

# Backend tests
cd Spring && ./mvnw test

# Backend package and JaCoCo report
cd Spring && ./mvnw verify
```

## Documentation

- [Architecture and UML guide](docs/ARCHITECTURE.md) — class, sequence and activity diagrams, DFD levels 0/1, data model, security flow, and project-defense notes.
- [REST API reference](docs/API.md)
- [Docker Compose configuration](docker-compose.yml)
- [Backend Maven configuration](Spring/pom.xml)
- [Frontend package scripts and dependencies](reactjs/package.json)

## Security notes

- Do not commit `.env` files, database passwords, API keys, or JWT signing secrets. The repository includes only a placeholder `.env.example`.
- A JWT signing secret and database credentials were previously committed in the repository's application configuration. Treat them as exposed: rotate the JWT secret and any real passwords, update production secrets securely, and invalidate tokens signed with the old JWT secret.
- Use HTTPS and strong unique credentials outside local development.
- Review authorization and resource-ownership checks before exposing the API publicly.
- No payment provider integration is described as part of the current implementation.

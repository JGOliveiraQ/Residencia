<div align="center">

# EstocAí

**Sistema web de gestão de estoque para distribuidoras e comércios.**

![Angular](https://img.shields.io/badge/Angular_20-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Java](https://img.shields.io/badge/Java_21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot_3.4-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![H2](https://img.shields.io/badge/H2-003545?style=for-the-badge&logo=h2&logoColor=white)

</div>

<p align="center">
  <img src="Estocai.png" alt="Interface do EstocAí" width="820">
</p>

## Sobre

O **EstocAí** centraliza a operação de estoque de distribuidoras e comércios em uma única aplicação: catálogo de produtos, categorias, fornecedores, movimentações, relatórios e controle de usuários.

O projeto é um monorepo com **frontend Angular 20** e **backend Java 21 + Spring Boot 3.4**, autenticação **JWT**, migrações **Flyway** e banco **H2** para desenvolvimento.

## Funcionalidades

- Autenticação com JWT e controle de acesso por perfil (`ADMIN` e operador).
- Painel com indicadores, saúde do estoque, reposição necessária e movimentações recentes.
- CRUD de produtos, categorias e fornecedores.
- Entradas, saídas e ajustes de estoque com rastreabilidade e prévia de saldo.
- Alertas de estoque baixo e itens esgotados.
- Relatórios CSV de estoque completo e estoque baixo.
- Administração de usuários e permissões.
- Interface responsiva com design system próprio, componentes standalone e signals.

## Stack

| Camada | Tecnologias |
|---|---|
| Frontend | Angular 20, TypeScript, SCSS, Reactive Forms, Signals, HttpClient |
| Backend | Java 21, Spring Boot 3.4, Spring Web, Spring Data JPA, Spring Security, JWT |
| Banco | H2 (arquivo em desenvolvimento), Flyway |
| Documentação | Springdoc OpenAPI / Swagger UI |
| Testes | JUnit 5, Spring Boot Test, Spring Security Test |

## Arquitetura

```text
.
├── back/    API REST, regras de negócio, segurança e persistência
├── front/   aplicação Angular (EstocAí)
└── README.md
```

O backend segue a separação `controller → service → repository`, com DTOs, entidades JPA, enums, tratamento global de exceções e migrações versionadas. O frontend organiza `core` (modelos, sessão e utilitários), `shared` (drawer e ícones) e `pages` (telas da aplicação).

## Como executar

### Pré-requisitos

- **JDK 21** e **Maven 3.9+**
- **Node.js 22+** e **npm**

### 1. Backend

```bash
cd back
cp .env.example .env
mvn spring-boot:run
```

A API fica em `http://localhost:8080`.

- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- Console H2 (perfil `dev`): `http://localhost:8080/h2-console`

No perfil `dev`, o banco é persistido em `back/data/estocai`.

### 2. Frontend

```bash
cd front
npm install
npm start
```

Acesse `http://localhost:4200`.

### Credenciais iniciais

| Campo | Valor padrão |
|---|---|
| E-mail | `admin@exemplo.com` |
| Senha | `admin123456` |

As credenciais e a chave JWT podem ser alteradas pelas variáveis `INITIAL_ADMIN_*` e `JWT_SECRET` do backend. **Troque a senha padrão antes de qualquer uso real.**

## Variáveis de ambiente

| Variável | Descrição | Padrão |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | Perfil ativo do Spring | `dev` |
| `SERVER_PORT` | Porta da API | `8080` |
| `JWT_SECRET` | Segredo para assinar os tokens | valor de desenvolvimento |
| `JWT_EXPIRATION_SECONDS` | Validade do token em segundos | `3600` |
| `CORS_ALLOWED_ORIGIN` | Origem permitida no CORS | `http://localhost:4200` |
| `INITIAL_ADMIN_NAME` | Nome do administrador inicial | `Administrador` |
| `INITIAL_ADMIN_EMAIL` | E-mail do administrador inicial | `admin@exemplo.com` |
| `INITIAL_ADMIN_PASSWORD` | Senha do administrador inicial | definida no `.env` |

## Endpoints principais

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/api/auth/login` | Autenticação e emissão do JWT |
| `GET` | `/api/auth/me` | Dados do usuário autenticado |
| `GET/POST/PUT/DELETE` | `/api/products` | CRUD de produtos |
| `GET/POST/PUT/DELETE` | `/api/categories` | CRUD de categorias |
| `GET/POST/PUT/DELETE` | `/api/suppliers` | CRUD de fornecedores |
| `GET/POST/PUT/DELETE` | `/api/users` | Administração de usuários |
| `GET/POST` | `/api/stock-movements` | Entradas, saídas e ajustes |
| `GET` | `/api/dashboard/summary` | Indicadores do painel |
| `GET` | `/api/reports/stock` | CSV do estoque completo |
| `GET` | `/api/reports/low-stock` | CSV de estoque baixo |

Todas as rotas, exceto login, Swagger e console de desenvolvimento, exigem `Authorization: Bearer <token>`. Operações administrativas são restritas ao perfil `ADMIN`.

## Testes

```bash
cd back
mvn clean test
```

Os testes cobrem o contexto da aplicação e as regras de movimentação de estoque.

## Segurança

- Senhas armazenadas com hash.
- Autorização por perfil no backend e guards no frontend.
- Token mantido em `sessionStorage` e enviado por interceptor.
- Estoque alterado apenas por movimentações transacionais.
- Validação de entrada com Bean Validation e tratamento global de erros.

## Documentação complementar

- [Backend — API e regras de negócio](back/README.md)
- [Frontend — Angular e design system](front/README.md)

## Equipe

- **Danilo Henrique Basilio Da Silva**
- **Estevão Enoque Israel De Melo Campelo**
- **Felipe Mitchell Campos Ramos**
- **João Guilherme Oliveira Queiroz De Moura**
- **Rodrigo Cesar Barros Da Silva**
- **Wictor Eduardo Da Silva Nascimento**

---

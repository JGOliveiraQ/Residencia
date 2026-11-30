# EstocAí

Sistema web de gestão de estoque para distribuidoras e comércios. Reúne catálogo de produtos, categorias, fornecedores, movimentações, relatórios e controle de usuários em uma interface moderna e responsiva.

## Visão geral

- **Frontend:** Angular 20 com design system próprio, componentes standalone, signals e Reactive Forms.
- **Backend:** Java 21, Spring Boot 3.4, Spring Security com JWT, Spring Data JPA, Flyway e H2.
- **Relatórios:** exportação CSV gerada pelo backend.
- **Perfis:** administrador (acesso completo) e operador (rotina de estoque).

## Estrutura

```text
.
├── back/    API REST, regras de negócio e persistência
├── front/   aplicação Angular (EstocAí)
└── README.md
```

## Como executar

### Backend

Pré-requisitos: JDK 21 e Maven 3.9+.

```bash
cd back
mvn spring-boot:run
```

A API estará em `http://localhost:8080`. Swagger em `http://localhost:8080/swagger-ui/index.html` e console H2 em `http://localhost:8080/h2-console` (perfil `dev`).

### Frontend

Pré-requisitos: Node.js 22+ e npm.

```bash
cd front
npm install
npm start
```

Acesse `http://localhost:4200`.

## Credenciais iniciais

- **E-mail:** `admin@exemplo.com`
- **Senha:** `admin123456`

As credenciais e a chave JWT podem ser configuradas pelas variáveis de ambiente do backend (`INITIAL_ADMIN_*` e `JWT_SECRET`).

## Principais recursos

- Painel com indicadores, saúde do estoque e últimas movimentações.
- Cadastro e gestão de produtos, categorias e fornecedores.
- Entradas, saídas e ajustes de estoque com rastreabilidade.
- Alertas de estoque baixo e itens esgotados.
- Relatórios CSV de estoque completo e estoque baixo.
- Administração de usuários e permissões.

## Endpoints principais

- `POST /api/auth/login` e `GET /api/auth/me`
- `/api/categories`, `/api/products`, `/api/suppliers`
- `/api/stock-movements` (entradas, saídas e ajustes)
- `/api/dashboard/summary`
- `/api/users`
- `/api/reports/stock` e `/api/reports/low-stock`

Todas as rotas, exceto login, Swagger e console de desenvolvimento, exigem JWT Bearer. Operações administrativas são restritas ao perfil `ADMIN`.

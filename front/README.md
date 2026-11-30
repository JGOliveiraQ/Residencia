# EstocAí — Frontend

Aplicação Angular 20 para gestão de estoque, com interface responsiva, design system próprio e integração com a API REST do EstocAí.

![Angular](https://img.shields.io/badge/Angular-20-DD0031?style=for-the-badge&logo=angular)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![SCSS](https://img.shields.io/badge/SCSS-CC6699?style=for-the-badge&logo=sass&logoColor=white)

## Sobre

O **EstocAí** centraliza o controle de produtos, categorias, fornecedores, movimentações, relatórios e usuários. A interface foi construída com Angular standalone components, signals, Reactive Forms e um design system em SCSS, sem dependência de bibliotecas visuais externas.

## Funcionalidades

- Autenticação com JWT e controle de acesso por perfil.
- Painel com indicadores, saúde do estoque, reposição necessária e atividades recentes.
- Catálogo de produtos com busca, filtros, status e formulários em drawer.
- Gestão de categorias e fornecedores.
- Entradas, saídas e ajustes de estoque com prévia de saldo.
- Relatórios CSV de estoque completo e estoque baixo.
- Administração de usuários.
- Layout responsivo com navegação lateral, toasts e confirmações.

## Tecnologias

| Tecnologia | Finalidade |
|---|---|
| Angular 20 | Framework frontend |
| TypeScript | Linguagem |
| Signals | Estado reativo |
| Reactive Forms | Formulários |
| SCSS | Design system e estilos |
| HttpClient | Integração com a API |
| JWT | Autenticação |

## Arquitetura

```text
src/app/
├── core/
│   ├── models.ts      contratos da API
│   ├── session.ts     autenticação, guards e interceptor
│   └── ui.ts          toasts, confirmação e formatadores
├── shared/
│   ├── drawer.ts      painel lateral reutilizável
│   └── icon.ts        ícones SVG
├── pages/
│   ├── login.ts
│   ├── shell.ts
│   ├── dashboard.ts
│   ├── products.ts
│   ├── categories.ts
│   ├── suppliers.ts
│   ├── movements.ts
│   ├── reports.ts
│   └── users.ts
├── app.ts
└── main.ts
```

O design system fica em `src/styles.scss` e o sprite SVG de ícones em `src/index.html`.

## Como executar

Pré-requisitos: Node.js 22+ e npm, com o backend disponível em `http://localhost:8080`.

```bash
npm install
npm start
```

Acesse `http://localhost:4200`.

Credenciais iniciais:

- **E-mail:** `admin@exemplo.com`
- **Senha:** `admin123456`

## Build

```bash
npm run build
```

Os arquivos são gerados em `dist/estocai`.

## Integração com a API

Durante o desenvolvimento, `proxy.conf.json` encaminha `/api` para `http://localhost:8080`.

| Endpoint | Funcionalidade |
|---|---|
| `/api/auth/login` | Autenticação |
| `/api/auth/me` | Usuário autenticado |
| `/api/products` | Produtos |
| `/api/categories` | Categorias |
| `/api/suppliers` | Fornecedores |
| `/api/users` | Usuários |
| `/api/stock-movements` | Movimentações |
| `/api/dashboard/summary` | Indicadores |
| `/api/reports/stock` | Relatório de estoque |
| `/api/reports/low-stock` | Relatório de estoque baixo |

Documentação da API: `http://localhost:8080/swagger-ui/index.html`.

## Segurança

- Token armazenado em `sessionStorage`.
- Interceptor adiciona o token Bearer às requisições.
- Guards protegem rotas autenticadas e administrativas.
- O backend valida permissões e regras de negócio.

---

**EstocAí** — Tecnologia aplicada à gestão de estoque.

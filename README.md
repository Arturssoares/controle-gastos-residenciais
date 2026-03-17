# Controle de Gastos Residenciais

Aplicacao full stack para controle de gastos residenciais, separada entre `Web API` em .NET e `frontend` em React + TypeScript.

## Visao geral

O projeto foi estruturado para um fluxo realista de cadastro, lancamentos e acompanhamento financeiro por usuario autenticado, com foco em:

- regras de negocio implementadas no backend;
- separacao clara entre frontend, API e persistencia;
- autenticacao com usuario, senha e JWT Bearer oficial do ASP.NET Core;
- banco SQLite local com migrations versionadas e relacionamentos explicitos;
- testes automatizados de backend cobrindo cenarios criticos;
- execucao simples localmente via VS Code ou terminal.

## Stack

- Backend: C# + ASP.NET Core Web API (`net10.0`)
- Frontend: React + TypeScript + Vite
- Persistencia: SQLite em arquivo local
- Autenticacao: JWT Bearer
- Testes backend: xUnit + `WebApplicationFactory`

## Funcionalidades

### Pessoas

- criar, listar, editar e excluir;
- dados isolados por usuario autenticado;
- `Id` gerado automaticamente;
- `Nome` com limite de 200 caracteres;
- `Idade` obrigatoria;
- ao excluir uma pessoa, todas as transacoes dela sao removidas.

### Categorias

- criar e listar;
- dados isolados por usuario autenticado;
- `Id` gerado automaticamente;
- `Descricao` com limite de 400 caracteres;
- `Finalidade`: `Expense`, `Income` ou `Both`.

### Transacoes

- criar e listar;
- dados isolados por usuario autenticado;
- `Id` gerado automaticamente;
- `Descricao` com limite de 400 caracteres;
- `Valor` positivo;
- `Tipo`: `Expense` ou `Income`;
- associacao obrigatoria com pessoa e categoria;
- menor de idade so pode ter transacao do tipo `Expense`;
- categoria so pode ser usada se sua finalidade for compativel com o tipo da transacao.

### Relatorios

- totais por pessoa com receitas, despesas e saldo;
- total geral de todas as pessoas;
- totais por categoria com receitas, despesas e saldo;
- total geral de todas as categorias;
- exportacao do relatorio em PDF pelo frontend.

### Autenticacao

- cadastro com `usuario` e `senha`;
- login com retorno de token JWT;
- endpoints de negocio protegidos por autenticacao;
- sessao mantida apenas durante a execucao atual do navegador.

## Arquitetura

O detalhamento completo esta em [architecture.md](d:/Projects/ControleGastosResidenciais/docs/architecture.md).

```mermaid
flowchart LR
    UI[React + TypeScript] -->|HTTP + JWT| API[ASP.NET Core Web API]
    API --> SERVICE[HouseholdBudgetService]
    SERVICE --> DB[(SQLite local)]
```

## Principais decisoes tecnicas

### Backend

- a regra de negocio foi centralizada em `HouseholdBudgetService`;
- os controllers ficaram finos, delegando decisao ao servico;
- a autenticacao usa `JWT Bearer` oficial do ASP.NET Core, com validacao de issuer, audience, chave e expiracao;
- a persistencia usa SQLite em arquivo local para manter a execucao simples sem depender de servidor externo, com chaves estrangeiras e migrations versionadas;
- o banco passou a usar migrations versionadas em vez de `EnsureCreated`;
- excecoes de dominio sao convertidas em respostas HTTP consistentes.

### Frontend

- o dashboard recarrega os dados a partir da API apos mutacoes para refletir o estado persistido;
- a interface antecipa parte das regras do backend para reduzir erros de uso;
- a aplicacao tem tela de login/cadastro, notificacoes e exportacao de PDF;
- o token JWT e enviado automaticamente nas chamadas protegidas;
- o layout foi pensado para funcionar bem em desktop e mobile.

## Regras de negocio implementadas

- pessoa menor de 18 anos nao pode ter receita;
- categoria `Expense` nao aceita receita;
- categoria `Income` nao aceita despesa;
- categoria `Both` aceita ambos os tipos;
- exclusao de pessoa remove transacoes relacionadas;
- ao editar uma pessoa para idade menor de 18, a API impede a alteracao se ja existirem receitas vinculadas.

## Como executar

### 1. Pelo VS Code

O jeito mais simples de executar o projeto e usar a configuracao de `Run and Debug` incluida no repositorio:

1. abra a pasta do projeto no VS Code;
2. va em `Run and Debug`;
3. selecione `Full Stack`;
4. pressione `F5`.

Isso inicia:

- a API em `http://localhost:5142/swagger`;
- o frontend em `http://127.0.0.1:5173`.

### 2. Pelo terminal

#### Backend

```powershell
$env:DOTNET_CLI_HOME='d:\Projects\ControleGastosResidenciais'
$env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE='1'
dotnet tool restore
dotnet restore .\ControleGastosResidenciais.slnx /p:RestoreIgnoreFailedSources=true
dotnet dotnet-ef database update --project .\backend\ControleGastosResidenciais.WebApi\ControleGastosResidenciais.WebApi.csproj --startup-project .\backend\ControleGastosResidenciais.WebApi\ControleGastosResidenciais.WebApi.csproj
dotnet run --project .\backend\ControleGastosResidenciais.WebApi\ControleGastosResidenciais.WebApi.csproj
```

API padrao: `http://localhost:5142`

#### Frontend

```powershell
cd .\frontend
npm install
$env:VITE_API_BASE_URL='http://localhost:5142/api'
npm run dev
```

Frontend padrao: `http://localhost:5173`

### 3. Primeiro acesso

Ao abrir o frontend, crie uma conta com usuario e senha. O cadastro retorna a sessao autenticada e libera o painel.

## Build e testes

### Backend

```powershell
dotnet build .\ControleGastosResidenciais.slnx --no-restore /p:RestoreIgnoreFailedSources=true
dotnet test .\ControleGastosResidenciais.slnx /p:RestoreIgnoreFailedSources=true
```

### Frontend

```powershell
cd .\frontend
npm run build
```

## Endpoints

### Autenticacao

- `POST /api/auth/register`
- `POST /api/auth/login`

### Pessoas

- `GET /api/people`
- `POST /api/people`
- `PUT /api/people/{id}`
- `DELETE /api/people/{id}`

### Categorias

- `GET /api/categories`
- `POST /api/categories`

### Transacoes

- `GET /api/transactions`
- `POST /api/transactions`

### Relatorios

- `GET /api/reports/people-totals`
- `GET /api/reports/category-totals`

## Persistencia

Os dados ficam em um banco SQLite local:

- `backend/ControleGastosResidenciais.WebApi/App_Data/controle-gastos.db`

As migrations ficam em:

- `backend/ControleGastosResidenciais.WebApi/Persistence/Migrations`

## Testes automatizados

O projeto possui testes de integracao cobrindo cenarios centrais do backend:

- cadastro com geracao de sessao autenticada;
- acesso a endpoint protegido com token valido;
- bloqueio de receita para menor de idade;
- bloqueio de categoria incompativel com o tipo da transacao;
- exclusao de pessoa com remocao das transacoes relacionadas.

## Qualidade

- workflow de CI em `.github/workflows/ci.yml`;
- build do backend;
- build do frontend;
- execucao automatizada dos testes de backend.

## Arquivos principais

- [Program.cs](d:/Projects/ControleGastosResidenciais/backend/ControleGastosResidenciais.WebApi/Program.cs)
- [HouseholdBudgetService.cs](d:/Projects/ControleGastosResidenciais/backend/ControleGastosResidenciais.WebApi/Services/HouseholdBudgetService.cs)
- [AppDbContext.cs](d:/Projects/ControleGastosResidenciais/backend/ControleGastosResidenciais.WebApi/Persistence/AppDbContext.cs)
- [ApiIntegrationTests.cs](d:/Projects/ControleGastosResidenciais/backend/ControleGastosResidenciais.WebApi.Tests/ApiIntegrationTests.cs)
- [App.tsx](d:/Projects/ControleGastosResidenciais/frontend/src/App.tsx)
- [Dashboard.tsx](d:/Projects/ControleGastosResidenciais/frontend/src/components/Dashboard.tsx)

## Tradeoffs conhecidos

- o projeto continua usando SQLite local para manter a avaliacao simples e reproducivel;
- nao foi implementado refresh token nem fluxo de recuperacao de senha;
- o frontend nao possui suite automatizada de testes neste momento;
- as origens CORS estao restritas ao frontend local configurado no ambiente de desenvolvimento.

## Melhorias futuras

- adicionar refresh token e renovacao de sessao;
- restringir CORS por ambiente;
- incluir testes automatizados de frontend;
- adicionar filtros por periodo nas transacoes;
- evoluir o backend para multiplos provedores de banco quando houver necessidade real de producao.


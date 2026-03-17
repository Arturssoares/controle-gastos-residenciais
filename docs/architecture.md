# Arquitetura

## Visao geral

O projeto foi separado em duas aplicacoes independentes:

- `backend/ControleGastosResidenciais.WebApi`: ASP.NET Core Web API responsavel por autenticacao, regras de negocio, persistencia e endpoints REST.
- `frontend`: React + TypeScript responsavel pela experiencia de uso, formularios, consultas consolidadas e exportacao de PDF.

## Diagrama de componentes

```mermaid
flowchart LR
    UI[Frontend React + TypeScript]
    API[ASP.NET Core Web API]
    AUTH[JWT Bearer]
    SERVICE[HouseholdBudgetService]
    DB[(SQLite + EF Core)]

    UI -->|HTTP /api| API
    API --> AUTH
    API --> SERVICE
    SERVICE --> DB
```

## Diagrama de dominio

```mermaid
classDiagram
    class AppUser {
      Guid Id
      string UserName
    }

    class Person {
      Guid Id
      string Name
      int Age
      Guid OwnerUserId
    }

    class Category {
      Guid Id
      string Description
      CategoryPurpose Purpose
      Guid OwnerUserId
    }

    class FinancialTransaction {
      Guid Id
      string Description
      decimal Amount
      TransactionType Type
      Guid CategoryId
      Guid PersonId
      Guid OwnerUserId
    }

    AppUser "1" --> "0..*" Person : possui
    AppUser "1" --> "0..*" Category : possui
    AppUser "1" --> "0..*" FinancialTransaction : possui
    Person "1" --> "0..*" FinancialTransaction : recebe
    Category "1" --> "0..*" FinancialTransaction : classifica
```

## Persistencia

A API usa EF Core com SQLite local em arquivo e migrations versionadas.

- o schema possui relacionamentos explicitos entre usuarios, pessoas, categorias e transacoes;
- a integridade principal e garantida por chaves estrangeiras no banco e por validacoes no servico de dominio;
- o bootstrap aplica migrations automaticamente na inicializacao.

## Regras criticas

- exclusao de pessoa remove as transacoes vinculadas antes da remocao da entidade;
- pessoa menor de 18 anos nao pode receber transacao do tipo receita;
- categoria precisa aceitar o tipo informado na transacao;
- todos os dados de dominio sao isolados por usuario autenticado;
- totais por pessoa e categoria sao calculados a partir do conjunto persistido no banco SQLite.

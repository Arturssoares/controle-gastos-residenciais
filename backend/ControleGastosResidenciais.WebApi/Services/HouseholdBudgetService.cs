using ControleGastosResidenciais.WebApi.Contracts.Categories;
using ControleGastosResidenciais.WebApi.Contracts.People;
using ControleGastosResidenciais.WebApi.Contracts.Reports;
using ControleGastosResidenciais.WebApi.Contracts.Transactions;
using ControleGastosResidenciais.WebApi.Domain;
using ControleGastosResidenciais.WebApi.Exceptions;
using ControleGastosResidenciais.WebApi.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ControleGastosResidenciais.WebApi.Services;

public sealed class HouseholdBudgetService(AppDbContext database)
{
    public async Task<IReadOnlyCollection<Person>> GetPeopleAsync(Guid userId, CancellationToken cancellationToken)
    {
        return await database.People
            .AsNoTracking()
            .Where(person => person.OwnerUserId == userId)
            .OrderBy(person => person.Name)
            .ToArrayAsync(cancellationToken);
    }

    public async Task<Person> CreatePersonAsync(Guid userId, CreatePersonRequest request, CancellationToken cancellationToken)
    {
        var person = new Person
        {
            Id = Guid.NewGuid(),
            OwnerUserId = userId,
            Name = NormalizeText(request.Name, 200, "Nome"),
            Age = request.Age
        };

        database.People.Add(person);
        await database.SaveChangesAsync(cancellationToken);
        return person;
    }

    public async Task<Person> UpdatePersonAsync(Guid userId, Guid id, UpdatePersonRequest request, CancellationToken cancellationToken)
    {
        var person = await database.People.SingleOrDefaultAsync(
            p => p.Id == id && p.OwnerUserId == userId,
            cancellationToken) ?? throw new ApiException("Pessoa nao encontrada.", StatusCodes.Status404NotFound);

        person.Name = NormalizeText(request.Name, 200, "Nome");
        person.Age = request.Age;

        var hasInvalidIncome = await database.Transactions.AnyAsync(
            transaction =>
                transaction.OwnerUserId == userId &&
                transaction.PersonId == id &&
                transaction.Type == TransactionType.Income &&
                request.Age < 18,
            cancellationToken);

        if (hasInvalidIncome)
        {
            throw new ApiException(
                "Esta alteracao deixaria receitas vinculadas a uma pessoa menor de idade. Ajuste as transacoes antes de reduzir a idade.",
                StatusCodes.Status400BadRequest);
        }

        await database.SaveChangesAsync(cancellationToken);
        return person;
    }

    public async Task DeletePersonAsync(Guid userId, Guid id, CancellationToken cancellationToken)
    {
        var person = await database.People.SingleOrDefaultAsync(
            p => p.Id == id && p.OwnerUserId == userId,
            cancellationToken) ?? throw new ApiException("Pessoa nao encontrada.", StatusCodes.Status404NotFound);

        var transactions = await database.Transactions
            .Where(transaction => transaction.OwnerUserId == userId && transaction.PersonId == id)
            .ToListAsync(cancellationToken);

        database.Transactions.RemoveRange(transactions);
        database.People.Remove(person);
        await database.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyCollection<Category>> GetCategoriesAsync(Guid userId, CancellationToken cancellationToken)
    {
        return await database.Categories
            .AsNoTracking()
            .Where(category => category.OwnerUserId == userId)
            .OrderBy(category => category.Description)
            .ToArrayAsync(cancellationToken);
    }

    public async Task<Category> CreateCategoryAsync(Guid userId, CreateCategoryRequest request, CancellationToken cancellationToken)
    {
        EnsureEnumDefined(request.Purpose, nameof(request.Purpose));

        var category = new Category
        {
            Id = Guid.NewGuid(),
            OwnerUserId = userId,
            Description = NormalizeText(request.Description, 400, "Descricao"),
            Purpose = request.Purpose
        };

        database.Categories.Add(category);
        await database.SaveChangesAsync(cancellationToken);
        return category;
    }

    public async Task<IReadOnlyCollection<FinancialTransaction>> GetTransactionsAsync(Guid userId, CancellationToken cancellationToken)
    {
        return await database.Transactions
            .AsNoTracking()
            .Where(transaction => transaction.OwnerUserId == userId)
            .OrderByDescending(transaction => transaction.Id)
            .ToArrayAsync(cancellationToken);
    }

    public async Task<FinancialTransaction> CreateTransactionAsync(Guid userId, CreateTransactionRequest request, CancellationToken cancellationToken)
    {
        EnsureEnumDefined(request.Type, nameof(request.Type));

        var person = await database.People.SingleOrDefaultAsync(
            p => p.Id == request.PersonId && p.OwnerUserId == userId,
            cancellationToken) ?? throw new ApiException("Pessoa nao encontrada.", StatusCodes.Status404NotFound);

        var category = await database.Categories.SingleOrDefaultAsync(
            c => c.Id == request.CategoryId && c.OwnerUserId == userId,
            cancellationToken) ?? throw new ApiException("Categoria nao encontrada.", StatusCodes.Status404NotFound);

        if (person.Age < 18 && request.Type == TransactionType.Income)
        {
            throw new ApiException("Menores de idade so podem receber transacoes do tipo despesa.", StatusCodes.Status400BadRequest);
        }

        if (!CategoryAllowsTransaction(category.Purpose, request.Type))
        {
            throw new ApiException("A categoria selecionada nao aceita o tipo informado para a transacao.", StatusCodes.Status400BadRequest);
        }

        if (request.Amount <= 0)
        {
            throw new ApiException("O valor da transacao deve ser positivo.", StatusCodes.Status400BadRequest);
        }

        var transaction = new FinancialTransaction
        {
            Id = Guid.NewGuid(),
            OwnerUserId = userId,
            Description = NormalizeText(request.Description, 400, "Descricao"),
            Amount = request.Amount,
            Type = request.Type,
            CategoryId = request.CategoryId,
            PersonId = request.PersonId
        };

        database.Transactions.Add(transaction);
        await database.SaveChangesAsync(cancellationToken);
        return transaction;
    }

    public async Task<TotalsSummaryResponse<PersonTotalsResponse>> GetTotalsByPersonAsync(Guid userId, CancellationToken cancellationToken)
    {
        var people = await database.People
            .AsNoTracking()
            .Where(person => person.OwnerUserId == userId)
            .OrderBy(person => person.Name)
            .ToArrayAsync(cancellationToken);

        var transactions = await database.Transactions
            .AsNoTracking()
            .Where(transaction => transaction.OwnerUserId == userId)
            .ToArrayAsync(cancellationToken);

        var items = people
            .Select(person =>
            {
                var personTransactions = transactions.Where(transaction => transaction.PersonId == person.Id);
                var totalIncome = personTransactions.Where(t => t.Type == TransactionType.Income).Sum(t => t.Amount);
                var totalExpense = personTransactions.Where(t => t.Type == TransactionType.Expense).Sum(t => t.Amount);

                return new PersonTotalsResponse
                {
                    PersonId = person.Id,
                    PersonName = person.Name,
                    TotalIncome = totalIncome,
                    TotalExpense = totalExpense,
                    Balance = totalIncome - totalExpense
                };
            })
            .ToArray();

        return BuildSummary(items, item => item.TotalIncome, item => item.TotalExpense);
    }

    public async Task<TotalsSummaryResponse<CategoryTotalsResponse>> GetTotalsByCategoryAsync(Guid userId, CancellationToken cancellationToken)
    {
        var categories = await database.Categories
            .AsNoTracking()
            .Where(category => category.OwnerUserId == userId)
            .OrderBy(category => category.Description)
            .ToArrayAsync(cancellationToken);

        var transactions = await database.Transactions
            .AsNoTracking()
            .Where(transaction => transaction.OwnerUserId == userId)
            .ToArrayAsync(cancellationToken);

        var items = categories
            .Select(category =>
            {
                var categoryTransactions = transactions.Where(transaction => transaction.CategoryId == category.Id);
                var totalIncome = categoryTransactions.Where(t => t.Type == TransactionType.Income).Sum(t => t.Amount);
                var totalExpense = categoryTransactions.Where(t => t.Type == TransactionType.Expense).Sum(t => t.Amount);

                return new CategoryTotalsResponse
                {
                    CategoryId = category.Id,
                    CategoryDescription = category.Description,
                    TotalIncome = totalIncome,
                    TotalExpense = totalExpense,
                    Balance = totalIncome - totalExpense
                };
            })
            .ToArray();

        return BuildSummary(items, item => item.TotalIncome, item => item.TotalExpense);
    }

    private static TotalsSummaryResponse<TItem> BuildSummary<TItem>(
        IReadOnlyCollection<TItem> items,
        Func<TItem, decimal> incomeSelector,
        Func<TItem, decimal> expenseSelector)
    {
        var totalIncome = items.Sum(incomeSelector);
        var totalExpense = items.Sum(expenseSelector);

        return new TotalsSummaryResponse<TItem>
        {
            Items = items,
            TotalIncome = totalIncome,
            TotalExpense = totalExpense,
            Balance = totalIncome - totalExpense
        };
    }

    private static bool CategoryAllowsTransaction(CategoryPurpose purpose, TransactionType type)
    {
        return purpose switch
        {
            CategoryPurpose.Both => true,
            CategoryPurpose.Expense when type == TransactionType.Expense => true,
            CategoryPurpose.Income when type == TransactionType.Income => true,
            _ => false
        };
    }

    private static string NormalizeText(string value, int maxLength, string fieldName)
    {
        var trimmed = value.Trim();
        if (string.IsNullOrWhiteSpace(trimmed))
        {
            throw new ApiException($"O campo {fieldName} e obrigatorio.", StatusCodes.Status400BadRequest);
        }

        if (trimmed.Length > maxLength)
        {
            throw new ApiException($"O campo {fieldName} deve possuir no maximo {maxLength} caracteres.", StatusCodes.Status400BadRequest);
        }

        return trimmed;
    }

    private static void EnsureEnumDefined<TEnum>(TEnum value, string fieldName)
        where TEnum : struct, Enum
    {
        if (!Enum.IsDefined(value))
        {
            throw new ApiException($"O valor informado para {fieldName} e invalido.", StatusCodes.Status400BadRequest);
        }
    }
}

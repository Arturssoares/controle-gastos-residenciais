using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace ControleGastosResidenciais.WebApi.Tests;

public sealed class ApiIntegrationTests : IClassFixture<HouseholdBudgetApiFactory>
{
    private readonly HouseholdBudgetApiFactory _factory;
    private readonly HttpClient _client;

    public ApiIntegrationTests(HouseholdBudgetApiFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Register_CreatesSession_And_AllowsAccessToProtectedEndpoint()
    {
        var session = await RegisterAsync("maria", "Senha12345");

        session.Token.ShouldNotBeNullOrWhiteSpace();
        session.User.UserName.ShouldBe("maria");

        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/people");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", session.Token);

        using var response = await _client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task ProtectedEndpoint_WithoutToken_ReturnsUnauthorized()
    {
        using var response = await _client.GetAsync("/api/people");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_WithInvalidPassword_ReturnsUnauthorized()
    {
        await RegisterAsync("lucas", "Senha12345");

        using var response = await _client.PostAsJsonAsync("/api/auth/login", new
        {
            userName = "lucas",
            password = "SenhaErrada123"
        });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var error = await response.Content.ReadFromJsonAsync<ApiErrorResponse>();
        Assert.NotNull(error);
        Assert.Contains("Usuario ou senha invalidos", error!.Message);
    }

    [Fact]
    public async Task Register_WithDuplicateUserNameIgnoringCase_ReturnsConflict()
    {
        await RegisterAsync("Carla", "Senha12345");

        using var response = await _client.PostAsJsonAsync("/api/auth/register", new
        {
            userName = "carla",
            password = "OutraSenha123"
        });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var error = await response.Content.ReadFromJsonAsync<ApiErrorResponse>();
        Assert.NotNull(error);
        Assert.Contains("Nome de usuario", error!.Message);
    }

    [Fact]
    public async Task CreateTransaction_BlocksIncomeForMinor()
    {
        var session = await RegisterAsync("joao", "Senha12345");
        using var authenticated = CreateAuthenticatedClient(session.Token);

        var person = await PostAsync<PersonResponse>(authenticated, "/api/people", new
        {
            name = "Pedro",
            age = 15
        });

        var category = await PostAsync<CategoryResponse>(authenticated, "/api/categories", new
        {
            description = "Salario",
            purpose = "Income"
        });

        using var response = await authenticated.PostAsJsonAsync("/api/transactions", new
        {
            description = "Pagamento",
            amount = 1500.00m,
            type = "Income",
            categoryId = category.Id,
            personId = person.Id
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var error = await response.Content.ReadFromJsonAsync<ApiErrorResponse>();
        Assert.NotNull(error);
        Assert.Contains("Menores de idade", error!.Message);
    }

    [Fact]
    public async Task DeletePerson_RemovesRelatedTransactions()
    {
        var session = await RegisterAsync("ana", "Senha12345");
        using var authenticated = CreateAuthenticatedClient(session.Token);

        var person = await PostAsync<PersonResponse>(authenticated, "/api/people", new
        {
            name = "Ana",
            age = 30
        });

        var category = await PostAsync<CategoryResponse>(authenticated, "/api/categories", new
        {
            description = "Mercado",
            purpose = "Expense"
        });

        await PostAsync<TransactionResponse>(authenticated, "/api/transactions", new
        {
            description = "Compra do mes",
            amount = 350.75m,
            type = "Expense",
            categoryId = category.Id,
            personId = person.Id
        });

        using var deleteResponse = await authenticated.DeleteAsync($"/api/people/{person.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        var transactions = await authenticated.GetFromJsonAsync<List<TransactionResponse>>("/api/transactions");
        Assert.NotNull(transactions);
        Assert.Empty(transactions!);
    }

    [Fact]
    public async Task CreateTransaction_RejectsIncompatibleCategoryPurpose()
    {
        var session = await RegisterAsync("bia", "Senha12345");
        using var authenticated = CreateAuthenticatedClient(session.Token);

        var person = await PostAsync<PersonResponse>(authenticated, "/api/people", new
        {
            name = "Beatriz",
            age = 21
        });

        var category = await PostAsync<CategoryResponse>(authenticated, "/api/categories", new
        {
            description = "Moradia",
            purpose = "Expense"
        });

        using var response = await authenticated.PostAsJsonAsync("/api/transactions", new
        {
            description = "Renda extra",
            amount = 90.00m,
            type = "Income",
            categoryId = category.Id,
            personId = person.Id
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var error = await response.Content.ReadFromJsonAsync<ApiErrorResponse>();
        Assert.NotNull(error);
        Assert.Contains("categoria selecionada", error!.Message, StringComparison.OrdinalIgnoreCase);
    }

    private async Task<AuthResponse> RegisterAsync(string userName, string password)
    {
        using var response = await _client.PostAsJsonAsync("/api/auth/register", new
        {
            userName,
            password
        });

        response.EnsureSuccessStatusCode();
        var payload = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(payload);
        return payload!;
    }

    private HttpClient CreateAuthenticatedClient(string token)
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private static async Task<T> PostAsync<T>(HttpClient client, string path, object payload)
    {
        using var response = await client.PostAsJsonAsync(path, payload);
        response.EnsureSuccessStatusCode();

        var body = await response.Content.ReadFromJsonAsync<T>();
        Assert.NotNull(body);
        return body!;
    }

    public sealed record AuthResponse(string Token, DateTime ExpiresAtUtc, AuthUserResponse User);
    public sealed record AuthUserResponse(Guid Id, string UserName);
    public sealed record ApiErrorResponse(string Message);
    public sealed record PersonResponse(Guid Id, Guid OwnerUserId, string Name, int Age);
    public sealed record CategoryResponse(Guid Id, Guid OwnerUserId, string Description, string Purpose);
    public sealed record TransactionResponse(Guid Id, Guid OwnerUserId, string Description, decimal Amount, string Type, Guid CategoryId, Guid PersonId);
}

internal static class Assertions
{
    public static void ShouldNotBeNullOrWhiteSpace(this string? value)
    {
        Assert.False(string.IsNullOrWhiteSpace(value));
    }

    public static void ShouldBe(this string? actual, string expected)
    {
        Assert.Equal(expected, actual);
    }
}

using System.Text.Json.Serialization;

namespace ControleGastosResidenciais.WebApi.Domain;

public sealed class AppUser
{
    public Guid Id { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string PasswordSalt { get; set; } = string.Empty;

    [JsonIgnore]
    public ICollection<Person> People { get; set; } = [];

    [JsonIgnore]
    public ICollection<Category> Categories { get; set; } = [];

    [JsonIgnore]
    public ICollection<FinancialTransaction> Transactions { get; set; } = [];
}

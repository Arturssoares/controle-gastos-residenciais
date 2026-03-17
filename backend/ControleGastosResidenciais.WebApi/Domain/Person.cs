using System.Text.Json.Serialization;

namespace ControleGastosResidenciais.WebApi.Domain;

public sealed class Person
{
    public Guid Id { get; set; }
    public Guid OwnerUserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Age { get; set; }

    [JsonIgnore]
    public AppUser? OwnerUser { get; set; }

    [JsonIgnore]
    public ICollection<FinancialTransaction> Transactions { get; set; } = [];
}

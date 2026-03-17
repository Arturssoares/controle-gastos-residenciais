using System.Text.Json.Serialization;

namespace ControleGastosResidenciais.WebApi.Domain;

public sealed class FinancialTransaction
{
    public Guid Id { get; set; }
    public Guid OwnerUserId { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public TransactionType Type { get; set; }
    public Guid CategoryId { get; set; }
    public Guid PersonId { get; set; }

    [JsonIgnore]
    public AppUser? OwnerUser { get; set; }

    [JsonIgnore]
    public Category? Category { get; set; }

    [JsonIgnore]
    public Person? Person { get; set; }
}

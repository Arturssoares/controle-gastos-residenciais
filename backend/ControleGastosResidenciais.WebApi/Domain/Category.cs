using System.Text.Json.Serialization;

namespace ControleGastosResidenciais.WebApi.Domain;

public sealed class Category
{
    public Guid Id { get; set; }
    public Guid OwnerUserId { get; set; }
    public string Description { get; set; } = string.Empty;
    public CategoryPurpose Purpose { get; set; }

    [JsonIgnore]
    public AppUser? OwnerUser { get; set; }

    [JsonIgnore]
    public ICollection<FinancialTransaction> Transactions { get; set; } = [];
}

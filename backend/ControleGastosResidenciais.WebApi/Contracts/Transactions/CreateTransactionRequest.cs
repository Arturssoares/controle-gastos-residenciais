using System.ComponentModel.DataAnnotations;
using ControleGastosResidenciais.WebApi.Domain;

namespace ControleGastosResidenciais.WebApi.Contracts.Transactions;

public sealed class CreateTransactionRequest
{
    [Required]
    [MaxLength(400)]
    public string Description { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    [EnumDataType(typeof(TransactionType))]
    public TransactionType Type { get; set; }

    public Guid CategoryId { get; set; }
    public Guid PersonId { get; set; }
}

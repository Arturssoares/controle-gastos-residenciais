namespace ControleGastosResidenciais.WebApi.Contracts.Reports;

public sealed class PersonTotalsResponse
{
    public required Guid PersonId { get; init; }
    public required string PersonName { get; init; }
    public decimal TotalIncome { get; init; }
    public decimal TotalExpense { get; init; }
    public decimal Balance { get; init; }
}

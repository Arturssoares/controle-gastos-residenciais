namespace ControleGastosResidenciais.WebApi.Contracts.Reports;

public sealed class CategoryTotalsResponse
{
    public required Guid CategoryId { get; init; }
    public required string CategoryDescription { get; init; }
    public decimal TotalIncome { get; init; }
    public decimal TotalExpense { get; init; }
    public decimal Balance { get; init; }
}

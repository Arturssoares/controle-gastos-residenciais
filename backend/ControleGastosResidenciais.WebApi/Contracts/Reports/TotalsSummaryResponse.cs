namespace ControleGastosResidenciais.WebApi.Contracts.Reports;

public sealed class TotalsSummaryResponse<TItem>
{
    public required IReadOnlyCollection<TItem> Items { get; init; }
    public decimal TotalIncome { get; init; }
    public decimal TotalExpense { get; init; }
    public decimal Balance { get; init; }
}

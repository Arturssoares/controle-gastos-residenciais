using ControleGastosResidenciais.WebApi.Contracts.Transactions;
using ControleGastosResidenciais.WebApi.Extensions;
using ControleGastosResidenciais.WebApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ControleGastosResidenciais.WebApi.Controllers;

[ApiController]
[Authorize]
[Route("api/transactions")]
public sealed class TransactionsController(HouseholdBudgetService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> ListAsync(CancellationToken cancellationToken)
    {
        return Ok(await service.GetTransactionsAsync(User.GetRequiredUserId(), cancellationToken));
    }

    [HttpPost]
    public async Task<IActionResult> CreateAsync([FromBody] CreateTransactionRequest request, CancellationToken cancellationToken)
    {
        var transaction = await service.CreateTransactionAsync(User.GetRequiredUserId(), request, cancellationToken);
        return Created($"/api/transactions/{transaction.Id}", transaction);
    }
}

using ControleGastosResidenciais.WebApi.Extensions;
using ControleGastosResidenciais.WebApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ControleGastosResidenciais.WebApi.Controllers;

[ApiController]
[Authorize]
[Route("api/reports")]
public sealed class ReportsController(HouseholdBudgetService service) : ControllerBase
{
    [HttpGet("people-totals")]
    public async Task<IActionResult> GetPeopleTotalsAsync(CancellationToken cancellationToken)
    {
        return Ok(await service.GetTotalsByPersonAsync(User.GetRequiredUserId(), cancellationToken));
    }

    [HttpGet("category-totals")]
    public async Task<IActionResult> GetCategoryTotalsAsync(CancellationToken cancellationToken)
    {
        return Ok(await service.GetTotalsByCategoryAsync(User.GetRequiredUserId(), cancellationToken));
    }
}

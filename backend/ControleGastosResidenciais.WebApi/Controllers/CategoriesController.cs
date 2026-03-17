using ControleGastosResidenciais.WebApi.Contracts.Categories;
using ControleGastosResidenciais.WebApi.Extensions;
using ControleGastosResidenciais.WebApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ControleGastosResidenciais.WebApi.Controllers;

[ApiController]
[Authorize]
[Route("api/categories")]
public sealed class CategoriesController(HouseholdBudgetService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> ListAsync(CancellationToken cancellationToken)
    {
        return Ok(await service.GetCategoriesAsync(User.GetRequiredUserId(), cancellationToken));
    }

    [HttpPost]
    public async Task<IActionResult> CreateAsync([FromBody] CreateCategoryRequest request, CancellationToken cancellationToken)
    {
        var category = await service.CreateCategoryAsync(User.GetRequiredUserId(), request, cancellationToken);
        return Created($"/api/categories/{category.Id}", category);
    }
}

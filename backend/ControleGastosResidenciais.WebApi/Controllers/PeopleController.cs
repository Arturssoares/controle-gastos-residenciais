using ControleGastosResidenciais.WebApi.Contracts.People;
using ControleGastosResidenciais.WebApi.Extensions;
using ControleGastosResidenciais.WebApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ControleGastosResidenciais.WebApi.Controllers;

[ApiController]
[Authorize]
[Route("api/people")]
public sealed class PeopleController(HouseholdBudgetService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> ListAsync(CancellationToken cancellationToken)
    {
        return Ok(await service.GetPeopleAsync(User.GetRequiredUserId(), cancellationToken));
    }

    [HttpPost]
    public async Task<IActionResult> CreateAsync([FromBody] CreatePersonRequest request, CancellationToken cancellationToken)
    {
        var person = await service.CreatePersonAsync(User.GetRequiredUserId(), request, cancellationToken);
        return Created($"/api/people/{person.Id}", person);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateAsync(Guid id, [FromBody] UpdatePersonRequest request, CancellationToken cancellationToken)
    {
        return Ok(await service.UpdatePersonAsync(User.GetRequiredUserId(), id, request, cancellationToken));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        await service.DeletePersonAsync(User.GetRequiredUserId(), id, cancellationToken);
        return NoContent();
    }
}

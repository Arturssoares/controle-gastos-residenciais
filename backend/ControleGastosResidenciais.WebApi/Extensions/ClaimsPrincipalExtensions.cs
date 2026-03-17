using System.Security.Claims;
using ControleGastosResidenciais.WebApi.Exceptions;

namespace ControleGastosResidenciais.WebApi.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static Guid GetRequiredUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(value, out var userId))
        {
            throw new ApiException("Usuario autenticado invalido.", StatusCodes.Status401Unauthorized);
        }

        return userId;
    }
}

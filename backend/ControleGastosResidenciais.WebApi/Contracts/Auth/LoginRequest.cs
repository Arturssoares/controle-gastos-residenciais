using System.ComponentModel.DataAnnotations;

namespace ControleGastosResidenciais.WebApi.Contracts.Auth;

public sealed class LoginRequest
{
    [Required]
    [StringLength(50, MinimumLength = 3)]
    public string UserName { get; set; } = string.Empty;

    [Required]
    [StringLength(200, MinimumLength = 8)]
    public string Password { get; set; } = string.Empty;
}

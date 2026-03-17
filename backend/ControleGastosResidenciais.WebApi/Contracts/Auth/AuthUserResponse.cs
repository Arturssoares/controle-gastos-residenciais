namespace ControleGastosResidenciais.WebApi.Contracts.Auth;

public sealed class AuthUserResponse
{
    public Guid Id { get; set; }
    public string UserName { get; set; } = string.Empty;
}

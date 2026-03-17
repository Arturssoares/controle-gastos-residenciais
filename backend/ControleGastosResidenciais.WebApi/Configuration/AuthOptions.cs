namespace ControleGastosResidenciais.WebApi.Configuration;

public sealed class AuthOptions
{
    public const string SectionName = "Auth";

    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public string SigningKey { get; set; } = string.Empty;
    public int TokenLifetimeMinutes { get; set; } = 120;

    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(Issuer))
        {
            throw new InvalidOperationException("Auth:Issuer deve ser informado.");
        }

        if (string.IsNullOrWhiteSpace(Audience))
        {
            throw new InvalidOperationException("Auth:Audience deve ser informado.");
        }

        if (string.IsNullOrWhiteSpace(SigningKey) || SigningKey.Length < 32)
        {
            throw new InvalidOperationException("Auth:SigningKey deve ter ao menos 32 caracteres.");
        }

        if (TokenLifetimeMinutes <= 0)
        {
            throw new InvalidOperationException("Auth:TokenLifetimeMinutes deve ser maior que zero.");
        }
    }
}

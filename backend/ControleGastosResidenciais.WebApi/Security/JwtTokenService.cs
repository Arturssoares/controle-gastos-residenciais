using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using ControleGastosResidenciais.WebApi.Configuration;
using ControleGastosResidenciais.WebApi.Domain;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace ControleGastosResidenciais.WebApi.Security;

public sealed class JwtTokenService(IOptions<AuthOptions> options)
{
    private readonly AuthOptions _options = options.Value;
    private readonly JwtSecurityTokenHandler _tokenHandler = new();

    public (string Token, DateTime ExpiresAtUtc) GenerateToken(AppUser user)
    {
        var expiresAtUtc = DateTime.UtcNow.AddMinutes(_options.TokenLifetimeMinutes);
        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.SigningKey)),
            SecurityAlgorithms.HmacSha256);

        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(
            [
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.UserName),
                new Claim(JwtRegisteredClaimNames.UniqueName, user.UserName)
            ]),
            Issuer = _options.Issuer,
            Audience = _options.Audience,
            Expires = expiresAtUtc,
            SigningCredentials = credentials
        };

        var token = _tokenHandler.CreateToken(descriptor);
        return (_tokenHandler.WriteToken(token), expiresAtUtc);
    }
}

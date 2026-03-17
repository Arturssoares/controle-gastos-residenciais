using ControleGastosResidenciais.WebApi.Contracts.Auth;
using ControleGastosResidenciais.WebApi.Domain;
using ControleGastosResidenciais.WebApi.Exceptions;
using ControleGastosResidenciais.WebApi.Persistence;
using ControleGastosResidenciais.WebApi.Security;
using Microsoft.EntityFrameworkCore;

namespace ControleGastosResidenciais.WebApi.Services;

public sealed class AuthService(
    AppDbContext database,
    PasswordHasherService passwordHasher,
    JwtTokenService jwtTokenService)
{
    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken)
    {
        var normalizedUserName = NormalizeUserName(request.UserName);
        ValidatePassword(request.Password);

        var userExists = await database.Users.AnyAsync(
            user => user.UserName.ToLower() == normalizedUserName.ToLower(),
            cancellationToken);
        if (userExists)
        {
            throw new ApiException("Nome de usuario ja esta em uso.", StatusCodes.Status409Conflict);
        }

        var passwordData = passwordHasher.HashPassword(request.Password);
        var user = new AppUser
        {
            Id = Guid.NewGuid(),
            UserName = normalizedUserName,
            PasswordHash = passwordData.Hash,
            PasswordSalt = passwordData.Salt
        };

        database.Users.Add(user);
        await database.SaveChangesAsync(cancellationToken);

        return BuildAuthResponse(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var normalizedUserName = NormalizeUserName(request.UserName);
        var user = await database.Users.SingleOrDefaultAsync(
            item => item.UserName.ToLower() == normalizedUserName.ToLower(),
            cancellationToken);

        if (user is null || !passwordHasher.VerifyPassword(request.Password, user.PasswordHash, user.PasswordSalt))
        {
            throw new ApiException("Usuario ou senha invalidos.", StatusCodes.Status401Unauthorized);
        }

        return BuildAuthResponse(user);
    }

    private AuthResponse BuildAuthResponse(AppUser user)
    {
        var token = jwtTokenService.GenerateToken(user);
        return new AuthResponse
        {
            Token = token.Token,
            ExpiresAtUtc = token.ExpiresAtUtc,
            User = new AuthUserResponse
            {
                Id = user.Id,
                UserName = user.UserName
            }
        };
    }

    private static string NormalizeUserName(string userName)
    {
        var normalized = userName.Trim();
        if (string.IsNullOrWhiteSpace(normalized))
        {
            throw new ApiException("Nome de usuario e obrigatorio.", StatusCodes.Status400BadRequest);
        }

        if (normalized.Length < 3 || normalized.Length > 50)
        {
            throw new ApiException("Nome de usuario deve ter entre 3 e 50 caracteres.", StatusCodes.Status400BadRequest);
        }

        return normalized;
    }

    private static void ValidatePassword(string password)
    {
        if (string.IsNullOrWhiteSpace(password))
        {
            throw new ApiException("Senha e obrigatoria.", StatusCodes.Status400BadRequest);
        }

        if (password.Length < 8)
        {
            throw new ApiException("Senha deve ter pelo menos 8 caracteres.", StatusCodes.Status400BadRequest);
        }
    }
}

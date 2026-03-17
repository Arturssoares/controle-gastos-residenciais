using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace ControleGastosResidenciais.WebApi.Persistence;

public static class DatabaseBootstrapper
{
    public static async Task EnsureMigratedAsync(AppDbContext dbContext, CancellationToken cancellationToken = default)
    {
        if (await IsLegacyDatabaseAsync(dbContext, cancellationToken))
        {
            await dbContext.Database.EnsureDeletedAsync(cancellationToken);
        }

        await dbContext.Database.MigrateAsync(cancellationToken);
    }

    private static async Task<bool> IsLegacyDatabaseAsync(AppDbContext dbContext, CancellationToken cancellationToken)
    {
        var connectionString = dbContext.Database.GetConnectionString();
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            return false;
        }

        var builder = new SqliteConnectionStringBuilder(connectionString);
        if (string.IsNullOrWhiteSpace(builder.DataSource) || !File.Exists(builder.DataSource))
        {
            return false;
        }

        await using var connection = new SqliteConnection(connectionString);
        await connection.OpenAsync(cancellationToken);

        await using var command = connection.CreateCommand();
        command.CommandText = "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = '__EFMigrationsHistory';";
        var result = await command.ExecuteScalarAsync(cancellationToken);
        var hasMigrationsTable = Convert.ToInt32(result) > 0;

        if (hasMigrationsTable)
        {
            return false;
        }

        command.CommandText = "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name IN ('Users', 'People', 'Categories', 'Transactions');";
        result = await command.ExecuteScalarAsync(cancellationToken);
        var hasAppTables = Convert.ToInt32(result) > 0;

        return hasAppTables;
    }
}

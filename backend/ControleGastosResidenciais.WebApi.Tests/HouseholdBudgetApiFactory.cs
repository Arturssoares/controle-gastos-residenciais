using ControleGastosResidenciais.WebApi.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ControleGastosResidenciais.WebApi.Tests;

public sealed class HouseholdBudgetApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _databaseDirectory = Path.Combine(Path.GetTempPath(), "controle-gastos-tests", Guid.NewGuid().ToString("N"));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        Directory.CreateDirectory(_databaseDirectory);
        var databasePath = Path.Combine(_databaseDirectory, "test.db");
        var connectionString = $"Data Source={databasePath}";

        builder.UseEnvironment("Development");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.RemoveAll<AppDbContext>();
            services.AddDbContext<AppDbContext>(options => options.UseSqlite(connectionString));
        });
    }

    public Task InitializeAsync() => Task.CompletedTask;

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();

        for (var attempt = 0; attempt < 5; attempt++)
        {
            try
            {
                if (Directory.Exists(_databaseDirectory))
                {
                    Directory.Delete(_databaseDirectory, recursive: true);
                }

                return;
            }
            catch (IOException) when (attempt < 4)
            {
                await Task.Delay(150);
            }
            catch (UnauthorizedAccessException) when (attempt < 4)
            {
                await Task.Delay(150);
            }
            catch (IOException)
            {
                return;
            }
            catch (UnauthorizedAccessException)
            {
                return;
            }
        }
    }
}

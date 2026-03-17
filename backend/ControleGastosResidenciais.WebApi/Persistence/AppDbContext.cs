using ControleGastosResidenciais.WebApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace ControleGastosResidenciais.WebApi.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Person> People => Set<Person>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<FinancialTransaction> Transactions => Set<FinancialTransaction>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AppUser>(entity =>
        {
            entity.ToTable("Users");
            entity.HasKey(user => user.Id);
            entity.Property(user => user.UserName).HasMaxLength(50).IsRequired();
            entity.Property(user => user.PasswordHash).IsRequired();
            entity.Property(user => user.PasswordSalt).IsRequired();
            entity.HasIndex(user => user.UserName).IsUnique();
            entity.HasMany(user => user.People)
                .WithOne(person => person.OwnerUser)
                .HasForeignKey(person => person.OwnerUserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasMany(user => user.Categories)
                .WithOne(category => category.OwnerUser)
                .HasForeignKey(category => category.OwnerUserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasMany(user => user.Transactions)
                .WithOne(transaction => transaction.OwnerUser)
                .HasForeignKey(transaction => transaction.OwnerUserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Person>(entity =>
        {
            entity.ToTable("People");
            entity.HasKey(person => person.Id);
            entity.Property(person => person.Name).HasMaxLength(200).IsRequired();
            entity.HasIndex(person => new { person.OwnerUserId, person.Name });
            entity.HasMany(person => person.Transactions)
                .WithOne(transaction => transaction.Person)
                .HasForeignKey(transaction => transaction.PersonId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.ToTable("Categories");
            entity.HasKey(category => category.Id);
            entity.Property(category => category.Description).HasMaxLength(400).IsRequired();
            entity.HasIndex(category => new { category.OwnerUserId, category.Description });
            entity.HasMany(category => category.Transactions)
                .WithOne(transaction => transaction.Category)
                .HasForeignKey(transaction => transaction.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<FinancialTransaction>(entity =>
        {
            entity.ToTable("Transactions");
            entity.HasKey(transaction => transaction.Id);
            entity.Property(transaction => transaction.Description).HasMaxLength(400).IsRequired();
            entity.Property(transaction => transaction.Amount).HasColumnType("decimal(18,2)");
            entity.HasIndex(transaction => new { transaction.OwnerUserId, transaction.PersonId });
            entity.HasIndex(transaction => new { transaction.OwnerUserId, transaction.CategoryId });
        });
    }
}

using System.ComponentModel.DataAnnotations;

namespace ControleGastosResidenciais.WebApi.Contracts.People;

public sealed class CreatePersonRequest
{
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [Range(0, 150)]
    public int Age { get; set; }
}

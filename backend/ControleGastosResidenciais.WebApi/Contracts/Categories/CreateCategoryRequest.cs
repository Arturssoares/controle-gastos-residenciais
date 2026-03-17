using System.ComponentModel.DataAnnotations;
using ControleGastosResidenciais.WebApi.Domain;

namespace ControleGastosResidenciais.WebApi.Contracts.Categories;

public sealed class CreateCategoryRequest
{
    [Required]
    [MaxLength(400)]
    public string Description { get; set; } = string.Empty;

    [EnumDataType(typeof(CategoryPurpose))]
    public CategoryPurpose Purpose { get; set; }
}

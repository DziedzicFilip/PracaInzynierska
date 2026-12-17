using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using System.Reflection;
using System.Text.RegularExpressions;

namespace Api.Security;

/// <summary>
/// Globalny filtr MVC chroniący przed zapisem payloadów XSS (Stored XSS) w polach tekstowych DTO.
/// Pomija pola haseł (Password), które są hashowane przez ASP.NET Core Identity.
/// </summary>
public sealed partial class InputSecurityValidationFilter : IActionFilter
{
    private static readonly Regex DangerousXssPattern = BuildDangerousXssRegex();

    public void OnActionExecuting(ActionExecutingContext context)
    {
        foreach (var argument in context.ActionArguments.Values)
        {
            if (argument is null)
            {
                continue;
            }

            if (ContainsDangerousMarkup(argument, out var fieldName))
            {
                context.Result = new BadRequestObjectResult(new ProblemDetails
                {
                    Title = "Nieprawidłowe dane wejściowe",
                    Detail = $"Pole '{fieldName}' zawiera niedozwolone znaczniki HTML lub kod skryptowy.",
                    Status = StatusCodes.Status400BadRequest
                });
                return;
            }
        }
    }

    public void OnActionExecuted(ActionExecutedContext context)
    {
    }

    private static bool ContainsDangerousMarkup(object target, out string fieldName)
    {
        fieldName = string.Empty;

        if (target is string str)
        {
            if (IsDangerousString(str))
            {
                fieldName = "value";
                return true;
            }

            return false;
        }

        var type = target.GetType();
        if (type.IsPrimitive || type.IsEnum || type == typeof(decimal) ||
            type == typeof(DateTime) || type == typeof(DateOnly) || type == typeof(TimeOnly) ||
            type == typeof(Guid))
        {
            return false;
        }

        foreach (var prop in type.GetProperties(BindingFlags.Public | BindingFlags.Instance))
        {
            if (!prop.CanRead || prop.PropertyType != typeof(string))
            {
                continue;
            }

            if (prop.Name.Contains("Password", StringComparison.OrdinalIgnoreCase) ||
                prop.Name.Contains("Token", StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            if (prop.GetValue(target) is string value && IsDangerousString(value))
            {
                fieldName = prop.Name;
                return true;
            }
        }

        return false;
    }

    public static bool IsDangerousString(string value) =>
        !string.IsNullOrWhiteSpace(value) && DangerousXssPattern.IsMatch(value);

    [GeneratedRegex(
        @"<\s*/?\s*(script|iframe|object|embed|applet|form|svg|math|link|meta|style)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text/html|on(error|load|click|mouseover|focus|blur|submit)\s*=",
        RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex BuildDangerousXssRegex();
}

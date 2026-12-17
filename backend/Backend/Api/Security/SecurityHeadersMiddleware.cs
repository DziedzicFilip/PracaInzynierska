namespace Api.Security;

/// <summary>
/// Middleware dodający nagłówki bezpieczeństwa HTTP chroniące przed XSS, Clickjackingiem i MIME-sniffingiem.
/// </summary>
public sealed class SecurityHeadersMiddleware
{
    private readonly RequestDelegate _next;

    public SecurityHeadersMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var headers = context.Response.Headers;

        headers["X-Content-Type-Options"] = "nosniff";
        headers["X-Frame-Options"] = "DENY";
        headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
        headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()";
        headers["X-Permitted-Cross-Domain-Policies"] = "none";

        var isSwagger = context.Request.Path.StartsWithSegments("/swagger", StringComparison.OrdinalIgnoreCase);
        if (!isSwagger)
        {
            headers["Content-Security-Policy"] =
                "default-src 'self'; " +
                "script-src 'self'; " +
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                "font-src 'self' https://fonts.gstatic.com data:; " +
                "img-src 'self' data:; " +
                "connect-src 'self' http://localhost:5155 https://localhost:5155 https://zarzadzanie-przedszkolem.runasp.net http://zarzadzanie-przedszkolem.runasp.net; " +
                "object-src 'none'; " +
                "base-uri 'self'; " +
                "frame-ancestors 'none';";
        }

        if (context.Request.Path.StartsWithSegments("/api/auth", StringComparison.OrdinalIgnoreCase))
        {
            headers["Cache-Control"] = "no-store, no-cache, must-revalidate";
            headers["Pragma"] = "no-cache";
        }

        await _next(context);
    }
}

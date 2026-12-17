using Api.Security;

namespace Api.UnitTests;

public class SecurityValidationTests
{
    [TestCase("<script>alert('xss')</script>", true)]
    [TestCase("<img src=x onerror=alert(1)>", true)]
    [TestCase("javascript:alert(1)", true)]
    [TestCase("<iframe src=\"https://evil.example\"></iframe>", true)]
    [TestCase("Jan Kowalski", false)]
    [TestCase("Grupa 1: Krasnale (3-4 lata)", false)]
    [TestCase("Śniadanie: owsianka z malinami i miodem", false)]
    public void InputSecurityValidationFilter_detects_xss_payloads(string input, bool expectedDangerous)
    {
        Assert.That(InputSecurityValidationFilter.IsDangerousString(input), Is.EqualTo(expectedDangerous));
    }

    [Test]
    public void TokenHasher_produces_deterministic_sha256_hex_hash()
    {
        const string rawToken = "sample-refresh-token-value-12345";
        var hash1 = TokenHasher.ComputeSha256(rawToken);
        var hash2 = TokenHasher.ComputeSha256(rawToken);

        Assert.That(hash1, Is.EqualTo(hash2));
        Assert.That(hash1, Is.Not.EqualTo(rawToken));
        Assert.That(hash1.Length, Is.EqualTo(64));
    }
}

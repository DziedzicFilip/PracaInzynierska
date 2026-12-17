using System.Security.Cryptography;
using System.Text;

namespace Api.Security;

public static class TokenHasher
{
    public static string ComputeSha256(string rawToken)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
        return Convert.ToHexString(bytes);
    }
}

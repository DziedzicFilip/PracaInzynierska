using Api.Dtos;
using Api.Models;
using Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace Api.Controllers;

[ApiController]
[Route("api/nieobecnosci-pracownikow")]
[Authorize]
public class NieobecnoscPracownikaController : ControllerBase
{
    private readonly INieobecnoscPracownikaService _nieobecnoscPracownikaService;

    public NieobecnoscPracownikaController(INieobecnoscPracownikaService nieobecnoscPracownikaService)
    {
        _nieobecnoscPracownikaService = nieobecnoscPracownikaService;
    }

    [HttpGet]
    [Authorize(Roles = $"{SystemRoles.Administrator},{SystemRoles.SuperAdministrator},{SystemRoles.Dyrektor}")]
    public async Task<ActionResult<IReadOnlyCollection<NieobecnoscPracownikaDto>>> GetAll(CancellationToken cancellationToken)
    {
        return Ok(await _nieobecnoscPracownikaService.GetAllAsync(cancellationToken));
    }

    [HttpGet("moje")]
    public async Task<ActionResult<IReadOnlyCollection<NieobecnoscPracownikaDto>>> GetMine(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            return Ok(await _nieobecnoscPracownikaService.GetMineAsync(userId, cancellationToken));
        }
        catch (InvalidOperationException)
        {
            return Forbid();
        }
    }

    [HttpGet("moje/{id:int}")]
    public async Task<ActionResult<NieobecnoscPracownikaDto>> GetMineById(
        int id,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            var result = await _nieobecnoscPracownikaService.GetMineByIdAsync(
                id, userId, cancellationToken);
            return result is null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException)
        {
            return Forbid();
        }
    }

    [HttpGet("moje-zastepstwa")]
    public async Task<ActionResult<IReadOnlyCollection<ZastepstwoDoRozpatrzeniaDto>>> GetMyOffers(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            return Ok(await _nieobecnoscPracownikaService.GetMyOffersAsync(userId, cancellationToken));
        }
        catch (InvalidOperationException)
        {
            return Forbid();
        }
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = $"{SystemRoles.Administrator},{SystemRoles.SuperAdministrator},{SystemRoles.Dyrektor}")]
    public async Task<ActionResult<NieobecnoscPracownikaDto>> GetById(int id, CancellationToken cancellationToken)
    {
        var dto = await _nieobecnoscPracownikaService.GetByIdAsync(id, cancellationToken);
        return dto is null ? NotFound() : Ok(dto);
    }

    [HttpPost]
    public async Task<ActionResult<NieobecnoscPracownikaDto>> Submit(
        ZglosNieobecnoscRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            var created = await _nieobecnoscPracownikaService.SubmitAsync(
                userId, request, cancellationToken);
            return CreatedAtAction(nameof(GetMineById), new { id = created.Id }, created);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new ProblemDetails { Detail = exception.Message });
        }
        catch (InvalidOperationException)
        {
            return Forbid();
        }
    }

    [HttpPost("{id:int}/akceptuj")]
    [Authorize(Roles = $"{SystemRoles.Administrator},{SystemRoles.SuperAdministrator},{SystemRoles.Dyrektor}")]
    public async Task<ActionResult<NieobecnoscPracownikaDto>> Approve(
        int id,
        AkceptujNieobecnoscRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            var result = await _nieobecnoscPracownikaService.ApproveAsync(
                id, userId, request, cancellationToken);
            return result is null ? NotFound() : Ok(result);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new ProblemDetails { Detail = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Detail = exception.Message });
        }
    }

    [HttpPost("{id:int}/odrzuc")]
    [Authorize(Roles = $"{SystemRoles.Administrator},{SystemRoles.SuperAdministrator},{SystemRoles.Dyrektor}")]
    public async Task<ActionResult<NieobecnoscPracownikaDto>> Reject(
        int id,
        OdrzucNieobecnoscRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            var result = await _nieobecnoscPracownikaService.RejectAsync(
                id, userId, request.Uwagi, cancellationToken);
            return result is null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Detail = exception.Message });
        }
    }

    [HttpPost("{id:int}/zastepstwo/odpowiedz")]
    public async Task<ActionResult<NieobecnoscPracownikaDto>> RespondToSubstitution(
        int id,
        OdpowiedzNaZastepstwoRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            var result = await _nieobecnoscPracownikaService.RespondToSubstitutionAsync(
                id, userId, request.Przyjmuje, cancellationToken);
            return result is null ? NotFound() : Ok(result);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new ProblemDetails { Detail = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Detail = exception.Message });
        }
    }

    [HttpPost("{id:int}/przypisz-zastepce")]
    [Authorize(Roles = $"{SystemRoles.Administrator},{SystemRoles.SuperAdministrator},{SystemRoles.Dyrektor}")]
    public async Task<ActionResult<NieobecnoscPracownikaDto>> ForceAssignSubstitute(
        int id,
        PrzypiszZastepceRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            var result = await _nieobecnoscPracownikaService.ForceAssignSubstituteAsync(
                id, userId, request.PracownikId, cancellationToken);
            return result is null ? NotFound() : Ok(result);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new ProblemDetails { Detail = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Detail = exception.Message });
        }
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = $"{SystemRoles.Administrator},{SystemRoles.SuperAdministrator}")]
    public async Task<IActionResult> Update(int id, NieobecnoscPracownikaDto dto, CancellationToken cancellationToken)
    {
        try
        {
            var updated = await _nieobecnoscPracownikaService.UpdateAsync(id, dto, cancellationToken);
            return updated ? NoContent() : NotFound();
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Detail = exception.Message });
        }
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = $"{SystemRoles.Administrator},{SystemRoles.SuperAdministrator}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        try
        {
            var deleted = await _nieobecnoscPracownikaService.DeleteAsync(id, cancellationToken);
            return deleted ? NoContent() : NotFound();
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Detail = exception.Message });
        }
    }

    private bool TryGetUserId(out int userId)
    {
        return int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
    }
}

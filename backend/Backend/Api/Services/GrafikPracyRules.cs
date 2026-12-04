using Api.Models;

namespace Api.Services;

internal static class GrafikPracyRules
{
    internal static bool TimesOverlap(
        TimeOnly start,
        TimeOnly end,
        TimeOnly otherStart,
        TimeOnly otherEnd) =>
        start < otherEnd && end > otherStart;

    internal static bool DateRangesOverlap(DateOnly start, DateOnly? end, DateOnly otherStart, DateOnly? otherEnd) =>
        (!end.HasValue || end.Value >= otherStart) &&
        (!otherEnd.HasValue || otherEnd.Value >= start);

    internal static bool RuleAppliesOn(RegulaGrafikuPracy rule, DateOnly date) =>
        rule.DzienTygodnia == date.DayOfWeek &&
        rule.DataOd <= date &&
        (!rule.DataDo.HasValue || rule.DataDo.Value >= date);

    internal static bool RulesCanOverlapOnSameDay(
        RegulaGrafikuPracy first,
        RegulaGrafikuPracy second)
    {
        return RulesCanOverlapOnSameDay(first, second, DateOnly.MinValue, null);
    }

    internal static bool RulesCanOverlapOnSameDay(
        RegulaGrafikuPracy first,
        RegulaGrafikuPracy second,
        DateOnly windowStart,
        DateOnly? windowEnd)
    {
        if (first.DzienTygodnia != second.DzienTygodnia)
        {
            return false;
        }

        var overlapStart = Max(first.DataOd, second.DataOd, windowStart);
        var overlapEnd = Min(first.DataDo, second.DataDo, windowEnd);
        if (overlapEnd.HasValue && overlapEnd.Value < overlapStart)
        {
            return false;
        }

        var daysUntilOccurrence =
            ((int)first.DzienTygodnia - (int)overlapStart.DayOfWeek + 7) % 7;
        if (overlapStart.DayNumber + daysUntilOccurrence > DateOnly.MaxValue.DayNumber)
        {
            return false;
        }

        var firstOccurrence = overlapStart.AddDays(daysUntilOccurrence);
        return !overlapEnd.HasValue || firstOccurrence <= overlapEnd.Value;
    }

    private static DateOnly Max(DateOnly first, DateOnly second, DateOnly third)
    {
        var maximum = first > second ? first : second;
        return maximum > third ? maximum : third;
    }

    private static DateOnly? Min(DateOnly? first, DateOnly? second, DateOnly? third)
    {
        DateOnly? minimum = null;
        foreach (var date in new[] { first, second, third })
        {
            if (date.HasValue && (!minimum.HasValue || date.Value < minimum.Value))
            {
                minimum = date;
            }
        }

        return minimum;
    }
}

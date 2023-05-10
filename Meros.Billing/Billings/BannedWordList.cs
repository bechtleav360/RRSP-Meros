using Agile360.Global;
using Agile360.Working;
using Signum.Authorization;
using System.Text.RegularExpressions;

namespace Agile360.Billing;

public static class BannedWordListLogic
{
    public static ResetLazy<Dictionary<Lite<BannedWordListEntity>, HashSet<string>>> BannedWordListCache = null!;

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<BannedWordListEntity>()
                .WithSave(BannedWordListOperation.Save)
                .WithDelete(BannedWordListOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.ListName,
                    e.IncludeAllUserNames,
                    e.BannedWords,
                });

            BannedWordListCache = sb.GlobalLazy(() =>
            {
                var users = Database.Query<UserEntity>().Select(a => new
                {
                    a.UserName,
                    a.Mixin<UserMixin>().FirstName,
                    a.Mixin<UserMixin>().LastName
                }).ToList();

                var userWords = users.SelectMany(a =>
                    Tokenize(a.FirstName)
                    .Concat(Tokenize(a.LastName)))
                .Distinct()
                .Where(a => a.Length > 2)
                .ToList();


                return Database.Query<BannedWordListEntity>()
                .ToDictionary(bw => bw.ToLite(),
                bt => Tokenize(bt.BannedWords).Concat(bt.IncludeAllUserNames ? userWords.Except(Tokenize(bt.ExeptTheWords)) : Enumerable.Empty<string>()).ToHashSet(StringComparer.OrdinalIgnoreCase));

            }, new InvalidateWith(typeof(BannedWordListEntity), typeof(UserEntity)));
        }
    }

    public static List<string> Tokenize(string? v)
    {
        return Regex.Matches(v ?? "", @"(\w|\d)+").Select(m => m.Value).ToList();
    }

    internal static void AssertWords(Lite<BannedWordListEntity> bannedWordsInComments, string comment)
    {
        var hs = BannedWordListLogic.BannedWordListCache.Value.GetOrThrow(bannedWordsInComments);

        var words = Tokenize(comment).Where(c => hs.Contains(c)).ToList();

        if (words.Any())
            throw new ApplicationException(BillingMessage.UnableToCreateBillableWorkLogBecauseTheCommentWouldContainsBannedWords0.NiceToString(words.CommaAnd(a => $"'{a}'")));
    }
}

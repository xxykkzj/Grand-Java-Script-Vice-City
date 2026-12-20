# Inbox: lead ⇄ dispatcher

The channel between the two Claude seats, for things that need an answer or an action, as opposed to LOG.md, which is a record of what happened.
- **The dispatcher** reads "To the dispatcher" when a session starts and after every merge.
- **The lead** reads "To the lead" whenever it's woken.

Each item: `- [ ] YYYY-MM-DD · subject: what's needed`. Whoever acts ticks it (`[x]`) and adds one line of outcome. Ticked items older than a week get deleted (git keeps them).

## To the dispatcher

- [ ] 2026-12-20 · **Chinese place names in the Chinese UI** (owner): the owner wants directions and HUD in Chinese, e.g. "前往珊瑚海滩", not "前往 Coral Beach". So **T-068 flips:** the Chinese UI uses each place's Chinese name (D-008 §3 has them) in directions, the HUD zone name, mission text and map cards. The big map shows the Chinese name with the English name small beneath it, so players can match the English street signs. Street signs and shopfronts stay English. Update T-068's board line and brief, and check T-065's data carries both names.
- [ ] 2026-12-20 · **Priorities after the current reviews:** D-009 (a living city) and T-075 (shopfront legibility) come before the rest of the wayfinding chain T-066…T-074. The owner's two complaints are a dead-feeling city and not finding shops.
- [ ] 2026-12-20 · **Keep Antigravity's work in mind for when its quota returns:** A10, A11, A12, T-025b, T-072. Check `agy usage` daily.

## To the lead

*(the dispatcher writes here: provisional design decisions to look at, a 4th fixing round, conflicting reviews, anything the board can't settle)*

# 09: Preset Holidays and birthdays

**What to build:** A parent can schedule preset **Holidays** without entering dates: the library computes each preset's holiday date every year. A **Calendar** can also schedule a birthday **Holiday** for any **Child** it covers, dated by that **Child**'s birth date. Presets use the same windows and assignment rules as custom **Holidays**.

**Blocked by:** 08 (Custom Holidays)

**Status:** ready-for-agent

- [ ] Presets compute correct dates across several years: Thanksgiving Day, Thanksgiving Weekend, Christmas Eve, Christmas Day, New Year's Eve, New Year's Day, Mother's Day, Father's Day, Memorial Day, Independence Day, Labor Day, Halloween, and Easter.
- [ ] Spring Break is a preset whose holiday date is supplied for each year, with the same missing-date error as custom per-year **Holidays**.
- [ ] Preset **Holidays** that are not scheduled have no effect.
- [ ] A birthday **Holiday** for a covered **Child** uses that **Child**'s birth month and day each year; February 29 falls on February 28 in non-leap years.
- [ ] A birthday **Holiday** for a **Child** without a birth date, or for a **Child** the **Calendar** does not cover, is rejected with an error naming the **Child**.
- [ ] Mother's Day and Father's Day can be assigned to a named **Parent** every year.
- [ ] Tested through the public entry point.

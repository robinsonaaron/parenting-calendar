# 17: Provide a Calendar in iCalendar (.ics) format

**What to build:** A parent can use the selected Calendar in another calendar app. The library already generates iCalendar data for an Export Range. This issue covers how parents obtain it and keep it current.

**Blocked by:** No confirmed dependencies. Related to [issue 13](13-calendar-editor.md).

**Status:** needs-info

## Open questions

- Should the editor offer a file download, a calendar subscription, or both? Coordinate ongoing access with [issue 16](16-secure-calendar-sharing.md).
- Which Export Range, Parents, names and event details should be included? How should unresolved conflicts affect export?
- How should later changes, cancellations and repeat imports be handled? Which calendar apps should we verify?

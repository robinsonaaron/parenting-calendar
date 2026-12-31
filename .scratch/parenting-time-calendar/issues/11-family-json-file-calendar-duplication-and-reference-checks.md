# 11: Family JSON file, Calendar duplication, and reference checks

**What to build:** A parent keeps a whole **Family** (its **Parents**, **Children**, and **Calendars**) in one JSON file that the library can read and write. They can duplicate a **Calendar** to start a draft, and the copy is fully independent. Invalid references between a **Calendar** and the **Family** are caught with clear errors.

**Blocked by:** 01 (Tracer bullet: alternating weeks to `.ics` and elapsed-time summary)

**Status:** ready-for-agent

- [ ] A **Family** round-trips through a JSON file: reading what was written yields the same **Parents**, **Children**, and **Calendars**, and resolves to the same output.
- [ ] A **Family** may hold more than two **Parents** and any number of **Children** and **Calendars**.
- [ ] Duplicating a **Calendar** adds an independent copy with a new **Name** to the same **Family**; changing the copy does not change the original's resolved output.
- [ ] Errors name the **Calendar** when it refers to a **Parent** or **Child** that is not in the **Family**.
- [ ] Errors are raised when **Parent A** and **Parent B** are the same **Parent**, when a **Calendar** covers no **Children**, and when a **Calendar** has no **Name**.
- [ ] Invalid input returns an error and no partial output.
- [ ] Tested through the public entry point, plus the read, write, and duplicate operations.

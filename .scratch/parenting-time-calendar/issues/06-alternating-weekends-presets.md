# 06: Alternating weekends presets

**What to build:** A parent can choose alternating weekends, or alternating weekends with one weeknight. The **Rotation** names the weekend **Parent**; the other **Parent** has the **Children** at all other times. Weekend start and end can be customized to match orders like Friday after school through Tuesday at the start of school, and the weeknight can be scheduled.

**Blocked by:** 03 (Custom Rotation and per-weekday Exchange times)

**Status:** ready-for-agent

- [ ] Alternating weekends defaults to Friday through Sunday, every other week, using the **Calendar**'s **Exchange** times.
- [ ] The weekend start weekday and time, and the weekend end weekday and time, can be customized; Friday 15:10 through Tuesday 08:00 resolves correctly.
- [ ] The weekend **Parent** has the **Children** only on their weekends (and weeknight); the other **Parent** has them at all other times.
- [ ] Alternating weekends with one weeknight adds a weeknight for the weekend **Parent**, defaulting to Wednesday, with schedulable weekday, start time, and end time.
- [ ] Each preset honors which week the weekend **Parent** starts on.
- [ ] Tested through the public entry point.

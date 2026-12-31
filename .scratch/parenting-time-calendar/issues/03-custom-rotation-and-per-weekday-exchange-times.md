# 03: Custom Rotation and per-weekday Exchange times

**What to build:** A parent can describe any repeating arrangement as a custom **Rotation**: a cycle length in days plus the **Exchanges** in that cycle, each with a day offset, a local time, and the receiving **Parent**. **Exchange** times can have a default with per-weekday overrides, so school-day and weekend handoffs differ. Alternating weeks from ticket 01 becomes one expansion of this shape, which later presets reuse.

**Blocked by:** 01 (Tracer bullet: alternating weeks to `.ics` and elapsed-time summary)

**Status:** ready-for-agent

- [ ] A custom **Rotation** with any cycle length and any list of **Exchanges** resolves to the expected intervals over several cycles.
- [ ] Alternating weeks is expressed as an expansion of the custom **Rotation** shape and its behavior from ticket 01 is unchanged.
- [ ] Alternating weeks can choose which weekday the cycle starts on and which **Parent** starts; without a choice, the cycle starts on the **Regular Schedule** start date as in ticket 01.
- [ ] A default **Exchange** time applies unless a weekday override exists for that day.
- [ ] A **Regular Schedule** start date in the past places the cycle correctly for an **Export Range** that starts later.
- [ ] Invalid custom **Rotations** (no **Exchanges**, a day offset outside the cycle, or **Exchanges** that never hand the **Children** to the other **Parent**) are rejected with an error naming the **Calendar**.
- [ ] Tested through the public entry point.

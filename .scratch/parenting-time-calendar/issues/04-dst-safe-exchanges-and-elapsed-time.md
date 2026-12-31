# 04: DST-safe Exchanges and elapsed time

**What to build:** Schedules stay correct across daylight saving time changes in the **Calendar**'s **Timezone**. No **Exchange** disappears or happens twice, and totals use real elapsed time.

**Blocked by:** 01 (Tracer bullet: alternating weeks to `.ics` and elapsed-time summary)

**Status:** ready-for-agent

- [ ] An **Exchange** at a local time that does not exist on a spring-forward day happens at the next valid local time.
- [ ] An **Exchange** at a local time that occurs twice on a fall-back day uses the first occurrence.
- [ ] Elapsed totals count a spring-forward day as 23 hours and a fall-back day as 25 hours.
- [ ] **Overnight** crediting still uses local midnight in the **Calendar**'s **Timezone** on DST days.
- [ ] `.ics` events on DST days show the correct local times when read with the **Calendar**'s **Timezone**.
- [ ] Tested through the public entry point with an IANA zone that observes DST, such as `America/Chicago`.

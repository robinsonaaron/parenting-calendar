# Parenting Time

This context assigns **Parenting Time** between two **Parents** for one or more **Children** who share one **Calendar**. It exists so a **Regular Schedule**, overrides, and one-off changes can be turned into a calendar export and a parenting-time summary.

## Language

**Family**:
The **Parents**, the **Children**, and the **Calendars** that schedule them. A **Family** may hold any number of **Parents** and **Children**.
_Avoid_: household, account, user

**Calendar**:
One complete, named schedule inside a **Family**: the two **Parents** it uses as **Parent A** and **Parent B**, the one or more **Children** it covers, a **Timezone**, a **Regular Schedule**, **Seasonal Schedules**, **Holidays**, and **One-Time Changes**. **Parents** and **Children** live in the **Family**; a **Calendar** refers to them. Several **Calendars** may cover the same **Children**, for example to compare alternative schedules. Duplicating a **Calendar** adds a copy to the same **Family**; the copy is independent afterward.
_Avoid_: schedule definition, plan, profile

**Calendar Owner**:
The one person who can edit, publish and share a **Calendar**. Either **Parent** can appear on the schedule without having an account.

**Calendar Viewer**:
A person the **Calendar Owner** gives read-only web access to selected details of the **Published Calendar**.

**Calendar Draft**:
The single private working version of a **Calendar**. It can be incomplete, including a blank Calendar with no **Rotation**. The local trial keeps it in memory. Saving a hosted draft preserves edits without changing what **Calendar Viewers** see.

**Published Calendar**:
The **Published Version** currently available to **Calendar Viewers** and subscriptions. A **Calendar** has at most one **Published Calendar** and may have none.

**Published Version**:
A record of the schedule and **Publication Range** the **Calendar Owner** released at one point in time. Later corrections and withdrawal preserve that record.

**Publication Range**:
The span of dates the **Calendar Owner** chooses to publish, throughout which **Parenting Time** must be fully determined. The **Calendar Draft** may extend beyond it.

**Calendar Subscription**:
An independently revocable feed of selected information from the **Published Calendar** for use in another calendar app. It can include both **Parents**’ **Parenting Time**, one **Parent**’s **Parenting Time**, or only **Exchanges**.

**Parent**:
An adult in a **Family** who shares **Parenting Time** with **Children**. Each **Calendar** uses exactly two **Parents**. A **Parent** may have a **Name**.
_Avoid_: Mom, Dad, custodial parent, non-custodial parent, visitor, guardian

**Parent A**:
The first of the two **Parent** roles inside a **Calendar**. Each **Calendar** names which **Parent** fills it. **Rotation** starts, **Holiday** assignments, and **One-Time Changes** refer to this role. Not a claim about gender or primary custody.

**Parent B**:
The second of the two **Parent** roles inside a **Calendar**. Each **Calendar** names which **Parent** fills it. Not a claim about gender or primary custody.

**Name**:
The human-readable label for a **Calendar**, **Parent**, or **Child**, used when the schedule is shown or exported. Required for a **Calendar**; optional for a **Parent** or **Child**. A **Parent**'s **Name** is distinct from the **Parent A** / **Parent B** role. If a **Parent** has no **Name**, exports use **Parent A** or **Parent B**.
_Avoid_: nickname, display name, alias

**Child**:
A person in a **Family** whose **Parenting Time** is being scheduled. The **Children** on one **Calendar** always move together: every **Exchange**, **Holiday**, and **One-Time Change** applies to all of them. A **Child** on a different schedule needs a separate **Calendar**. Each **Child** may have a **Name** and a birth date. A **Calendar** may schedule a birthday **Holiday** for any **Child** it covers, dated by that birth date; February 29 uses February 28 in non-leap years.
_Avoid_: kid, dependent, minor

**Parenting Time**:
The time a **Parent** has the **Children**. At every instant, the **Children** are with exactly one **Parent**. It is assigned by **Exchanges** and reported as elapsed real time in the schedule **Timezone**, with **Overnight** counts as a derived summary.
_Avoid_: visitation, custody time, possession, access

**Rotation**:
The repeating pattern of **Exchanges** in a **Regular Schedule** or **Seasonal Schedule**. A **Rotation** may be a named preset or a custom repeating sequence. Named presets are 2-2-3, 2-2-5-5, 5-2-2-5, alternating weeks, alternating weekends, and alternating weekends with one weeknight. Each named **Rotation** can set which weekday the cycle starts on and which **Parent** starts. Alternating weekends default to Friday through Sunday. The weekend start weekday and time, and the weekend end weekday and time, can be customized. The **Rotation** names the weekend **Parent**; the other **Parent** has the **Children** at all other times. The weeknight in alternating weekends with one weeknight can be scheduled by weekday, start time, and end time, defaults to Wednesday, and belongs to the weekend **Parent**. A custom **Rotation** is a cycle length in days plus the **Exchanges** in that cycle. Pattern names that count nights describe the usual result of those **Exchanges**, not a separate assignment of nights.
_Avoid_: cycle, template, visitation schedule

**Regular Schedule**:
The baseline assignment of **Parenting Time**. Each revision provides a complete **Rotation**, starting **Parent**, **Exchange** times, effective date and **Rotation** anchor. The revision applies from local midnight on its effective date until the next revision takes effect. The anchor determines where the **Rotation** begins. The starting **Parent** has the **Children** until the first **Exchange**. A later revision can retain the anchor so its earlier **Exchanges** determine who has the **Children** when it takes effect. A **Seasonal Schedule**, **Holiday**, or **One-Time Change** may replace it. The **Rotation** keeps advancing under those overrides.
_Avoid_: visitation schedule, residential schedule, base calendar

**Seasonal Schedule**:
A dated override with a start date, an end date, a starting **Parent**, its own **Rotation**, and **Exchange** times. It starts at local midnight on its start date and ends at local midnight at the end of its end date, unless start and end **Exchange** times are supplied. At the start, the starting **Parent** has the **Children** until the first **Exchange** of this schedule. It replaces the **Regular Schedule** for that explicit date range, such as summer or winter break. When it ends, the **Regular Schedule** resumes on the **Parent** it would have assigned anyway. Abutting **Seasonal Schedules** are allowed; overlapping **Seasonal Schedules** are invalid. A **Holiday** or **One-Time Change** can override a **Seasonal Schedule**. If a break only assigns one **Parent**, it is a **Holiday**.
_Avoid_: summer schedule, school break, vacation schedule

**Holiday**:
An annual named override for a holiday, school break such as spring break, a **Child**'s birthday, or other special occasion. It may be a preset or a custom **Holiday**. A custom **Holiday** is either a fixed month and day each year, or a date supplied for each year. Preset floating holidays compute their own dates. Each year it produces an interval, defined relative to the holiday date by start and end offsets and times, that replaces the **Regular Schedule** and any **Seasonal Schedule**. The interval may start and end on the same date. Assignment is either the same named **Parent** every year, as with Mother's Day or Father's Day, or alternating by odd and even year. Odd and even refer to the calendar year of the holiday date. Spring Break supplies its own holiday date each year. An unscheduled preset does nothing. When a **Holiday** ends, **Parenting Time** returns to the **Seasonal Schedule** or **Regular Schedule**. A **One-Time Change** can override a **Holiday**. Abutting **Holidays** are allowed; overlapping **Holidays** are invalid. A one-off occasion is a **One-Time Change**, not a **Holiday**.
_Avoid_: special occasion, occasion schedule

**One-Time Change**:
An agreed one-off change to **Parenting Time**: an interval with a start, an end, and the **Parent** who has the **Children**. It overrides the **Regular Schedule**, **Seasonal Schedule**, and **Holidays** for its interval, and it does not change the underlying **Rotation**. It can reassign a stretch of time or delay an **Exchange**. Equal makeup time is not required. Abutting **One-Time Changes** are allowed; overlapping **One-Time Changes** are invalid.
_Avoid_: swap, trade, makeup time

**Exchange**:
The moment **Parenting Time** moves from one **Parent** to the other. **Exchanges** are what the schedule assigns. At the **Exchange** instant, the receiving **Parent** has the **Children**. Between two **Exchanges**, the **Children** stay with one **Parent**.

**Overnight**:
A reporting count, not an assignment. For each calendar date in the schedule **Timezone**, the **Parent** who has the **Children** at local midnight at the end of that date is credited with that **Overnight**.

**Timezone**:
The single IANA timezone of the schedule. **Exchange** times, **Overnight** boundaries, and DST transitions are interpreted in this zone. If a local **Exchange** time does not exist, the next valid local time is used. If it occurs twice, the first occurrence is used.
_Avoid_: local time, parent timezone

**Export Range**:
An inclusive start date and end date in the schedule **Timezone**, from local midnight on the start date to local midnight at the end of the end date. The range may not begin before the first **Regular Schedule** effective date. Totals and **Overnights** are computed only for this interval; the **Overnight** of each date from the start date through the end date is counted. The summary reports, once for all **Children**, each **Parent**'s elapsed time, elapsed-time percentage, **Overnight** count, **Overnight** percentage, and the resolved **Parenting Time** intervals. Intervals that stick out of the range are clipped. “After school” and “start of school” are stored as clock times.

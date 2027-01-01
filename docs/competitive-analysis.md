# Competitive analysis: parenting-time calendar creators

**Research date:** December 31, 2026. **Scope:** tools for creating, verifying, and exporting a parenting-time schedule, not general family organizers or full co-parenting communications platforms.

## Conclusion

The market is crowded at both ends. Free generators already cover common rotations, overnight percentages, holidays, PDF and/or calendar-file downloads. Custody X Change already covers almost the entire existing engine's feature set, including timed custody intervals, seasonal and holiday precedence, proposed calendars, and both kinds of time calculations. There is no basis to claim that this library has invented the custody calendar or that its scheduling primitives are unique.

The promising product hypothesis is **the simplest reliable way for a parent to turn a complex parenting schedule into a precise, understandable calendar that works in the calendar app they already use**. Specifically, make the rules behind any date inspectable, explicitly identify conflicts and missing information, and make comparing two proposed schedules and exporting the chosen one easy. Start with a single parent who already has a written agreement, especially one whose agreement cannot be represented faithfully by assigning one parent to each night. This offers a clearer job than trying to build another shared parenting communications platform. It still needs customer and usability validation.

## Method and confidence

- Sources are current first-party vendor product pages, public interactive-form descriptions, help articles and pricing pages. Prices are advertised US dollar prices where shown and may change.
- No paid accounts were created and no end-to-end exports or calculations were independently tested. Product documentation establishes advertised behavior, not correctness or ease of use in practice.
- “Not documented” means the reviewed pages do not establish the capability; it is **not** evidence that the feature is absent. “Overnight-based” means the vendor explicitly describes its model as one parent per night, not an inference from missing marketing copy.
- Repository comparisons below refer to the current Node.js engine, not a delivered user-facing application. Product priorities and willingness to pay are hypotheses, not research findings.

## Direct competitors

### Custody X Change — strongest functional benchmark

| Capability | Publicly documented behavior |
| --- | --- |
| Recurrence and exchange precision | Common templates and a manual schedule editor; examples include exchanges at different hours and partial-day holidays. [Calendar product page](https://www.custodyxchange.com/topics/software/cxc/calendar.php) |
| Rule hierarchy | Regular schedules (including more than one over time); one-off or annually repeating seasonal schedules; holidays take precedence over both; one-time changes take precedence over all. [Calendar help](https://www.custodyxchange.com/help/calendars/) |
| Holiday allocation | Templates by region/religion, odd/even years, always one parent or the parent with existing custody, editable windows and birthdays. [Holiday help](https://www.custodyxchange.com/help/calendars/holidays.php) |
| Calculations | Hours/minutes, midnight overnights, custom reporting periods and optional exclusion of third-party time such as school. [Calculation documentation](https://www.custodyxchange.com/help/calculations/factors.php) |
| Drafts | Create a new private or shared calendar, including by duplicating an existing one; use separate calendars for different children or proposals. [Multiple calendars](https://www.custodyxchange.com/help/calendars/multiple-calendars.php) |
| Export | Printed/PDF calendars and reports; live external-calendar subscription URL for either or both parents' time; next two years are published, and changes normally propagate within hours. [Sharing documentation](https://www.custodyxchange.com/help/calendars/sharing.php), [pricing FAQ](https://www.custodyxchange.com/signedup/pricing.php) |
| Solo use | Other parent need not subscribe for the user to access features apart from co-parent messaging. Collaboration by linking accounts is optional. [Pricing FAQ](https://www.custodyxchange.com/signedup/pricing.php) |
| Price | Parent Bronze: $10/month or $72/year; includes calendar. Parent Gold: $20/month or $144/year; adds time calculations/tracking and parenting plan features. Professional Bronze: $20/month or $144/year; Pro Gold: $40/month or $288/year. [Pricing](https://www.custodyxchange.com/signedup/pricing.php) |

Custody X Change additionally markets expense tracking, records of actual time versus planned time, journal, messages, child information and legal-plan templates. This breadth is useful to customers who need a suite, but it creates room for testing whether a narrower workflow is faster. Do not describe Custody X Change as incapable of handling complicated schedules, private single-parent use, drafts, or timed exchanges. It can do all of those. Whether it explains each resolved date's winning rule, offers an excellent side-by-side draft diff, or is cumbersome to use is unverified.

### Lower-cost tools competing directly for the calendar-creation job

| Product | Price / access | Verified public offering and scope |
| --- | --- | --- |
| [SharedCustody](https://sharedcustody.app/) | Free generator and basic ICS; $5 one-time Pro upgrade | Common patterns, names, dates, accountless local-browser generation; paid holiday overrides and printable PDF. Individual imported events can be edited. Exact per-rule timing and seasonal rotations not established. |
| [CoBalance generator](https://cobalance.com/tools/custody-calendar/) | Free; no account or email | Repeating patterns including a custom weekly pattern, pickup/drop-off time, special weekday overnight return time, and odd/even overrides for Christmas, Thanksgiving and spring break. Exports ICS. A general multi-layer, per-exchange time model and dual calculations are not established. |
| [Custody Journal generator](https://custodyjournal.app/custody-schedule-generator) | Free web tool | Standard rotations, manually switching individual nights, override date ranges with later edits winning, undo/redo, CSV, PDF/print, ICS. Explicitly overnight-based; changing base settings clears exceptions. Separate related parenting-time tools are available. |
| [SplitDay calendar-export tool](https://splitday.com/en/tools/custody-calendar-sync/) | Free; no account | Standard and custom two-week night patterns, configurable start and range, month preview, optional browser-local persistence, ICS. All-day custody blocks with optional timed exchange reminders, not a precise timed interval model for the blocks themselves. |
| [Custody Calc](https://custodycalc.app/) | Free to use; no account required to try | Weekly/monthly visuals, common and custom patterns, holiday and vacation changes, automatic overnights, PDF. Professional case workspaces and annotations also offered. Recurring odd/even semantics, hours, and ICS not established by the reviewed public page. |
| [Custody Navigator](https://www.custodynavigator.com/) | Advertised entirely free; no trial or card | Color-coded templates and customization for holidays, vacations and special days, overnight percentages, PDF. Vendor explicitly presents comparing template options as part of its flow. Timed partial-day allocation and ICS not established. |
| [Support Estimator calendar](https://supportestimator.com/custody-calendar/) | Free, no account needed, optional account-based save | Twelve-month builder, common and custom night-based rotations (up to 56 days), holiday quick-add including odd/even, manually dated summer blocks, arbitrary date ranges with ordered override precedence, overnight totals for chosen periods, manual night changes/actuals, PDF, all-day ICS, share link and browser storage. Its [separate holiday tool](https://supportestimator.com/holiday-custody-planner/) also advertises holiday conflicts, split days and ICS. The [free toolkit](https://supportestimator.com/get-started/) claims no trial. |
| [Co-Parent Days](https://coparentdays.com/) | Free; sign-in to save/share | Block-based rotations, rule-based holidays with odd/even allocation, school breaks, vacations, printing, schedule-change approval by email, and MCP-assisted agreement-to-calendar drafts. The vendor describes local storage until saving and link-based sharing; exact elapsed-time totals and ICS are not established by the reviewed page. |
| [OurFamilyWizard Custody Schedule Builder](https://landing.ourfamilywizard.com/custody-schedule-builder) | Free professional account | Common schedules and custom rotations, holidays and exceptions directly on calendar, automatic overnight percentages and PDF for clients. Intended for family-law professionals ([professional feature page](https://www.ourfamilywizard.com/practitioners/product-features)). Specific timing, odd/even rules, and calendar subscription/export other than PDF not established. |

These products make standard template selection, a color-coded preview, calendar export, holiday exceptions and overnight calculations poor differentiators individually. Some of the simpler products disclose a day/night-based model or all-day export, which creates a more concrete opening for exact exchange times, not just an assumed feature gap. Support Estimator is particularly worth testing in person: it offers broad free functionality and a visible conflict precedence policy. SharedCustody sets an especially low reference price for an occasional export.

## Adjacent competitors: shared family-management suites

Their subscription prices support a recurring coordination/communications product rather than prove willingness to pay for a standalone calendar. They are relevant because existing subscribers may seek to avoid a second subscription or need an artifact they can use alongside one of these apps.

| Product | Advertised US pricing | Relationship to the calendar creator |
| --- | --- | --- |
| OurFamilyWizard | From $110/year; more expensive annual tiers | Shared schedules, parenting-time change requests and broader co-parent communication/payment features. [Plans](https://www.ourfamilywizard.com/plans-and-pricing), [plan details](https://support.ourfamilywizard.com/hc/en-us/articles/44249904510221-What-are-the-available-subscription-plans). Its free professional builder is direct competition as described above. The parent-facing builder also advertises AI prefill from a PDF agreement followed by user review ([setup help](https://support.ourfamilywizard.com/hc/en-us/articles/40934956979213-How-do-I-add-edit-or-delete-a-parenting-schedule)). Agreement import alone is therefore not a unique positioning claim. |
| AppClose | $7.99/month web, $8.99/month in-app; $83.88/year or $143.76/two years on web | Broad custody/communication platform including calendar and records with a single all-features subscription. [Pricing](https://appclose.com/pricing/), [product](https://appclose.com/?pp=0). Do not assume it is still free; fee waivers exist. |
| TalkingParents | Essentials $7/month, Enhanced $16, Ultimate $32; annual discount and 30-day trial advertised | Shared calendar for exchanges, events, appointments and activities plus secure communication and records. [Pricing](https://talkingparents.com/pricing?via=phat), [shared calendar](https://talkingparents.com/features/shared-calendar). |
| 2houses | $169.99/year per family, advertised 14-day trial | Wizard for parenting schedules, schedule-change requests, external-calendar synchronization and broader family management. [Features](https://www.2houses.com/en/features), [pricing](https://www.2houses.com/en/pricing). One subscription covers the family. |

Other substitutes to include in usability interviews: a generic shared calendar with manually repeated appointments, a spreadsheet, and a printed schedule with hand-edited holiday exceptions. Those are alternatives to the job rather than evidence of a particular market share.

## Where the current engine stands

Reference: [README](../README.md), [model](../src/model.ts), [resolver](../src/resolve.ts), [interval overlay](../src/stretch.ts), [summary](../src/summary.ts), [ICS exporter](../src/ics.ts), and [family files](../src/family.ts).

| Already exists in the engine | Competitive implication |
| --- | --- |
| Dated Regular Schedule revisions, added January 1, 2027 in [issue 12](../.scratch/parenting-time-calendar/issues/12-regular-schedule-revisions.md) | A future Exchange time can change while preserving past Parenting Time and the existing Rotation. Custody X Change also supports multiple regular schedules over time. |
| Alternating weeks, 2-2-3, 2-2-5-5, 5-2-2-5, alternating weekends with/without a weeknight; arbitrary repeat-cycle exchanges | Needed for parity; flexibility is useful where a competitor limits customization to one parent per day. |
| IANA time zone, per-weekday and explicit exchange times, precise partial-day intervals, DST policies | More expressive than an overnight-only model. Not unique versus Custody X Change. |
| Regular rotation overlaid by dated seasons, recurring holidays and one-time changes; fixed/moving dates, birthdays, odd/even allocations | A solid base for complex agreements; competitors already implement variants of these capabilities. |
| Full elapsed-time and overnight summaries for an inclusive date range | Relevant for daytime visits with no overnight and for accurate comparisons. Show both calculation methods clearly instead of implying either is a legal child-support formula. |
| Families with multiple calendars and duplicated draft copies | Useful for proposal comparison and siblings on separate plans; existing competitors already support variations and multiple calendars. |
| ICS with deterministic event identifiers | A tangible deliverable; many rivals offer snapshot exports and the incumbent offers live subscription. Test import/update behavior independently. |

### Known gaps — do not promise these today

- No user interface exists: an underlying library is not a usable consumer product.
- Seasonal schedules are explicitly dated windows, not recurrence rules for annual seasons. The incumbent documents annual seasonal recurrence.
- School-break dates and school pickup/drop-off clock times require manual input. A spring-break/per-year holiday date rule exists, but the engine does not automatically derive school-specific dates, start or end of school, or future school calendars.
- Same-layer overlaps are rejected; there is no mechanism yet to represent explicit precedence among same-layer rules. That's a useful fail-safe, but the UI will need a conflict diagnosis and a resolution workflow. Support Estimator demonstrates an alternative ordered-winner approach.
- ICS is a snapshot, not a subscription URL. A revised snapshot need not update a previous import in every calendar app, even with stable event IDs.
- Resolved stretches retain the parent and time interval, not the winning rule or suppressed rule provenance; adjacent stretches merge. To explain exactly why a particular date belongs to a parent, add provenance to the engine or a parallel resolution trace that can survive coalescing.
- The current engine does not expose third-party time exclusions or actual-versus-planned reporting; both are documented incumbent features. Neither should be built just for parity without user evidence.
- No printable PDF calendar, interactive comparison view, or polished calendar import workflow has been delivered.

## Proposed positioning and strongest hypotheses

**For parents who have a parenting agreement but do not want to manually maintain every exchange, Parenting Calendar turns the rules into an inspectable, precise calendar, calculates both hours and nights, and exports to their existing calendar.**

Differentiate on the quality and depth of that workflow, not on a checklist claiming features that others already have:

1. **Precision with transparency:** in a month view, see both parents on a day if custody changes; click an interval to see the rule, concrete dates and times, exceptions, and why it won. Show missing school dates or ambiguous overlaps before producing an export. Competitor uniqueness of this explanation experience is unverified.
2. **Complex schedule without complexity in the interface:** progressive disclosure—start from a common rotation; add only the relevant holidays, seasonal schedules or exceptions; verify as you go. No need to model unrelated co-parenting tasks.
3. **Draft and compare:** compare the current and proposed calendars across the same range, surface changes in exchange times and time totals, then keep either proposal private or export a clearly labelled snapshot. Duplication alone is not a differentiator.
4. **One-parent and portable:** provide value without the other parent's consent to use the software or create an account. Allow export into existing calendars without moving all family data into the product. This is also offered by competitors; it is a desirable default, not a moat.
5. **Trustworthy handling of boundaries:** demonstrably correct leap years, DST, odd/even-year holiday anchoring, school-break inputs, override precedence and a clear explanation of counting methodology. Avoid promises that a generated schedule constitutes a legally valid order or that a timeshare percentage is universally the correct legal measure.

The best initial segments to interview are parents implementing an already-defined, nontrivial agreement and parents comparing a small number of proposed arrangements. Professionals may be a valuable follow-on segment but already have credible free tools. Do not infer that parents prefer a lightweight tool solely because broad applications exist.

## MVP priorities

**P0 — create, verify, export**
- Accessible responsive browser UI, usable by one parent without requiring an invitation. Names may be aliases; minimal collection/storage of sensitive child data.
- Guided common/custom rotation setup, concrete time zone and exchange times, editable schedule layers, holiday templates and independently editable override windows. A live color-coded monthly/weekly preview that actually represents split custody days.
- Validate date ranges, show when required dates/times are missing, identify conflicting named rules with their dates, and avoid silent precedence choices. Explicitly surface known limitations.
- Implement winning-rule provenance and on-date explanation early, since this is the core positioning hypothesis. Preserve the current fail-closed overlapping-rule behavior until real requirements justify a clearer precedence model.
- Show both elapsed-time and overnight totals with definitions, range and time zone. Support a named draft copy and a minimal side-by-side or delta view.
- ICS export with clear chosen date range, test the import process in Google/Apple/Outlook calendars, explain snapshot replacement and recommend a separate destination calendar for safe re-import. Add clean print/PDF output for those sending an artifact to a parent, mediator or attorney; professional-quality output is already a competitive expectation.

**P1 — deepen schedule coverage after validation**
- Repeating seasonal rules, named school-calendar dates/times, and explicit overlap precedence only when the agreement calls for it. If test agreements depend on one of these, promote it to P0.
- More mature scenario comparison, friendly rule summary to audit against agreement text, portable draft data, additional holiday/date templates, optional persistence and share controls.
- Consider live read-only calendar subscription only if users experience repeated-export pain; implement private/revocable URLs and disclose refresh delays. No need for full two-way external-calendar editing.

**Not the initial product**
- Co-parent messaging and tone detection, video/calls, payment splitting, expense tracking, secure legal evidence journals, case management, general-purpose child activities management, court filing or legally binding approval workflows.
- State-specific child-support calculations, automatically recommended legal schedules, or AI-driven interpretation of court orders without a human review step. These are distinct tasks with extra accuracy, privacy and validation risks.
- Mandatory multi-parent accounts, real-time collaborative changes or family invitations before individual value is proven.

### Pricing hypothesis, not a conclusion

At minimum the user must be able to see that their schedule is correct before paying. Since even ICS export is free elsewhere and advanced holiday/PDF features can cost as little as $5 once, charging a monthly fee just to create one calendar has a weak starting case. Test a useful free core and optional one-time advanced export/save/comparison features against recurring value from ongoing sync or revision services. The incumbent's paid plans provide price context, not evidence of what standalone users will pay.

## Validation benchmark

Use synthetic/de-identified agreements only. Test actual competitor and prototype workflows, not marketing descriptions. Begin with Custody X Change (paid tier for hours), SharedCustody, CoBalance, Support Estimator, Co-Parent Days, and a manually maintained calendar; add Custody Navigator or the OFW professional builder for a professional cohort.

| Task | Success condition |
| --- | --- |
| Basic | Build and export a 2-2-3 calendar for an immediately usable month. Time to first accurate preview/export and number of steps. |
| Complex | Enter alternating weekends Friday 15:10–Tuesday 08:00, weekly midweek visits 16:00–20:00, a dated summer rotation, odd/even Thanksgiving and split Christmas windows, manual spring-break date and one-time late exchange. Verify a two-year range including a DST transition and verify both counts against a manually checked fixture. |
| Explain and resolve | Ask “who has the child at 16:30 on this holiday?” and “why?” Introduce an overlap and a missing school date; compare ability to identify the competing rules, fix input, and understand which rule applies. |
| Compare | Duplicate a draft, change the weekend and holiday arrangements, explain resulting changes and reconcile hours vs overnights for the same date range. |
| Use and revise | Import into Google, Apple and Outlook test calendars, modify an exchange, re-export/refresh and check for duplicates, stale events, correct local times and accidental publication. Print/share with a non-user. |

Measure unaided task completion, exactness of a predefined set of exchange boundaries and aggregates, missing/incorrect rules, ability to explain surprising results, time/clicks to first correct output and confidence in the exported artifact. In interviews ask what the participant currently uses, how often the schedule changes, and which alternative they would actually switch from. Start with a small qualitative sample (e.g. 5–8 parents); test professionals separately. A credible go/no-go signal is improved accuracy or markedly faster verification of complex schedules without losing reliability on the basic task, plus actual willingness to repeatedly use or pay for the proposed solution. No competitor usability benchmark or user demand measurement has yet been performed.

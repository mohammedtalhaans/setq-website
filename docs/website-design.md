# The gym floor website
4 December 2026

## The first visit

A gym owner standing at reception should be able to answer three questions in a minute. What does SetQ observe? What would a member or shift supervisor do with it? What would my gym need for a pilot? A second path lets a technical buyer or investor inspect the mechanism, a recorded signal and a working sample workspace. The page uses no invented customer endorsements, waiting list figures, installation promises or financial returns.

## What shaped the design

Before laying out the page we inspected the catalogue data and actual reference captures credited to [Linear](https://linear.app/), [Oura](https://ouraring.com/), [Nothing](https://nothing.tech/), [Teenage Engineering](https://teenage.engineering/), [Physical Intelligence](https://www.physicalintelligence.company/) and [Lightship](https://lightshiprv.com/) in the [UI Catalogue](https://github.com/Danil0v3s/ui-catalogue). The work below interprets the references. All website imagery is original to this project or reused from SetQ.

- Oura makes a physical object legible before explaining a platform. Promotional messages can compete with that introduction. SetQ opens on the recognisable action of adjusting a weight stack, paired with a recording anyone can inspect.
- Teenage Engineering’s EP–133 uses the object’s own construction to organise a design. Nothing builds recognition through a tightly controlled material palette. Excess abstraction would make a first-time gym buyer guess what we do. The green selector pin, plotted signal and gateway inspection all refer to a specific part or action.
- Linear’s hierarchy makes a dense product scannable. Physical Intelligence makes research evidence easy to distinguish from its own interpretation. SetQ keeps observations, sample business data and planned hardware distinctly labelled. The Lightship catalogue capture showed too little beyond its loading state to support a substantive design conclusion.

Three private-company sites with publicly documented financing valuations informed the buying journey. The figures describe their announced rounds.

| Reference | What worked on its site | SetQ decision |
| --- | --- | --- |
| WHOOP, $10.1B at its March 2026 round. [Announcement](https://www.whoop.com/us/en/press-center/whoop-announces-series-g-funding/) · [Product journey](https://www.whoop.com/us/en/how-it-works/) | Follows a reading from an object to a personal decision. Multiple benefit categories would dilute a short gym pilot pitch. | One machine carries the visitor from finding a station to resolving its report and reviewing a week of use. |
| Verkada, $5.8B at its December 2025 investment. [Announcement](https://www.verkada.com/blog/our-new-valuation-dec-2025/) · [Sensor](https://www.verkada.com/air-quality/sensors/sv25/) | Hardware details answer a buyer’s practical questions. A large hardware catalogue would add decisions before the first conversation. | Show the moving sensor and gateway together. Explain clearance, charging, power and coverage; indicate what the bench has established and what a site still needs to validate. |
| MaintainX, $2.5B at its July 2025 Series D. [Announcement](https://www.getmaintainx.com/newsroom/maintainx-raises-150m) · [Interactive tours](https://www.getmaintainx.com/interactive-tours) | Visitors can perform a recognisable task before a sales conversation. A long menu of industry tours and broad ROI figures would add friction for SetQ’s audience. | Start in the member’s machine finder. Let visitors change perspectives or open a deeper 12-station workspace on demand. |

## Design decisions

The masthead stays compact so the first screen gives the physical product room. Instrument Sans sets tasks, numbers and controls. Newsreader italic carries the second line of editorial headlines. IBM Plex Mono is reserved for measurements, short captions and dates. Local WOFF2 files keep all three available on a first visit.

Ink `#17251f` and pine `#173d30` carry text and dark fields. Paper `#f5f3e9` is the reading surface. Signal lime `#d6fc62` marks primary actions, the physical pin and active information. A fluid 20–88 px gutter, 1,240 px reading grid and section spacing of 70–136 px establish the rhythm. Narrow layouts keep the actions above the photograph. The record sheet uses ruled intervals to locate the 16:00–19:00 peak, with the same result in text.

The opening chart can be played, paused and replayed at five times recorded speed. It is wholly visible before interaction. Reduced-motion visitors receive the static trace. Role selection supports arrow keys, Home and End. Hardware state changes are direct and reversible. A paused or backgrounded recording does not play indefinitely. The 3D renderer is fetched only when the visitor opens the deeper floor tour.

## Evidence and asset provenance

- The opening waveform is derived from SetQ’s **15 November 2026 hand-held bench test**. The raw slow-run log holds 1,298 valid distance observations spanning 42.76 seconds. The site selects the nearest reading at 161 equally spaced times, subtracts range from the first valid reading, and scales the resulting series into a plot. The shape represents four hand lifts of a bench prototype. No personal data or design files are distributed.
- The weight stack and gym interior are original AI-generated editorial imagery for this site. Neither depicts a customer installation. Responsive derivatives are served locally in WebP. The social preview uses the same weight-stack image and type.
- The three tour illustrations are adapted from the SetQ member app's original arrival, machine-guide and selector-pin prints. The role tasks are interactive website demonstrations. Northside is illustrative. Equipment planning uses the dated sample records in `src/data/machines.js`. The full workspace has its own explicitly labelled sample period.
- The moving-stack illustration shows the sensing principle. Compact gateway illustrations show the planned housing. They are presentation assets. The current P5 board still needs assembly and machine testing. The bench recording and the enclosure illustration represent different stages.
- Demo requests are prepared locally for the founder’s inbox. A visitor controls the final send. The website privacy notice applies to this public site. Member-app release documents are maintained separately.

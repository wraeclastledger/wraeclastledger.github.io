# Website changes

## Unreleased

- Shared runs show the full name, map count, price and spend for each chisel. Copy setup code keeps all used types for the desktop app.

- Published strategies show individual copy buttons for attached Potential and Keeper searches.

- The combined loot breakdown can show Divines when runs recorded different exchange rates. Each run uses its own recorded Divine price.

- Chisel corrections in change history show the price, maps charged and change in investment.

- Click an author's name in a strategy list or card to open their author profile with all their strategies and results.

- Strategy search matches every typed word across titles and tags, in any order. Select mechanics in the same field to require every selected tag. A single match now shows “1 strategy”.

- Beyond and Sentinel tooltips show counts for recorded rolls and identify partial roll coverage.

- Covens cards show confirmed encounter counts in Map averages, with a line for the share of recorded maps. Map averages uses the labels Maps and Threads.

- Run setup shows recorded Delirium Orb and Astrolabe quantities and prices.

- Opening an item breakdown after scrolling keeps the other loot tables and contributed runs open.

- Multi-run Covens strategy cards use a single “Map investment · average prices” heading.

- Strategy cards hide empty notes, regex, map setup and Atlas panels. Recorded Atlas points remain visible without a link.

- Multi-run Covens strategies show Thread quantities and map-weighted unit prices. Each run shows its investment and cost per map. Encounter counts show how many maps had records. Empty encounter and loot sections are hidden.

- New Covens shares show how many Originator’s Exalted Orbs were bought, their unit price and their cost per map. Run evidence shows the total paid.

- Select Edited or Corrected on the update line below the author to see dated title, tag, note and run-cost changes on a current strategy. Hover over Corrected or focus it with the keyboard for a preview of the latest cost change.

- Loot rows show artwork for cluster jewels with passive counts and item levels, Refracting Fog, Originator’s Exalted Orb and other Covens currencies.

- Loot evidence distinguishes farm profit from changes in stash prices. Strategies combining older and newer runs label the mixed calculation.

- The website loads its startup scripts from the same origin. Pages deployments retain the previous build’s static assets for open tabs.

- Setup codes preserve an explicit None enchant selection for WraeclastLedger 1.0.107 and later.
- Strategy pages show each Allflame Ember used in a mixed run, its cost per map, and the 1.0.107 desktop requirement.

- Covens cost breakdowns omit the zero-cost Threads row when no Threads were used.

- Map averages omit zero and missing reward bonuses.

- Map averages show the map type and party size at the top right. The keyboard skip link stays hidden while browsing until it receives focus.
- Covens cost breakdowns show any unitemized balance when all component prices are known. The import note identifies desktop 1.0.106 for Divine Vessel and Royal Visage setups.

- Strategy setup and run evidence show the official item art for Divine Vessel and Royal Visage.

- Loot rows show artwork for guardian maps with an omitted tier, numbered Wombgifts and The Black Barya.

- Strategy setup hides a zero Divination Cards map bonus. Orb spending appears when at least one used orb was recorded.

- Covens cost breakdowns use saved run totals when available and mark reconstructed averages with ≈. Single-run strategies show their setup once. Multi-run strategies show Covens evidence in each contributed run.
- Covens costs include Ember and chisel costs across contributed runs. A dash marks a cost that is missing from any run. Hover over an approximate value to see how it was obtained.

- Map setup and run evidence display Thread unit prices with the same precision, including prices below one chaos.

- Map setup and expanded run evidence show each Thread and Allflame Ember with its item artwork. Expanded run rows show the item, quantity and price on one line, including recorded Delirium Orbs.

- Covens evidence lists Delirium Orbs by quantity and total cost and hides the encounter heading when no encounters were confirmed. The cost breakdown lists Threads separately from base map and rolling costs and applies Subtle Manipulations from a readable 3.30 Atlas link.

- Generational wealth can show the current league or all time independently of the strategy filters. Covens evidence groups confirmed encounters and labels Delirium Orb spending. Atlas Drops and More Threads appear in Map averages.

- Strategy links can open a specific frozen snapshot and copy its recorded setup.

- Map averages show the total map count once in the heading. Covens tiles include measured Atlas Drops and map-weighted averages. Run evidence shows paired Delirium levels and rewards when recorded. Thread slots show the unit price, and the loot breakdown centers the Thread icon.

- Celestial Presence and Runic Distortion choices now appear by name in Covens evidence and carry through copied setup codes.

- Strategy links and setup codes preserve Ledger Atlas choices. The import panel identifies setups that require the newer desktop reader.

- Strategy details show Thread costs, each Ember’s quoted price beside its name, partial Delirium Orb spending and Atlas choice names. Evidence can be retried on a single-run strategy.

- Threads have a painted spool loot category icon.

- Covens evidence shows recorded map encounters and Delirium separately from investment. Compatible setup codes copy Thread slots, an Ember, Atlas choices and orb types into WraeclastLedger 1.0.100.
- The retrospective evidence reader uses the board’s own revision and cutoff.
- Filter strategies by Sentinel, Mirage, Wildwood, Shrine and the four new Astrolabes. Mirage Rush has its own filter.

- Open the Strategy Browser on Covens by default. Allflame and Mirage remain selectable.
- List the release leagues from newest to oldest after “All leagues” in the Strategy Browser.
- Match the coordinated v2 list contract for recorded historical Divine totals
  and party context. Show Anonymous for absent/withdrawn public names, with a
  distinct muted italic label and explanatory tooltip, never for a load failure.
- Keep unfamiliar loot categories readable with fallback icons rather than
  failing to open the strategy detail.

- Refresh compatible build and test tooling to include dependency security fixes.
- Use the safe v2 strategy reader and show only approved public author names,
  with clear labels when a name is absent or unavailable.
- Keep community totals on their separate aggregate endpoint.
- Explain temporary service interruptions and when the website needs a reload.
- Copy a reusable setup even when optional run history is unavailable, with a
  clear notice; reject changed or invalid historical evidence.

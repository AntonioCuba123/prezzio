# Changelog

## Unreleased

### Added
- **`--per-run`**: with `prezzio sweep --json` and `prezzio-credit --json`, the result also carries what each simulated run produced (`perRun`): per price the expected profit and revenue of each cohort, per rate the profit per applicant of each pool. It lets a caller compute probabilities across runs (for example the share of runs in which one price or rate beats another). Off by default, and then every output is the same as before (checked in `test/per-run.test.js`: the rest of the result is deep-equal with and without it). It needs `--json`, and does not apply to `stress`, `losses` or the MCP tools yet. In the library: the option `perRun` of `sweepPrices` and `sweepRates`.

## 2.14.0

### Added
- **Results, errors and lessons in Spanish**: with `--lang es` (or `PREZZIO_LANG=es`, or a computer in Spanish) the tables and notes of `prezzio` and `prezzio-credit` sweeps, `impact`, `check`, `learn`, the lifetime lines, the "Tip", the usage errors and the 8 lessons of `prezzio practice` come in Spanish. The commands inside the lessons run with `--lang es` too. `--format json` and `--format csv` are never translated, and the English output is byte for byte the same as before. Money keeps the ` sign and the decimal point. Also in Spanish: `experiment`, `survey`, `learn`, the seasons, the rival lines and `prezzio-credit stress` (with scenarios and with `--sample`), `losses` and `calibrate`. Still in English: the MCP server and the warnings the engine itself raises. Code in `src/cli/i18n.js`, `es-results.js`, `es-more.js`, `lessons-es.js`; test in `test/castellano.test.js`.

### Changed
- **The guides in `docs/` are in Spanish.** All of them, including `docs/reference.md` (it now holds the Spanish `prezzio --help`, and the check in `test/test.js` compares against `--lang es`). The numbers, commands and example outputs are the real ones, generated with `--lang es`; the tests that pin them (`calibrate`, `losses`, `rival`, `seasons`, `credit-b2b`, `credit-hybrid`, `credit-stress-example`) were updated. The `_comment` of the files in `examples/` is in Spanish too.
- **The MCP server speaks Spanish with `PREZZIO_LANG=es`** (or a computer in Spanish): tool and parameter descriptions, the server instructions, warnings, caveats and errors. Tool names, parameters and JSON keys do not change, and the English output is byte-identical. The texts live in `src/mcp-es.js`; `test/mcp-es.test.js` checks that every description has its Spanish pair.
- **Usage and validation errors in Spanish** in both commands (`src/cli/es-errors.js`): about 250 messages of the options, the config file, the CSV readers and the engines, including the ones that came out in English before (`--wtp must be MIN,MAX`, `check needs --buyers`, `Cannot read config`...). A message with a file prefix (`file.csv: ...`) keeps the prefix and translates the rest.
- **The README is in Spanish.** Same structure, commands and figures; the example outputs are the real ones with `--lang es`. The line about what the model does not do was brought up to date with `docs/limitations.md` (a rival that reacts, seasons and churn that changes with price exist). The anchor check in `test/test.js` now keeps accented letters, as GitHub does.

### Fixed
- In Spanish, the errors `--agents`, `--cost` and similar came out as `--agentsdebe ser un número...` (a missing space); now `--agents debe ser un número entero mayor que 0`.
- In Spanish, `prezzio-credit stress` printed in English the line of a scenario with no profitable rate, the "Other assumptions changed by a scenario" list when the scenario name had spaces, and the config read error.
- The examples of the Spanish help used `Función A` as feature names, which the command then could not match with its own default WTP range (0% of buyers); they use `Feature A` like the English help.

## 2.13.0

### Added
- **The help in Spanish, in plain business language**: `prezzio --help`, `prezzio help <command>`, the short help of a bare `prezzio` and `prezzio-credit --help` come in Spanish with `--lang es`, `PREZZIO_LANG=es` or a computer whose language is Spanish (`LANG`, `LC_ALL`, `LC_MESSAGES`). They say what each command and option does for someone who sets prices, not how it is computed; flags and command names do not change. English stays the default everywhere else, and `--lang en` forces it. Only the help changes: results, tips and errors are the same in both. `test/cli-help.test.js` checks that both languages name the same options. New files: `src/cli/lang.js`, `src/cli/usage-es.js`, `src/cli/credit-usage-es.js`.
- **A rival that reacts**: `--current-price` and `--rival-reaction ignore|cuts[:K]|follow:K|match` make the alternative's price (`--incumbent-price`) move with yours, never below `--rival-floor`. The default rule is `cuts`: the rival follows your cuts and ignores your increases. With one rule the sweep shows the rival's price at each of yours (`Rival` column, `rivalPrice`, `rival_price`); with several separated by `;` it compares them and prints the price that holds up whichever way the rival reacts (best worst case and least regret), in lifetime profit when there is churn. A single `follow`/`match` sweep warns when the best price runs to the top of the range. Demo in `examples/software-rival.json`; guide in `docs/market.md`. In the library: `src/rival.js`, the options `rivalReaction`, `currentPrice`, `rivalFloor`, and `sensitivitySweep({ metric: 'lifetime' })`. Without the new options every output is the same as before (6 commands compared byte for byte with fixed seeds).
- **Seasons**: a `"seasons"` list in `--config` runs the price sweep once per season (same prices, same seeds) and reports the best price in each season, the best single price for the whole year and what charging by season adds. Each season takes `months`, `demand`, `wtpScale`, `segmentShares`, `cost`, `incumbentPrice` and `supply`, a cap on what you can sell in a month of that season (a harvest, rooms): with it a scarce season gets the price that sells what you have. Demos in `examples/hotel-seasons.json` and `examples/agro-seasons.json`; guide in `docs/market.md#seasons`. In the library: `seasonalSweep` in `src/seasons.js`. Without `"seasons"` every output is the same as before (checked against 2.12.0 with fixed seeds). Not yet with `--churn`, `--wtp-grid` or the MCP server.

### Changed
- `docs/limitations.md` no longer says that churn cannot change with price: `--churn-slope` does that since 2.11.0.

## 2.12.0

### Changed
- Two texts said "an prezzio" instead of "a prezzio" (the anchors help and the calibration guide).

### Added
- **`prezzio <price>` ends with a "Bottom line" sentence** in the table output: who buys, what a potential customer is worth (or that every sale loses money, or that `--cost` is missing), and that it rests on your WTP assumption. It uses only the numbers printed above it, and it does not appear in `--format json`, `--format csv` or `--runs`.

## 2.11.2

### Changed
- **`--segments` explains itself**: market segments live in a JSON file, so the unknown-option error now points to `--config FILE.json` and `examples/market.json`.

### Added
- **Guide `A full pass: check, learn, then sweep with segments`** in `docs/calibration.md`, with a demo market in `examples/hotel.json` (every number is made up).

## 2.11.1

### Changed
- **Documentation and examples name the commands `prezzio` and `prezzio-credit`**, not `abs` and `abs-credit` (the aliases were removed in 2.11.0).

## 2.11.0 - 2026-12-14

### Changed (before publishing on npm)
- **The aliases `abs` and `abs-credit` are withdrawn.** The commands are `prezzio` (price), `prezzio-credit` (loan rate) and `prezzio-mcp` (agent server). The help texts, error messages and the README now name `prezzio` and `prezzio-credit`.

### Fixed (findings of the automated reviews of the merged pull requests)
- **Repeat business with `--prepay`**: a borrower who repaid early kept accumulating default risk for the rest of the term, so the share who may borrow again was understated (with a 50% PD and immediate prepayment: 0.50 instead of 0.9439). `loanEconomics` now accumulates the defaults of the borrowers who are still active; without prepayment `noDefault` is still the same number as `survival`, bit for bit.
- **`--churn-slope` accepts a negative value** in the CLI (retention that improves with price), as the library and the docs already did. A blank operand of any numeric option (`--discount ""`, `--prepay " "`) is now an error instead of a silent 0.
- **A stress and the ranges mode without `--seed`** now draw one seed for the whole run, so every scenario meets the same applicants; before, the differences included sampling noise. A seed given by the user changes nothing.
- **MCP**: `market_size` is described as one cohort of potential customers, not a monthly inflow, which is what the lifetime net profit counts.

### Added (MCP: credit timing, repeat business and ranges)
- **`rate_sweep` and `rate_stress` take `discount_pct`, `prepay_pct` and the repeat business inputs** (`repeat_prob`, `cycles`, `opex_repeat`, `repeat_discount_pct`), all optional and without defaults, and repeat them under `assumptions` (`timing`, `repeat_business`; rows also carry `loans_per_borrower` when repeat business is on). **`rate_stress` scenarios can shift `rmax`** (`add` or `mul` on both ends, no `set`), **`pd_sensitivity`, `opex` and `repeat_prob`**, and a new mode `sample` + `ranges` draws N combinations from the user's ranges and returns P10, median and P90 per rate. `rate_losses` and `rate_calibrate` refuse the timing and repeat inputs, as the command line does. New `src/mcp-credit.js`. With none of the new inputs the answers are byte-identical to the previous version (10 requests compared, including errors); the numbers match the command line and `docs/credit.md` (`test/mcp-credit.test.js`).

### Added (credit: assumptions as ranges)
- **`abs-credit stress --sample N --range "funding=8:14,pd=3:9,rmax_add=-10:10"`** draws N combinations (1 to 500) uniformly from the ranges you give, with a fixed seed, and reports for every rate the P10, median and P90 of its profit per applicant, the share of combinations that lose money, the best rate by median and by P10, and the least regret. The ranges are yours and have no defaults; also `lgd`, `rho`, `pd-sensitivity`, `opex` and `repeat-prob`. In the library: `sampleStress` and `parseRanges` in `src/credit-ranges.js`. It adds a mode and changes nothing else: a range with equal ends gives the plain sweep, and `--sample` and `--range` must go together and replace `--scenarios` (checked in `test/credit-sample.test.js`).

### Added (credit: more assumptions to stress)
- **`abs-credit stress --scenario` can shift four more assumptions**: `rmax` (the range of the highest rate applicants accept; `rmax=-10` moves both ends by 10 points, `rmax=x0.8` scales them; setting it to a plain value is refused), `pd-sensitivity`, `opex` and `repeat-prob` (needs repeat business on). In the library: `rmax`, `pdSensitivity`, `opexPerLoan` and `repeatProb` in a scenario of `stressRates`, defined in `src/credit-shifts.js`. A scenario that does not name them is identical to before, including its `params` in the JSON, and a shifted `rmax` gives exactly the sweep with `--rmax` already shifted (both checked in `test/credit-stress-keys.test.js`).

### Added (MCP: lifetime value)
- **`price_sweep` and `price_check` accept the lifetime-value inputs** that the CLI already had: `churn_monthly` (turns it on), `horizon_months`, `discount_monthly`, `cac_per_buyer`, `churn_slope` with `churn_ref_price`, plus `market_size` and `fixed_cost` (and `unit_cost` in `price_check`). With `churn_monthly` the answers add the LTV, LTV/CAC, payback and lifetime profit per potential customer (`best_for_lifetime_profit` and a `lifetime` block per price in `price_sweep`), the assumptions are echoed under `assumptions`, and the answer warns when `unit_cost` is missing because the LTV then counts revenue. Without those inputs the answers are byte-for-byte what they were (checked against the previous version for three requests). `test/mcp-lifetime.test.js` compares the numbers with the engine.

### Added (price-dependent churn)
- **`--churn-slope K` and `--churn-ref-price P`** make the monthly churn of the lifetime model depend on the price: `churn(price) = churn + K x (price - P) / P`, kept between 0 and 1, where `K` is the churn added per +100% of price over the reference (`0.015` is 1.5 points) and `P` is the price at which `--churn` was observed. Both are your assumptions, they go together and they need `--churn`. The lifetime lines print the churn used at each price (`churnAtPrice` in JSON), and in `--config` they are `churnSlope` and `churnRefPrice`. Without them the churn is constant, as before: 4 representative commands (a price, a lifetime sweep, JSON) are byte-for-byte identical to the previous version. `test/churn-slope.test.js` covers the line, a hand calculation, the off case and the validation.

### Added (credit: discounting and early repayment)
- **`--discount N` and `--prepay N` in `abs-credit` and `abs-credit stress`**, both in percent a year and both off by default. `--discount` brings each month's interest, funding and loss to today (the cost of origination is paid today); `--prepay` is the annual probability that a borrower who has not defaulted repays the whole balance early. A repeat loan starts at the end of the previous term, so with `--discount` it is brought back by that many months, and a borrower who repaid early counts as having finished without default and can come back. In the library: `discountRate` and `prepayRate`, and `loanEconomics` also returns `noDefault`. `abs-credit losses`, `abs-credit calibrate` and `simulateSweep` refuse them (their simulated defaults use the undiscounted schedule to maturity). With both off the results are identical to the previous version: five representative commands (sweep, json, repeat business, stress) match byte for byte and the numbers of `loanEconomics` and of a sweep are pinned in `test/credit-timing.test.js`.

### Added (repeat business)
- **`abs-credit` and `abs-credit stress` can count the borrowers who come back.** `--repeat-prob N` (0 to 1) is the share of those who finish the term without default who borrow again, `--cycles N` the loans counted per borrower (the first included), `--opex-repeat N` the cost of a repeat loan and `--repeat-discount N` the points of rate taken off it. Cycle k weighs (survival x repeat-prob)^(k-1). The JSON gains `loansPerApplicant` and `loansPerBorrower` only when it is on, and `volumePerApplicant` then counts every loan. `abs-credit losses` refuses the options (it does not model repeat business). The engine takes `repeatProb`, `repeatCycles`, `repeatOpex` and `repeatDiscount`.
- Results are identical when it is off: six representative commands (sweep, json, stress, losses, cap and max-pd) match `main` byte for byte with a fixed seed, and only the `--help` text changes. `test/credit-repeat.test.js` covers it, pins the numbers of `docs/credit.md` and checks one applicant by hand.

### Changed (exit codes)
- **A command line error now exits with 2 instead of 1**, in `abs` and `abs-credit`: an unknown command or option, a missing or invalid value, an unreadable input file. 0 is success, 2 is bad usage (like `grep` or `curl`), and 1 is kept for a command that ran and failed (for example a lesson of `abs practice` whose command failed). A script that tested for exactly 1 must test for non-zero or 2. Nothing else changes: stdout stays empty on an error and the messages are the same. `test/cli-errors.test.js` and the other tests that checked the error code now check 2.

### Added (CLI result boxes)
- **A result box at the end of `abs <price>` and `abs-credit`, on a terminal only.** One price shows who buys, maybe and does not buy as meters, the PMF score and the profit per potential customer; many runs show the mean PMF and the P10-P90 of profit or revenue; `abs-credit` shows the best rate with its take-up meter, the average PD of the booked loans and the profit per applicant. Pure ASCII, at most 64 columns, and every figure comes from the text printed just above. When the price is below the cost or the optimum is at the edge of the range the box says so with `[!]`.
- Drawn only when a person is looking and color is allowed (a terminal, or `--color`/`FORCE_COLOR`). Piped output, `--json`, csv, `NO_COLOR`, `--no-color` and `TERM=dumb` are byte-for-byte what they were: the 12 representative commands match the previous version except the two `--help` texts. `test/cli-ascii.test.js` covers it.

### Added (CLI flags)
- **`--json`** is `--format json`, in `abs` and `abs-credit`: same stdout, same stderr, never colored. It cannot be combined with another `--format` (`--json cannot be combined with --format csv`), in either order; a `--config` file that sets a format loses to it like to any flag.
- **`-q` / `--quiet`** hides the `Tip:` line that goes to stderr, for one run (`ABS_NO_TIPS=1` did it for the environment). Data, warnings and errors are never hidden: the best price at the edge of the range and "the price is below the cost" still print. `abs-credit` accepts `-q` so one script can call both tools; it prints no tips, so it changes nothing there.
- Results are identical: the output of 12 representative commands (stdout, stderr and exit code) matches the previous version byte for byte, except the two `--help` texts. `test/cli-flags.test.js` covers it.

### Changed (CLI errors and help)
- **Errors are short and say what to try.** A command line error used to print the message and then the whole help (80 lines), and a mistyped command such as `abs swep 3 10` printed the help with no message at all. Now `abs` and `abs-credit` print what failed, one hint line and a pointer to `--help`: `Unknown command: swep` / `Did you mean 'sweep'?`, `Unknown option: --wtpp` / `Did you mean --wtp?`, `--flag=value` gets "write the value after a space", and `abs-credit --lgd 60` says `--lgd` is a fraction and suggests `0.6` (only from 10 up: `--lgd 1.5` or `5` could be a mistyped fraction, so they keep the engine's message). A badly written number such as `49,5`, `1,000`, `$49` or `S/49` is reported as a price problem with a hint, not as an unknown command; a word that starts with a letter (`sweep2`) is still a command. Nothing is guessed when no word is close. The exit code stays 1 and stdout stays empty. The error is red only when stderr allows color (it ignored `NO_COLOR` on a terminal before).
- **`abs --version`, `abs help [command]` and a short guide for a bare `abs`.** `abs help sweep` (or `abs sweep --help`) shows only the usage, examples and options of that command, derived from the same help text. `abs` and `abs-credit` with no arguments print a short guide and exit 0 instead of an error. `abs-credit` also gets `--version` and `help`.
- **`abs --help` leads with examples and ends with the links.** Order: commands, a short list of examples, the common options (customers, your business, run and output), then features, competition, options of one command, more examples, and the documentation and issue links. No line was removed; `--version` and `abs help [command]` were added.
- Results are identical: the output of 12 representative commands (stdout, stderr and exit code) matches the previous version byte for byte. `test/cli-errors.test.js` and `test/cli-help.test.js` cover the new behavior.

### Added (MCP)
- **MCP tools `rate_losses` and `rate_calibrate`.** An agent can now run simulated defaults (`abs-credit losses`) and fit the model to a portfolio by rate band (`abs-credit calibrate`). Both follow the server's rule that the user's assumptions are required: `rate_losses` requires `default_correlation`, `rate_calibrate` requires `pd_sigma` and `pd_sensitivity`, because aggregates cannot identify them. `rate_calibrate` reports `fit_ok` and gives no inputs for the other tools when the model does not reproduce the bands; its `inputs_for_rate_tools` feed `rate_sweep`, `rate_stress` and `rate_losses`. `rate_losses` refuses runs that would be too heavy. `test/mcp.test.js` checks both against the engine.

### Fixed (credit review)
- **`abs-credit calibrate` no longer says the model reproduces the bands when it does not.** The fit sentence was fixed text; it now compares the deviance with its degrees of freedom and says the estimates must not be used when the fit is poor.
- **`calibrate` refuses rates written as fractions** (`0.14`) instead of reading them as 0.14% and returning meaningless numbers.
- One copy of the normal helpers (`src/stats.js`) instead of two; README and `docs/limitations.md` no longer say there is no calibration command, and the README question table lists `losses` and `calibrate`.

### Added (credit losses)
- **`abs-credit losses`: simulated defaults, with defaults that can move together.** The plain sweep returns expected values, so a portfolio always earns the average. `losses` simulates many portfolios in which each loan defaults or not and reports the mean, the 5th and 95th percentile of the profit, the share of portfolios that lose money and the share of loans that default, and marks the best rate by mean and the best rate by P5 (a bad year). `--default-corr` (0 to 0.99) adds a shared shock (one-factor model) without changing the expected loss, only its spread; at 0 the mean matches the plain sweep. `--sim-runs` sets the portfolios (default 300, at most 2000). Engine: `simulateSweep` in `src/credit.js`. Nothing that existed changes. Guide: `docs/credit.md`, with a table pinned by `test/losses.test.js`.

### Added (credit docs)
- **`docs/credit-hybrid.md`: how `abs-credit` fits next to a scoring model.** What each one is for, what this tool does not do (it does not score applicants, does not predict, has no out-of-time validation), ways to combine them that are suggestions and have not been tested here, and the data that would be needed to go further. It does not claim to be better than a scoring model. `test/credit-hybrid.test.js` checks that it does not claim superiority, that its links and commands are real, and that it is reachable from the docs index.

### Added (credit calibration)
- **`abs-credit calibrate FILE.csv`: fit the loan-rate model to your portfolio from aggregates.** One row per rate band (rate, applicants, booked, defaulted within 12 months). It estimates the acceptance range, the median default probability and `rho` by maximum likelihood, with standard errors, the fit band by band and a ready-to-run command. It states what aggregates cannot identify: `--pd-sigma` and `--pd-sensitivity` are assumptions you provide, and the output shows how the median and `rho` move when you change them. Engine in `src/credit-calibrate.js`; shared normal helpers in `src/stats.js`. Includes a synthetic example file generated from known numbers. Nothing that existed changes. Guide: `docs/credit.md`; `test/calibrate.test.js` checks that known numbers are recovered and pins the guide's table.

### Changed (README)
- **The README is now a detailed, visual tour.** It adds a contents line, an install section, "See it in action" with 19 of the existing animations and a new one for the credit stress test (`docs/credit-stress.gif`, captions in Spanish), a stress-test subsection, "Use it from code", "Use it with AI agents", the project layout and the tests. The ICP section and the command table are unchanged. The limit checked by `npm test` goes from 200 to 420 lines, and the warning emoji is gone.
- `docs/agents.md` said the MCP server has three tools; it has four.

### Added (credit docs)
- **`docs/credit-stress-example.md`: a worked example of `abs-credit stress`.** Funding, defaults and collateral recovery shifted one at a time and then together, on the vehicle-loan case, with the rate that holds up and the limits. `test/credit-stress-example.test.js` pins every number, command and claim on the page, and caught a wrong sentence in the first draft.

### Added (credit)
- **`docs/credit-b2b-vehicle.md`: a worked credit case, vehicle loans to businesses.** Three exercises with the existing `abs-credit` (rate and adverse selection, loan size and loss, stress), compared by profit over the amount lent, with what the simulator does not model. It names the official sources to check (SBS, BCRP, SUNARP) as pointers only: identified, not reviewed, and no limit copied. `test/credit-b2b.test.js` pins every number and command on the page.

### Changed (credit docs)
- **`docs/credit-b2b-vehicle.md`: the official sources were read, and the page says which parts.** Each source now lists what was read and what was not. Two findings change the guidance: Law 31143 applies the BCRP maximum rate exclusively to consumer credit and to small and micro business credit, so it may not cover a vehicle loan to a larger company; and the credit-risk regulation lists the supervised financial companies, not lending companies registered only for money-laundering prevention. A note says the model-risk regulation defines a model broadly. Still no limit or figure copied; the test checks it.

### Added (MCP)
- **`rate_stress`, the MCP tool for `abs-credit stress`.** Same required assumptions as `rate_sweep`, plus your own `scenarios` (shifts with `add`, `mul` or `set`) or the illustrative `presets`. The answer gives each scenario's best rate, the profit of every rate in every scenario, the best worst case (null when no rate earns money in all of them) and the least regret, and flags the presets as the tool's choice, not the user's. `rate_sweep` and `rate_stress` share one input parser.

### Added (credit stress)
- **`abs-credit stress <min> <max>`: which rate holds up under worse conditions?** The same sweep under the base assumptions and under scenarios that SHIFT them (`--scenarios adverse,severe` or your own `--scenario "name:funding=+3,pd=x2,lgd=+0.15,rho=+0.2"`), with the best worst case and the least regret across them, like `--wtp-grid` for prices. If no rate earns money in every scenario it says so instead of offering the trivial "do not lend" rate. The presets are illustrative and labeled as such in the output. Library: `stressRates`. `test/stress.test.js`; the presets reproduce the numbers of `docs/credit-b2b-vehicle.md`.

### Added (learning)
- **`abs practice`: learn by doing.** Eight guided lessons (`abs practice`, `abs practice 1` ... `8`) that run the real command with a fixed seed, explain how to read the result, suggest variations and name the typical mistake: one price, a price curve, a wrong WTP assumption, spread, features and must-haves, subscriptions, loan rates and checking against reality. `test/practice.test.js` runs every command a lesson mentions and checks each claim against the output.

### Changed (the command line)
- **The command line is split into modules.** `src/cli.js` (940 lines) is now a 6-line entry point plus `src/cli/` (`args`, `context`, `print`, `usage`, `util`, `tips`, `lessons` and one file per command in `commands/`). No behavior change: stdout, stderr and exit code of 35 commands (price and credit, valid and invalid, with and without color) are byte-identical to before. `test/structure.test.js` keeps every module under 300 lines.
- **Green terminal style.** In a terminal the output is green, the optimum markers and the key lines are brighter, and `--help` opens with an ASCII banner. It is only used when it is safe: never when the output is piped, never with `--format json` or `csv`, and `--no-color` or `NO_COLOR` turn it off (`--color` or `FORCE_COLOR` force it). Piped output is byte-for-byte what it was (checked against `main` on nine commands), so scripts and agents are unaffected. New `src/style.js`, no dependencies; `test/style.test.js`.
- **`--help` is organized in sections** (commands, the customers, features, competition, your business, options for one command, run and output, examples) in both `abs` and `abs-credit`. Every option is still there; `docs/reference.md` is regenerated.

### Added (agents)
- `prezzio-mcp` (`src/mcp.js`): a Model Context Protocol server over stdio, no dependencies, with the tools `price_sweep`, `price_check` and `rate_sweep`. The user's assumptions are required inputs and are echoed in every answer, so an agent has to ask for them instead of inventing them. `test/mcp.test.js` runs it for real.
- `AGENTS.md` (and a `CLAUDE.md` that imports it) for agents that only have a terminal, and `docs/agents.md` with how to connect Claude, Cursor and opencode, and what Devin and ChatGPT can and cannot do.

### Changed
- **The project is now called `prezzio`** (it was `abs-abm`). The package, the repository URLs in `package.json`, the docs, the landing page and the video use the new name. The commands are `prezzio` and `prezzio-credit`; `abs` and `abs-credit` keep working as aliases, so nothing existing breaks. The old repository URL redirects once the repository is renamed on GitHub. The Cloudflare Worker name (`wrangler.jsonc`) is unchanged until the site is deployed under the new name.

### Added (decision rules)
- `--tolerance-pct N` / `tolerancePct`: the "maybe" band as a percentage over each customer's WTP, easier to explain than the dollar tolerance. Only moves customers between "maybe" and "no-buy".
- `--wtp-by-coverage` / `coverageScalesWtp`: value the product at WTP x coverage, so covering half of what a customer needs makes it worth half to them. An assumption, off by default; needs `--features`.
- Both are off by default: without them every result is identical to before (checked against `main`). `test/rules.test.js` covers them.

### Docs
- README section "Define who you sell to (ICP)": the three persona parameters (`wtpRange`, `featuresNeeded`, `toleranceMultiplier`) with a reproducible example and what each one really does. It documents that `toleranceMultiplier` does not change the PMF Score (it only splits non-buyers between "maybe" and "no-buy"). `test/icp.test.js` keeps the quoted numbers honest.

### Fixed
- `persona.featuresNeeded` (and segments' `featuresNeeded`) is now used exactly as given. Before, if you named fewer than 2-4 features each agent was completed with random `Feature A`-`E` that you never offer, so naming fewer features lowered the PMF (52% -> 28% with two features, even offering both). **Results change** for anyone who sets `featuresNeeded` with a fixed `seed`: the numbers move slightly (e.g. 51.58% -> 51.75% in the README example) because the random stream no longer feeds the padding. Without `featuresNeeded` nothing changes.

### Added
- `abs-credit`: sweep the annual rate of a loan and mark the rate with the highest expected profit. Synthetic applicants have a rate they tolerate and a default probability; adverse selection (`--rho`), default loss (`--lgd`), a PD that rises with the rate, a legal cap (`--cap`) and a credit policy (`--max-pd`) are modeled. Library: `src/credit.js` (`sweepRates`, `evaluateRate`, `loanEconomics`, `createApplicants`). Guide: `docs/credit.md`, animation `docs/credit.gif` (scene `credit` in `tools/gifs`). All defaults are illustrative assumptions, not data.

### Docs
- New landing video (`site/abs-abm-es-40s.mp4`, 40 s, 0.9 MB instead of 2.3 MB) rendered with Remotion from real engine numbers: the cafe (what sells most is not what earns most), how the best price moves with the WTP assumption, and the loan rate. Tooling in `tools/video` (not part of the npm package); the subtitles follow the new script.
### Docs
- The README and the package description now present both uses: pricing (`abs`) and the annual rate of a loan (`abs-credit`), with a loan-rate example, a five-step guide, new rows in the command table and the credit limits in "What it does not do".
- The README links to the deployed landing page, and `.gitignore` ignores the local `.wrangler/` folder.

### Docs
- Landing page in Spanish in `site/` (interactive coin-sorter figure driven by the real engine, 40 s video, honest "not a market study" notice) and a `wrangler.jsonc` to serve it as static assets on Cloudflare Workers. It is not deployed and not part of the npm package.

### Docs
- Added the `LICENSE` file (MIT, as `package.json` already declared); the README and the video note link to it. The package description is now in English, like the documentation.

### Docs
- The npm package ships only `src/`, `examples/`, `tools/anchors/` and the CHANGELOG (about 60 kB instead of 10 MB: no animations, video or tests), and `package.json` now has `repository`, `homepage` and `bugs` so that the relative links of the README resolve. A test checks the contents of the package.

### Docs
- Animation for `abs experiment` (`docs/experiment.gif`, scene `experiment` in `tools/gifs`), drawn from the real numbers of the engine.

### New
- **`abs experiment <min> <max>`** and `runPriceExperiment()`: how long does it take, and what does it cost, to find the best price by testing it on visitors? Compares a Thompson-sampling bandit, epsilon-greedy and a classic A/B test on the same simulated customers, against the true expected value of every price (measured on a separate large cohort). Reports the share of the best value earned, the loss per visitor, how often the recommendation is within 2% of the best price, and the visitors needed for 90% confidence. `--cost` scores by profit.

## 2.10.0

### New
- **`abs learn --observed "49:31/200,59:22/190"`** and `learnWtpScale()`: Bayesian learning of how far real willingness to pay is from your assumption. One unknown (a multiplier on every WTP) with a normal prior on its log (`--prior-sd`), updated by the binomial likelihood of each real result. Reports the posterior and credible interval, a fit check per observation (does the shape of your assumed distribution still fit?), and with `abs learn MIN MAX` the predicted share of buyers and revenue (or profit, with `--cost`) per price with credible bands and the probability that each price is the best. Table, json and csv output; `observed` and `priorSd` in `--config`.
- **`tools/anchors/anchors.js`**: turns a JSON or CSV file of observed shelf prices into an `abs --config` file, offline: `--use incumbent` (median price of comparable products as `incumbentPrice`) or `--use wtp-grid` (P10-P90, P25-P75, P50-P90 scenarios for `--wtp-grid`). Reads sizes from product names, drops ambiguous packs, keeps the latest snapshot per product and store.

### Docs
- **README restructured**: the README is now a short entry point (what it is, a 30-second try, a five-step flow, a "which command do I use?" table, and what it does not do). The detail moved to guides in `docs/`: concepts, pricing, calibration, the market, subscriptions, library, reference (with the generated `abs --help`), assumptions (what you assume with each command and how to verify it), limitations and development. Only the main GIFs are shown; the others stay in `docs/`.
- A test checks that every link, image and anchor in the README and the guides resolves, that `docs/reference.md` matches `abs --help`, and that the README stays under 200 lines.

## 2.9.0

### New
- **`abs impact <price> --features "A,B"`** and `featureImpact()`: ranks every feature by the change in the share of buyers if you added it (or removed it, for the ones you offer). Variants run on the same simulated customers as the baseline, with a 95% interval across runs and revenue per customer. Honors `--feature-weights` and `--must-have`; table, json and csv output.
- **Retention and lifetime value**: `--churn R` (monthly share of customers lost) turns on a lifetime model; `--horizon`, `--discount` and `--cac` refine it. Reports LTV per buyer, expected months, LTV/CAC, payback months and profit per potential customer (and net profit with `--market-size`); `sweep` adds the price that maximizes lifetime profit. Library: `churn`, `horizon`, `discount`, `cac`, `computeLifetime()`; `--config` keys of the same names. Without `--churn` nothing changes.
- **Weighted features and must-haves**: `--feature-weights "Feature A=3,Feature B=1"` and `--must-have "Feature D"` (and the same library options and `--config` keys `featureWeights`, `mustHave`). Coverage is weighted by how much each feature matters; an agent who needs a must-have you do not offer never buys. Results carry a `featureBreakdown`. Names are validated (a typo is an error).
- A one-line tip on stderr after most commands: which assumption to verify with real customers (the built-in WTP range, your own range, or survey answers). stdout and json/csv data are untouched; `ABS_NO_TIPS=1` silences it.

## 2.8.0

### New
- **Switching cost**: `--switching-cost N`, `--incumbent-share S`, `--incumbent-price N` (and the same library options and `--config` keys): customers who use an alternative today face your price plus the cost of switching, minus what they stop paying. Results carry an `incumbentBreakdown`. The WTP draws do not change with these options.
- **Pricing surveys**: `abs survey gabor-granger|van-westendorp FILE` reads a survey on its own (demand table and best tested price; the four Van Westendorp price points and the acceptable range), and `--survey TYPE` with `--wtp-file` uses it as the market in every command. `parseGaborGranger()` and `parseVanWestendorp()` in `src/data.js`. `--config` accepts `survey`; json and csv output included. Synthetic examples in `examples/`.
- **`abs check <price> --buyers N --total M`** and `checkObserved()`: compares a real conversion (N of M people who saw the price bought) with simulated groups of the same size, gives a verdict (consistent / borderline / mismatch), and finds the WTP multiplier (and `--wtp` range) that would reproduce it, with a 95% interval. `--config` accepts `buyers` and `total`; json and csv output included.
- **`--wtp-grid "MIN,MAX;MIN,MAX;..."`** (sweep) and `sensitivitySweep()`: runs the same sweep under several WTP ranges and reports the best price of each, plus the price that holds up if your assumption is wrong (best worst case and least regret). `--config` accepts `wtpGrid`; json and csv output included.

### Docs
- Three new README sections with their own GIF (29 GIFs in `docs/`): sensitivity grid, check against reality, pricing surveys.
- The main GIF now shows 999 customers instead of 150.

## 2.7.0

### New
- **`--agents N`**: agents per simulated cohort for single-price, `--runs` and `sweep` (default 30, so existing results do not change; maximum 1,000,000). `quickValidate` accepts `numAgents`. More agents narrow the P10–P90 band (README has a measured table).
- **`--distribution uniform|lognormal|segmented`** / `wtpDistribution`: right-skewed WTP (the range is the 5th–95th percentile) and segmented markets. Default stays `uniform`, so existing results are unchanged.
- **Segments**: `segments: [{ name, share, wtpRange, distribution?, toleranceMultiplier?, featuresNeeded? }]`; results include `segmentBreakdown`, sweep points include `segments`, and the CLI prints a per-segment breakdown.
- **`--config FILE.json`**: all options plus `segments`, `price`, `tolerance` and `sweep`; flags override the file; unknown keys are rejected, keys starting with `_` are notes. `examples/market.json` added.
- `agentDetailLimit` option: return the real WTP, decision and (for segments) segment of every agent, not just the first 10.
- Engine errors in the CLI are reported as a message instead of a stack trace.

### Docs
- Every README section now has its own animated GIF (26 in `docs/`), all in one dark style. The GIFs animate real engine numbers and real CLI output; the main one shows 150 agents reacting to the price.
- `tools/gifs/`: the generator (`gather.js` collects the numbers, `make_gifs.py` draws them) and the SeeCode spec for the flow diagram, so the GIFs can be regenerated.

## 2.6.0

### New
- **Fixed cost and break-even**: `--fixed-cost N` / `fixedCost` adds `breakEvenUnits = ceil(fixedCost / (price − unitCost))` (`null` when the price does not cover the unit cost).
- **Market size**: `--market-size N` / `marketSize` adds `expectedBuyers`, and with a cost `expectedNetProfit` and `breaksEven`. Monte Carlo and the sweep also report `probBreakEven` (share of simulated cohorts that cover the fixed cost).
- Sweep table gains `BE units`, `Net profit` and `P(BE)` columns; CSV/JSON include the new fields.
- `computeEconomics()` exported. Money in the CLI now uses thousands separators.

### Changed
- **README is now a narrative**: the problem, the agents and a real run, each with a GIF (`docs/story-*.gif`). The agents GIF uses counts from a real engine run (60 agents, seed 7); the terminal GIF is the real CLI output. The old `abs-abm.gif` / `abs-abm.mp4` demo (Spanish CLI output) was removed.

## 2.5.0

### New
- **P10 / P50 / P90 bands**: `--runs N` in single-price mode (the sweep already had `--runs`), `runMonteCarlo()` in the API, and a `range` object with the bands on every `sweepPrices` point. The band measures variation between simulated cohorts, not uncertainty in your WTP assumption (documented).
- **`--format table|json|csv`** for single-price, Monte Carlo and sweep modes. In `json`/`csv` mode stdout contains only data; notes and warnings go to stderr.
- The sweep table now prints the spread (P10/P50/P90) at the optimal price.

## 2.4.0

### Changed
- **Everything is now in English**: CLI output and help, error messages (`RangeError`/`TypeError`), code comments, tests, examples, README, CHANGELOG and demo script. The CLI output text changed (e.g. `Precio` → `Price`, `Ganancia` → `Profit`), so scripts that parse it must be updated. Results and numbers are unchanged.
- The demo video and GIF still show the earlier Spanish-language CLI output; they will be regenerated separately.

## 2.3.0

### New
- **Calibration with real data**: `--wtp-file FILE.csv` (+ `--wtp-col`, `--smooth`) and the `wtpSamples` / `wtpSmoothing` API options. Agents resample real answers to "what is the most you would pay?" instead of using an assumed uniform range. Works in single-price mode and in `abs sweep`.
- `parseWtpCsv()` (`src/data.js`): one or several columns (comma, `;` or tab), optional header, currency symbols, BOM, `#` comments, quote-aware fields; non-numeric rows are counted and reported.
- `summarizeWtp()` exported. Warning with fewer than 20 answers; error with fewer than 5.
- `examples/wtp-survey.csv`: **synthetic** example data.

## 2.2.0

### New
- **`abs sweep <min> <max>`** (CLI) and **`sweepPrices()`** (API): price sweep averaging several runs per price (same seeds at every price), PMF/revenue/profit curve, optimal price by revenue and by profit, and near-optimal zone (≥98% of the maximum).
- Sweep options: `--step`, `--runs`, in addition to `--wtp`, `--features`, `--cost` and `--seed`.
- Warnings when the optimum is at an end of the range or no price yields a profit.
- The CLI now has `--help` with subcommands and options.
- Sweep prices keep the precision of the inputs (supports sub-cent prices and steps) and the end-of-range warning is evaluated on the last price actually evaluated.

## 2.1.0

### New
- **Economics**: the result includes `expectedRevenue` (per potential customer). With `unitCost` (API) or `--cost` (CLI) it adds `expectedProfit`, and the CLI warns if the price is below the cost.
- Documented how the optimal price rises with cost (table in the README).

### Changes
- **Input validation**: `price`, `numAgents` and `tolerance` must be numbers > 0 (`numAgents` an integer) and `unitCost` >= 0; otherwise `RangeError`. Previously, values such as `numAgents: 0` or `price: 0` were silently replaced by the default.
- Clarified documentation of `featuresOffered: []` (PMF 0 only with minimum coverage > 0).

## 2.0.0

Changes that **alter the results** compared with 1.x.

### Model
- **Price rule**: an agent buys if `price ≤ WTP`. Before, `|WTP − price| ≤ tolerance` was used, which penalized *low* prices (at $30 with customers of WTP $80–$100 nobody bought and the PMF at $5 was 0%).
- **Features**: they now affect the PMF. Only those who also have at least `minFeatureCoverage` (0.5 by default) of the features they need covered will buy. If you don't declare `featuresOffered`, only price is evaluated.
- **Real `no-buy`**: `maybe` = overpay ≤ 2× tolerance and coverage ≥ half of the required one; the rest is `no-buy`. The PMF does not change because of this.
- **`qualityScore` bounded** to 0–100 (relative price deviation and feature coverage).
- **Uniform shuffle** (Fisher-Yates) of features; before, `sort(() => 0.5 - rng())` favored the first ones.
- `quickValidate` no longer defaults to `Core Feature` / `Basic Analytics` (they did not exist in the agents' catalog).
- `persona.wtpRange` is now respected (it was ignored). An invalid `wtpRange` throws `RangeError`.

### New
- `seed` for reproducible results (`runAbsSimulation`, `quickValidate`, `--seed`).
- `featuresOffered` and `seed` as the 4th argument of `quickValidate`.
- CLI (`src/cli.js`, `bin: abs`) with `--features`, `--wtp` and `--seed`.
- `minFeatureCoverage`; per-agent `featuresCoverage` in `agentDetails`.
- Tests that average many runs, CI on GitHub Actions (Node 18/20/22), GIF and video demo.

## 1.0.0
Initial version.

# Credit: choosing the rate of a loan

Find the annual rate that maximizes the expected profit of a loan product, and see who you lose and who you keep as the rate goes up.

![Bars of profit by rate: take-up falls and the risk of booked loans rises as the rate goes up](credit.gif)

> **Scenario tool, not a credit model.** Every default below (how much rate applicants tolerate, how risky they are, the loss on default) is an **assumption**. Replace them with your own portfolio before reading anything into the numbers.

## What is different from a price

A rate is not a price. Two things change the answer:

1. **Adverse selection.** The applicants with the fewest alternatives are often the riskiest, and they tolerate the highest rates. Raise the rate and the good payers leave first. `--rho` sets how strong that link is (0 = none, 1 = strong).
2. **Default loss.** Each loan can fail. The lender loses `LGD × outstanding balance` and stops receiving interest. A higher rate also makes payments heavier, so the default probability rises with it (`--pd-sensitivity`).

## `prezzio-credit`

```bash
node src/credit-cli.js 15 70 --step 5 --seed 1 --market-size 10000
```

```
  rate  take-up  avg PD   interest   funding      loss      opex    profit/applicant
 15.0%  100.0%    6.4%     779.99 -  418.26 -  203.50 -   80.00       78.23  <- max volume
 ...
 35.0%   62.4%   10.8%    1159.26 -  267.46 -  223.97 -   49.94      617.89  <- max profit
 ...
 60.0%    0.0%    0.0%       0.00      0.00      0.00      0.00        0.00

Best rate by profit: 35.0% -> 617.89 per applicant, take-up 62.4%, avg PD of booked loans 10.8%
```

Per applicant (whether they end up borrowing or not): `interest − funding cost − expected loss − operating cost`. **take-up** is the share of all applicants who end with a loan; **avg PD** is the risk of the loans actually booked, which is where adverse selection shows.

With `npm link` you can type `prezzio-credit` directly.

| I want to… | Option |
|---|---|
| Respect a legal maximum rate | `--cap 36` (the sweep stops there and warns if the optimum sits on the cap) |
| Reject risky applicants | `--max-pd 8` (credit policy: rejects PD above 8%) |
| Use my own cost of funds, loss and term | `--funding 9 --lgd 0.7 --term 36 --amount 8000 --opex 100` |
| Say how much rate my applicants tolerate | `--rmax 25,70` (annual %, uniform between the two) |
| Say how risky they are | `--pd 5 --pd-sigma 0.8` |
| Turn adverse selection off or up | `--rho 0` / `--rho 0.8` |
| Steadier results | `--runs 50 --agents 5000` |
| Count the borrowers who come back | `--repeat-prob 0.7 --cycles 4` (see "Repeat business" below) |
| Discount the cash flows, or let borrowers repay early | `--discount 9 --prepay 8` (see "Timing" below) |
| Machine-readable output | `--format json` (or `--json`) |

Run `prezzio-credit --help` for every option and its default.

## Repeat business: the borrower who comes back

A short loan is often worth more as the first of several. By default every loan stands alone. With `--repeat-prob` the sweep counts the loans that come after: whoever finishes the term **without default** borrows again with that probability, up to `--cycles` loans in all (the first included). Cycle *k* weighs `(survival x repeat-prob)^(k-1)`, where *survival* is the probability of finishing the term without default at that rate, so riskier borrowers weigh less in the later cycles.

```bash
node src/credit-cli.js 20 200 --step 5 --amount 1000 --term 3 --funding 12 --opex 20 --lgd 0.7 --pd 8 --rho 0.6 --rmax 40,200 --agents 1000 --runs 10 --seed 1 --repeat-prob 0.7 --cycles 4 --opex-repeat 5
```

```
Repeat business counted: 4 loans at most per borrower, 70% of those who finish the term borrow again. Profit is per applicant over all their loans, not discounted in time.
Best rate by profit: 100.0% -> 132.82 per applicant, take-up 62.5%, avg PD of booked loans 27.3%, 2.32 loans per borrower
```

| Option | What it does |
|---|---|
| `--repeat-prob N` | 0 to 1, a fraction like `--lgd`. 0 (the default) switches the whole feature off: the results are identical to a run without it |
| `--cycles N` | Loans counted per borrower, the first included (default 1). Needs `--repeat-prob` |
| `--opex-repeat N` | Cost of a repeat loan (default: `--opex`). Often lower: the identity and the score already exist |
| `--repeat-discount N` | Points of annual rate taken off a repeat loan, in percent (default 0) |

What to read from it: with a single loan the same example earns 48.47 per applicant; counting the repeat loans it earns 132.82. Note that `--repeat-prob` is **one number you assume**: it does not depend on the rate or on how the first loan went, so a repeat discount only pays if it raises that probability, and the model cannot tell you whether it does. Measure it from your own renewals. Profit is not discounted in time, the risk of a borrower does not change between loans, and `prezzio-credit losses` does not model repeat business (it refuses the options).

## Timing: discounting and early repayment

By default the profit of a loan is the plain sum of its monthly flows and every loan runs to maturity. For long loans (mortgages, leasing, vehicles) both overstate the value: a sol of interest in year ten is worth less than one today, and many borrowers repay early. Two options, off by default:

```bash
node src/credit-cli.js 8 14 --step 0.5 --amount 160000 --term 120 --funding 8 --opex 2500 --lgd 0.35 --pd 3 --rho 0.5 --rmax 8,14 --agents 1000 --runs 10 --seed 1 --discount 9 --prepay 8
```

```
Timing counted: cash flows discounted at 9% a year (the origination cost is paid today); 8% a year of the borrowers who have not defaulted repay the whole balance early.
Best rate by profit: 11.5% -> 3433.74 per applicant, take-up 42.0%, avg PD of booked loans 4.0%
```

| Option | What it does |
|---|---|
| `--discount N` | Annual rate, in percent (like `--funding`), that brings each month's interest, funding and loss to today. 0 (the default) means undiscounted. The cost of origination (`--opex`) is paid today and is not discounted |
| `--prepay N` | Annual probability, in percent, that a borrower who has not defaulted repays the whole balance early. 0 (the default) means never. The interest of that month is still paid; nothing after it |

What to read from it: the same loan earns 6,473.18 per applicant undiscounted, 4,607.24 with `--discount 9`, 4,696.02 with `--prepay 8` and 3,433.74 with both. The rate that maximizes profit did not move here (11.5%); the profit did. Both numbers are **assumptions you give**: the discount is the return you ask of capital (it is not `--funding`), and the prepayment is the share of your own book that repays early each year (look at your last cohorts).

- With `--repeat-prob`, someone who repaid early counts as having finished without default and can borrow again; a repeat loan starts at the end of the previous term (the schedule of the contract), and with `--discount` its flows are brought back by that many months.
- They apply to `prezzio-credit` and `prezzio-credit stress`. `prezzio-credit losses`, `prezzio-credit calibrate` and the library function `simulateSweep` refuse them: their simulated defaults use the undiscounted schedule to maturity.
- Careful with the unit: here `--discount` is an **annual percent**; in `prezzio` (prices) `--discount` is a monthly fraction.

## From Node.js

```js
const { sweepRates } = require('prezzio/src/credit');
const r = sweepRates(0.15, 0.70, { step: 0.01, runs: 20, seed: 1, fundingCost: 0.09, lgd: 0.7 });
r.optimalByProfit;   // { rate, takeUp, avgPd, profitPerApplicant, ... }
r.optimumAtEdge;     // true if the best rate is at the edge of the range: widen it
```

`createApplicants`, `evaluateRate` and `loanEconomics` are also exported.

## Stress: which rate holds up

The best rate under your base assumptions can lose money if conditions get worse. `stress` runs the same sweep under worse assumptions and finds the rate that still earns money in all of them:

```bash
node src/credit-cli.js stress 15 70 --step 1 --funding 8 --pd 4 --lgd 0.35 --rho 0.5 --seed 42
```

- Each scenario is a **shift of your own assumptions**, not a set of invented values. The presets `adverse` and `severe` (`--scenarios adverse,severe`, the default) are **illustrative**: funding +3 and +6 points, default probability x2 and x3.75, LGD +0.15 and +0.30, rho +0.2 and +0.4. Replace them with what you actually fear:
  `--scenario "fuel:funding=+2,pd=x1.5"` (`+3` adds points, `x2` multiplies, `0.5` with no sign sets the value; the option repeats).
- A scenario can also shift four more assumptions: `rmax` (`rmax=-10` moves both ends of the range applicants accept down by 10 points, `rmax=x0.8` scales them; it cannot be set to a plain value), `pd-sensitivity=x2`, `opex=+40` and `repeat-prob=-0.3` (this one needs `--repeat-prob` and `--cycles`). They show in the output under "Other assumptions changed by a scenario", and a scenario that does not name them is unchanged. The demand side (`rmax`) is the weakest assumption of most cases, so it is the one worth stressing first:

```bash
node src/credit-cli.js stress 15 70 --step 5 --amount 5000 --term 24 --funding 8 --opex 80 --lgd 0.6 --pd 5 --rmax 20,60 --agents 1000 --runs 10 --seed 1 --scenario "Demanda debil:rmax=-10" --scenario "Costo y riesgo:pd-sensitivity=x2,opex=+40"
```

The best rate is 35% in the base (671 per applicant) and 30% when applicants accept 10 points less (402). The best worst case is 30% (at least 402 in every scenario) and the least regret is 35% (never more than 19 below the best rate of any scenario). Here a rate above 50% earns nothing if demand is weak.
- The table shows the profit per applicant of every rate in every scenario, the **best worst case** and the **least regret**, like `--wtp-grid` does for a price.
- If no rate earns money in every scenario, it says so: "no rate holds up". The least-regret rate is then not a recommendation to lend. A rate with a worst profit of 0 is only the rate nobody accepts.
- A stress test shows how much the answer moves, not what will happen. It changes funding, risk, loss and adverse selection together; it does not model sectors or customers' revenue, and its defaults are expected values: for defaults that move together, see the next section.

### Ranges instead of scenarios

A scenario is one guess. When what you do not know is a range (funding between 6% and 12%, the demand 10 points either way), `--sample N --range R` draws N combinations from **your** ranges (uniform, reproducible with `--seed`) and shows, for each rate, the P10, the median and the P90 of its profit per applicant, the share of combinations where it loses money, and the rate with the best median, the best P10 and the least regret:

```bash
node src/credit-cli.js stress 15 70 --step 5 --amount 5000 --term 24 --funding 8 --opex 80 --lgd 0.6 --pd 5 --rmax 20,60 --agents 500 --runs 3 --seed 1 --sample 20 --range "funding=6:12,pd=3:9,rmax_add=-10:10"
```

The best median is 40% (median 592 per applicant, 372 at P10 and 901 at P90); the best P10 is 35% (413 at P10, median 582); the least regret is 40% (never more than 54 below the best rate of any combination). Reading it: 40% earns more in the middle but 35% is safer in the bad combinations, and both beat 15% to 25%.

| Range | Unit | What it does |
|---|---|---|
| `funding`, `pd` | percent | Replaces the base value with a draw from the range |
| `lgd`, `rho`, `pd-sensitivity`, `opex`, `repeat-prob` | as the options | The same (`repeat-prob` needs `--repeat-prob` and `--cycles`) |
| `rmax_add` | percent points | Added to both ends of `--rmax`, like `rmax=-10` in a scenario |

- **No range has a default**: a range is a statement about what you do not know, and only you know that. The output repeats them.
- P10 and P90 are percentiles of the combinations drawn, not of real outcomes: widen or narrow the ranges and they move. `--sample` takes 1 to 500 combinations (every one runs a full sweep: `--agents` and `--runs` set the time), and replaces `--scenarios` and `--scenario`.
- Every combination meets the same applicants, so the differences come only from the assumptions (without `--seed` one seed is drawn for the whole run, so they still share them; the run is then not reproducible). A range with equal ends is the plain sweep with that value.

## Simulated defaults: how wide is the profit?

The sweeps above return **expected** values: every loan is charged its probability of default, so a portfolio always earns exactly the average. A real portfolio does not: loans default or not, and in a bad year many default together. `losses` simulates that. It builds many portfolios, lets each loan default or not, and reports the **spread** of the profit and not only the mean:

```bash
node src/credit-cli.js losses 15 45 --step 5 --seed 1 --default-corr 0.3 --sim-runs 400
```

- `--default-corr` (0 to 0.99) says how much defaults move together. Each simulated portfolio draws one shared shock, a good or a bad year, and every loan defaults with the probability conditional on it (a one-factor model). At 0 the defaults are independent.
- `--sim-runs` is the number of simulated portfolios (default 300, at most 2000). The same random draws are used at every rate, so the curves are comparable.
- The table shows, per rate: the expected value of the plain sweep, the **mean**, the 5th and 95th percentile (**P5**, **P95**) of the profit per applicant, the share of portfolios that **lose money** and the share of loans that default (mean and P95).
- It marks the best rate **by mean** and the best rate **by P5**, the one that holds up best in a bad year.

The correlation does not change the expected loss, only its spread. Same applicants and same loan (the defaults of the page above), at a 30% rate:

| Default correlation | Expected | Mean | Std. dev. | P5 | P95 | Portfolios that lose | Best rate by mean | Best rate by P5 |
|---|---|---|---|---|---|---|---|---|
| 0 | 585 | 585 | 19 | 556 | 617 | 0.0% | 35.0% | 35.0% |
| 0.1 | 585 | 587 | 120 | 351 | 761 | 0.3% | 35.0% | 40.0% |
| 0.3 | 585 | 591 | 213 | 133 | 840 | 1.5% | 35.0% | 45.0% |

- The mean stays at the expected value (the small differences are sampling noise) while the spread grows a lot: at 0.3 the 5th percentile is about a fifth of the mean and 1.5% of the portfolios lose money, where with independent defaults none does.
- The tail changes the choice. At correlation 0.3 the best rate by mean is still 35%, but the rate that holds up best in a bad year moves to 45%: you give up some average profit to be less exposed.
- The correlation is an **assumption**. A snapshot of a portfolio does not measure it; you need the default history of cohorts across years. Choose a few values and look at how the answer moves, as with the other assumptions.
- When a loan defaults within its term follows the same monthly pattern as the plain sweep; it is not tied to the shared shock, which is a simplification. With a small pool (`--agents`), the luck of each loan matters too.

## Calibrate from your portfolio

The sweeps above need numbers you rarely know: the highest rate applicants accept, the median default probability, and how strongly the riskiest applicants tolerate the highest rates (`--rho`). `calibrate` estimates them from **aggregates you already have**: for each rate band you really offered, how many applied, how many took the loan and how many of those defaulted within 12 months. No loan-level data.

```bash
node src/credit-cli.js calibrate examples/credit-portfolio-synthetic.csv
```

The file has one row per band: `rate` (in %), `applicants`, `booked`, `defaulted` (a header is optional, `,` or `;`). The example file is **synthetic**: it was generated from known numbers (acceptance range 12% to 45%, median default 5%, rho 0.5) with a fixed seed, to show that the method recovers them. It is not a real portfolio.

On that file it prints, among other things:

- The acceptance range: 12.2% - 45.1%, with a standard error of about 0.1 points.
- The median default probability: 4.83% (true value 5%).
- rho 0.57, with a standard error of 0.09 (true value 0.5).
- The observed and the fitted take-up and default in every band, and the deviance, to see whether the model reproduces your bands.
- A ready-to-run `prezzio-credit` command with the estimated numbers.

### What aggregates can and cannot tell you

- **Take-up by rate** identifies the acceptance range very well.
- **Default by rate** identifies only two things: the average level of default and how it rises with the rate. The median, the dispersion of risk (`--pd-sigma`) and `rho` are **not separable**: different combinations reproduce the same bands equally well. So `calibrate` takes `--pd-sigma` and `--pd-sensitivity` as **assumptions you provide** and estimates the median and rho given them. It prints how much they move when you change the assumptions. On the example file (the fit stays about as good in every row):

| pd-sigma | pd-sensitivity | Median PD | rho |
|---|---|---|---|
| 0.8 | 0 | 3.90% | 1.00 |
| 0.8 | 0.3 | 6.69% | 0.08 |
| 0.5 | 0.15 | 5.87% | 0.91 |
| 1.1 | 0.15 | 3.65% | 0.43 |

- Read that table before trusting a single rho. The same data give a rho anywhere between near 0 and 1 depending on assumptions the data cannot check. To pin them down you need loan-level history (default by score and by rate over time).
- It assumes the applicants in each band are **comparable**: rates assigned at random, or the same population. If you price by risk, risky applicants get the high rates anyway, the bands are not comparable and rho is not reliable.
- It shows a fit, not a forecast: it says the model reproduces the bands you give it, not that it predicts the next ones.

## What you are assuming, and what to verify

| Assumption | Verify with |
|---|---|
| Applicants accept rates up to a uniform range (`--rmax`) | Take-up at the rates you already offer, per segment |
| Median default probability and its spread (`--pd`, `--pd-sigma`) | Your observed default by cohort and score band |
| Risk and tolerance go together (`--rho`) | Whether default is higher among those who accepted your highest rates |
| Default rises with the rate (`--pd-sensitivity`) | Default by rate bucket, controlling for score: this slope moves the optimum the most and a single snapshot of the portfolio cannot measure it |
| Loss given default (`--lgd`) | Recoveries on defaulted loans |
| Share of borrowers who come back (`--repeat-prob`) | The renewals of your last cohorts: of those who finished the term without default, how many borrowed again and how soon |
| Discount rate and early repayment (`--discount`, `--prepay`) | The return your capital asks for; the share of each cohort that repays the whole balance before maturity, by year |
| Defaults move together (`--default-corr`, only in `losses`) | The default history of cohorts across years: how much the default rate swings from one year to the next |

## What it does not do

- It is **one period, one product**: no refinancing, partial prepayment, delinquency stages, or portfolio dynamics. Simulated defaults add a shared shock for one period, not a path through time.
- It fits your portfolio only through **aggregates by rate band** (`calibrate`, above), which leave some numbers unidentified; there is no loan-level fit.
- Competitors do not react, and the macro rate (central bank) is an input through `--funding`, not something the model explains.

A worked case with numbers, a stress test and the limits: [vehicle loans to businesses](credit-b2b-vehicle.md).

A worked stress test, one risk at a time: [which risk hurts the most](credit-stress-example.md).

How it relates to a credit scoring model, and what it does not claim: [next to a scoring model](credit-hybrid.md).

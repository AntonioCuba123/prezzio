# Limitations

Where the model stops. Read this before deciding anything with it.

![Three limits: no sales data, no competition or capacity, relative results](limits.gif)

## What the simulator does not do

- **It does not fit sales history**: it can be calibrated with survey answers (`--wtp-file`, `--survey`) and compared with a real conversion (`prezzio check`), but it does not learn from purchase history or experiments.
- **It does not model** a rival that answers in rounds, with a delay, or by winning your customers back (a rival can react to your price once, by a rule you declare: see [the market](market.md#a-rival-that-reacts---rival-reaction---current-price)), a capacity limit outside the seasons (`supply` exists only per season: see [seasons](market.md#seasons-seasons-in---config)), or the choice between storing a harvest and selling it now. Churn can change with price (`--churn-slope`, see [subscriptions](subscriptions.md)), but seasons do not combine with churn yet.
- **It is relative**: it compares scenarios with each other; it does not predict absolute sales.

## Credit (`prezzio-credit`)

The credit simulator is one period and one product, and every default (tolerated rate, risk, loss given default) is an assumption, not data. `prezzio-credit calibrate` fits it only to aggregates by rate band, which leave some numbers unidentified, and nothing here has been validated against outcomes. Details: [Credit](credit.md#what-it-does-not-do).

## Model limitations

- Agents are synthetic and independent; WTP follows the distribution you choose (uniform by default, lognormal, segments, or your survey answers).
- Tolerance grows with the agent's WTP (those who pay more are more flexible).
- Agents need features from the `Feature A` … `Feature E` catalog (or those in your `persona`); there are no real feature semantics.
- It is a tool for exploring scenarios, not a substitute for talking to customers.

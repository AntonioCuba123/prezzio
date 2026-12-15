// Terminal-only result boxes (see style.visual). Pure: they take numbers and return lines; nothing is invented here,
// every figure comes from the simulation that was just printed above.
const ascii = require('./ascii');

const row = (label, value, text = '') => `${label.padEnd(9)}${ascii.meter(value / 100)} ${String(Math.round(value)).padStart(3)}%  ${text}`.trimEnd();

// One price, one run: who buys and what it earns per potential customer
function priceBox({ price, columns, buy, maybe, noBuy, total, pmf, profit, revenue, margin, money }) {
  const lines = [
    row('Buy', total ? buy / total * 100 : 0, `${buy} of ${total}`),
    ...(maybe > 0 ? [row('Maybe', maybe / total * 100, `${maybe} of ${total}`)] : []),
    row('No buy', total ? noBuy / total * 100 : 0, `${noBuy} of ${total}`),
    `PMF score ${pmf}%`,
    profit !== undefined ? `Profit per potential customer: ${money(profit)} (unit margin ${money(margin)})` : `Revenue per potential customer: ${money(revenue)}`
  ];
  if (profit !== undefined && margin < 0) lines.push('[!] The price is below the cost: every sale loses money.');
  return ascii.box(`RESULT AT $${price}`, lines, ascii.width(columns));
}

// Many runs: the mean PMF score and where profit or revenue falls across the simulated cohorts
function priceRunsBox({ price, columns, runs, agents, pmf, valueLabel, value, low, high, belowCost, money }) {
  const lines = [
    row('PMF', pmf, `mean, ${runs} runs x ${agents}`),
    `${valueLabel} per customer: ${money(value)} mean`,
    `  P10-P90: ${money(low)} to ${money(high)}`
  ];
  if (belowCost) lines.push('[!] The price is below the cost: every sale loses money.');
  return ascii.box(`RESULT AT $${price}`, lines, ascii.width(columns));
}

// prezzio-credit: the rate that earns most and what happens at it
function rateBox({ rate, columns, takeUp, avgPd, profit, total, warnings }) {
  const lines = [
    row('Take-up', takeUp * 100, 'of applicants accept'),
    `Avg PD of booked loans: ${(avgPd * 100).toFixed(1)}%`,
    `Profit per applicant: ${profit.toFixed(2)}` + (total !== undefined ? ` · total ${total.toFixed(0)}` : '')
  ].map(l => l.replace(' · ', ', '));
  for (const w of warnings) lines.push('[!] ' + w);
  return ascii.box(`BEST RATE ${(rate * 100).toFixed(1)}%`, lines, ascii.width(columns));
}

module.exports = { priceBox, priceRunsBox, rateBox };

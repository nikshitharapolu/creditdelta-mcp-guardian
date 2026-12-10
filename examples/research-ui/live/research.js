const $ = id => document.getElementById(id);
const labels = {
  revenue: 'Revenue', cash: 'Cash', current_debt: 'Current debt',
  net_income: 'Net income', operating_cash_flow: 'Operating cash flow',
};
const format = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2,
});
const usd = value => value == null ? 'Unavailable' : format.format(value);

async function request(path, params) {
  const response = await fetch(path + '?' + new URLSearchParams(params));
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The request failed.');
  return data.result;
}

async function run(form, message, operation) {
  const button = form.querySelector('button');
  button.disabled = true;
  form.setAttribute('aria-busy', 'true');
  $('feedback').textContent = message;
  try {
    await operation();
    $('feedback').textContent = '';
  } catch (error) {
    $('feedback').textContent = error.message;
  } finally {
    button.disabled = false;
    form.removeAttribute('aria-busy');
  }
}

$('search').addEventListener('submit', event => {
  event.preventDefault();
  if ($('compare').hasAttribute('aria-busy')) return;
  $('compare').hidden = true;
  run($('search'), 'Finding companies…', async () => {
    const rows = await request('/api/companies', {q: $('question').value.trim()});
    if (!rows?.length) throw new Error('No SEC matches found. Try the stock ticker.');
    $('company-select').replaceChildren(...rows.map(row =>
      new Option(row.name + ' (' + row.ticker + ')', row.cik)));
    $('compare').hidden = false;
    $('company-select').focus();
  });
});

document.querySelectorAll('[data-query]').forEach(button => button.onclick = () => {
  $('question').value = button.dataset.query;
  $('question').focus();
});

function filing(label, period) {
  const link = $(label + '-filing');
  link.textContent = period.accession || 'Filing ID unavailable';
  if (period.filing_url) link.href = period.filing_url;
  else link.removeAttribute('href');
  $(label + '-date').textContent = 'Period ending ' + period.end;
}

$('compare').addEventListener('submit', event => {
  event.preventDefault();
  run($('compare'), 'Checking with Guardian and fetching SEC data…', async () => {
    const form = $('form').value;
    const metric = $('metric').value;
    const data = await request('/api/comparison', {cik: $('company-select').value, metric, form});
    const change = data.percent_change == null ? 'Unavailable' :
      (data.percent_change > 0 ? '+' : '') + data.percent_change.toFixed(2) + '%';
    $('company').textContent = data.company;
    $('period').textContent = (form === '10-K' ? 'Annual' : 'Quarterly') + ' comparison · ' + form;
    $('change').textContent = change;
    $('comparison-label').textContent = labels[metric] + ' versus previous period';
    $('latest').textContent = usd(data.current.value);
    $('previous').textContent = usd(data.previous.value);
    const max = Math.max(Math.abs(data.current.value), Math.abs(data.previous.value), 1);
    $('latest-bar').style.width = (Math.abs(data.current.value) / max * 100) + '%';
    $('previous-bar').style.width = (Math.abs(data.previous.value) / max * 100) + '%';
    filing('latest', data.current);
    filing('previous', data.previous);
    $('report-text').textContent = labels[metric] + ' was ' + usd(data.current.value) +
      ' for the period ending ' + data.current.end + ' and ' + usd(data.previous.value) +
      ' for the previous period ending ' + data.previous.end + '. Change: ' + change + '.';
    $('home').hidden = $('strip').hidden = true;
    $('result').hidden = false;
    $('result-label').focus();
  });
});

$('new-search').onclick = () => {
  $('result').hidden = true;
  $('home').hidden = $('strip').hidden = false;
  $('question').focus();
};

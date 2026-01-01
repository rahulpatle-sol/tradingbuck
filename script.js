/***********************
 * CONFIG
 ***********************/
const ALPHA_BASE = 'https://www.alphavantage.co/query';
const ALPHA_KEY = '9KLOAI6UFZLSG5PP';

const DEFAULT_STOCKS = ['AAPL', 'MSFT', 'GOOGL'];
const RANGE_DAYS = { '1mo': 30, '3mo': 90, '1y': 365, '5y': 1825 };
/***********************
 * PRESET ASSETS
 ***********************/
const INDIAN_STOCKS = [
  'RELIANCE.BSE',
  'TCS.BSE',
  'INFY.BSE',
  'HDFCBANK.BSE',
  'ICICIBANK.BSE',
  'SBIN.BSE',
  'ITC.BSE',
  'LT.BSE',
  'AXISBANK.BSE',
  'BHARTIARTL.BSE'
];
const STOCK_MAP = {
  'RELIANCE.BSE': 'Reliance Industries',
  'TCS.BSE': 'Tata Consultancy Services',
  'INFY.BSE': 'Infosys',
  'HDFCBANK.BSE': 'HDFC Bank',
  'ICICIBANK.BSE': 'ICICI Bank',
  'SBIN.BSE': 'State Bank of India',
  'ITC.BSE': 'ITC Limited',
  'LT.BSE': 'Larsen & Toubro',
  'AXISBANK.BSE': 'Axis Bank',
  'BHARTIARTL.BSE': 'Bharti Airtel'
};

const CRYPTO_ASSETS = [
  'BTC',
  'ETH',
  'SOL',
  'BNB',
  'XRP',
  'ADA',
  'DOGE',
  'DOT',
  'AVAX',
  'MATIC'
];

/***********************
 * STATE
 ***********************/
const State = {
  portfolio: [],
  currentSymbol: 'AAPL',
  currentRange: '3mo',
  chartType: 'line', // line | candle
  theme: 'dark',

  load() {
   const saved = JSON.parse(localStorage.getItem('portfolio'));

this.portfolio = saved && saved.length
  ? saved
  : [...INDIAN_STOCKS, ...CRYPTO_ASSETS];

    this.currentSymbol = localStorage.getItem('currentSymbol') || this.portfolio[0];
    this.currentRange = localStorage.getItem('currentRange') || '3mo';
    this.chartType = localStorage.getItem('chartType') || 'line';
    this.theme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', this.theme);
  },

  save() {
    localStorage.setItem('portfolio', JSON.stringify(this.portfolio));
    localStorage.setItem('currentSymbol', this.currentSymbol);
    localStorage.setItem('currentRange', this.currentRange);
    localStorage.setItem('chartType', this.chartType);
    localStorage.setItem('theme', this.theme);
  }
};

State.load();

/***********************
 * API
 ***********************/
async function fetchStockData(symbol, range) {
  try {
    const res = await fetch(
      `${ALPHA_BASE}?function=TIME_SERIES_DAILY_ADJUSTED&symbol=${symbol}&apikey=${ALPHA_KEY}`
    );
    const json = await res.json();
    const series = json['Time Series (Daily)'];
    if (!series) throw 'API limit';

    const days = RANGE_DAYS[range];
    const dates = Object.keys(series).slice(0, days).reverse();

    return dates.map(d => ({
      t: new Date(d),
      o: +series[d]['1. open'],
      h: +series[d]['2. high'],
      l: +series[d]['3. low'],
      c: +series[d]['4. close']
    }));
  } catch {
    // fallback mock
    let price = 150;
    return Array.from({ length: 60 }, (_, i) => {
      price += Math.random() * 4 - 2;
      return {
        t: new Date(Date.now() - (60 - i) * 86400000),
        o: price - 1,
        h: price + 2,
        l: price - 2,
        c: price
      };
    });
  }
}

/***********************
 * CHART
 ***********************/
let chart;

function renderChart(data) {
  const ctx = document.getElementById('stockChart');
  if (chart) chart.destroy();

  if (State.chartType === 'line') {
    chart = new Chart(ctx, {
      type: 'line',
      data: {
        datasets: [{
          label: State.currentSymbol,
          data: data.map(d => ({ x: d.t, y: d.c })),
          borderColor: '#1f6feb',
          tension: 0.3
        }]
      },
      options: chartOptions()
    });
  } else {
    chart = new Chart(ctx, {
      type: 'candlestick',
      data: {
        datasets: [{
          label: State.currentSymbol,
          data
        }]
      },
      options: chartOptions()
    });
  }
}

function chartOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { type: 'time' },
      y: { beginAtZero: false }
    }
  };
}const CRYPTO_MAP = {
  BTC: 'Bitcoin',
  ETH: 'Ethereum',
  SOL: 'Solana',
  BNB: 'Binance Coin',
  XRP: 'Ripple',
  ADA: 'Cardano',
  DOGE: 'Dogecoin',
  DOT: 'Polkadot',
  AVAX: 'Avalanche',
  MATIC: 'Polygon'
};


/***********************
 * UI FUNCTIONS
 ***********************/
function showLoading(show) {
  document.getElementById('chartLoading').classList.toggle('hidden', !show);
}

function renderPortfolio() {
  const list = document.getElementById('stockList');
  list.innerHTML = '';

  State.portfolio.forEach(sym => {
    const div = document.createElement('div');
    div.className = 'stock-item' + (sym === State.currentSymbol ? ' active' : '');
    div.innerHTML = `
      <div class="stock-item-header">
        <span class="stock-symbol-text">${sym}</span>
        <button class="remove-btn">X</button>
      </div>
    `;

    div.onclick = () => loadStock(sym);
    div.querySelector('.remove-btn').onclick = e => {
      e.stopPropagation();
      State.portfolio = State.portfolio.filter(s => s !== sym);
      State.save();
      renderPortfolio();
    };

    list.appendChild(div);
  });

  document.getElementById('stockCount').textContent = State.portfolio.length;
}

async function loadStock(symbol) {
  State.currentSymbol = symbol;
  State.save();
  document.getElementById('currentSymbol').textContent = symbol;

  showLoading(true);

  const isCrypto = CRYPTO_ASSETS.includes(symbol);
  const data = isCrypto
    ? await fetchCryptoData(symbol, State.currentRange)
    : await fetchStockData(symbol, State.currentRange);

  renderChart(data);
  showLoading(false);

  const last = data[data.length - 1];
  document.getElementById('currentPrice').textContent = `$${last.c.toFixed(2)}`;
}


/***********************
 * SEARCH + ADD
 ***********************/
const searchInput = document.getElementById('searchInput');
const searchResults = document.getElementById('searchResults');

searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim().toUpperCase();
  searchResults.innerHTML = '';
  if (!q) return;

  const results = [];

  // Crypto search
  Object.entries(CRYPTO_MAP).forEach(([sym, name]) => {
    if (sym.includes(q) || name.toUpperCase().includes(q)) {
      results.push({ symbol: sym, name, type: 'CRYPTO' });
    }
  });

  // Stock search
  Object.entries(STOCK_MAP).forEach(([sym, name]) => {
    if (sym.includes(q) || name.toUpperCase().includes(q)) {
      results.push({ symbol: sym, name, type: 'STOCK' });
    }
  });

  if (!results.length) {
    searchResults.innerHTML = `<div class="search-result-item">No results</div>`;
    return;
  }

  results.forEach(r => {
    const div = document.createElement('div');
    div.className = 'search-result-item';
    div.innerHTML = `
      <div>
        <div class="search-result-symbol">${r.symbol}</div>
        <div class="search-result-name">${r.name} • ${r.type}</div>
      </div>
      <button class="add-btn">
        ${State.portfolio.includes(r.symbol) ? 'Added' : 'Add'}
      </button>
    `;

    const btn = div.querySelector('.add-btn');

    if (State.portfolio.includes(r.symbol)) {
      btn.disabled = true;
    }

    btn.onclick = () => {
      State.portfolio.push(r.symbol);
      State.save();
      renderPortfolio();
      loadStock(r.symbol);
      searchInput.value = '';
      searchResults.innerHTML = '';
    };

    searchResults.appendChild(div);
  });
});




/***********************
 * EVENTS
 ***********************/
document.querySelectorAll('.time-btn').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('.time-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    State.currentRange = b.dataset.range;
    State.save();
    loadStock(State.currentSymbol);
  };
});

document.getElementById('themeToggle').onclick = () => {
  State.theme = State.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', State.theme);
  State.save();
};
async function fetchCryptoData(symbol, range) {
  const interval = '1d';
  const limit = RANGE_DAYS[range] || 90;
  const pair = symbol + 'USDT';

  const res = await fetch(
    `https://api.binance.com/api/v3/klines?symbol=${pair}&interval=${interval}&limit=${limit}`
  );

  const data = await res.json();

  return data.map(d => ({
    t: new Date(d[0]),
    o: +d[1],
    h: +d[2],
    l: +d[3],
    c: +d[4]
  }));
}

/***********************
 * INIT
 ***********************/
renderPortfolio();
loadStock(State.currentSymbol);

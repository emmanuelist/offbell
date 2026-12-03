// The five xStocks Offbell reads, each with the deepest USDC pool on Solana mainnet (CONTEXT, 2026-12-03).
// DATA_CONTRACTS.md "Coverage" mirrors this table.

export type Ticker = 'TSLA' | 'NVDA' | 'SPY' | 'QQQ' | 'AAPL';

export interface PoolRef {
  pool: string;
  mint: string;
  dex: string;
  name: string;
}

export const NAMES: Record<Ticker, string> = { TSLA: 'Tesla', NVDA: 'Nvidia', SPY: 'S&P 500 ETF', QQQ: 'Nasdaq-100 ETF', AAPL: 'Apple' };

/** When each pool was created (CoinGecko `pool_created_at`, read 2026-12-03). History starts after it. */
export const POOL_CREATED: Record<Ticker, string> = {
  TSLA: '2026-02-11T11:43:11Z',
  NVDA: '2026-05-01T00:00:33Z',
  SPY: '2026-02-11T11:14:22Z',
  QQQ: '2026-05-01T00:03:44Z',
  AAPL: '2025-06-27T14:22:00Z',
};

export const COVERAGE: Record<Ticker, PoolRef> = {
  TSLA: { pool: '8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF', mint: 'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB', dex: 'Raydium CLMM', name: 'TSLAx / USDC' },
  NVDA: { pool: '49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6', mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh', dex: 'Raydium CLMM', name: 'NVDAx / USDC' },
  SPY: { pool: '6truu3rZuiB9rKQg4VYC3Dt3QwV7DgwGqXrYUcrvnDDE', mint: 'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W', dex: 'Raydium CLMM', name: 'SPYx / USDC' },
  QQQ: { pool: 'GMjGLWzvK75LPetrgAmdeXnvxc4fUuQPwJxeQqTDU1aG', mint: 'Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ', dex: 'Raydium CLMM', name: 'QQQx / USDC' },
  AAPL: { pool: 'CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y', mint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp', dex: 'Raydium CLMM', name: 'AAPLx / USDC' },
};

export const TICKERS = Object.keys(COVERAGE) as Ticker[];

/** Display order on the page: the busiest pools first. */
export const DISPLAY_ORDER: Ticker[] = ['TSLA', 'NVDA', 'QQQ', 'SPY', 'AAPL'];

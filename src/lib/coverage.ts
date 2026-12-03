// The five xStocks Offbell reads, each with the deepest USDC pool on Solana mainnet (CONTEXT, 2026-12-03).
// DATA_CONTRACTS.md "Coverage" mirrors this table.

export type Ticker = 'TSLA' | 'NVDA' | 'SPY' | 'QQQ' | 'AAPL';

export interface PoolRef {
  pool: string;
  mint: string;
  dex: string;
  name: string;
}

export const COVERAGE: Record<Ticker, PoolRef> = {
  TSLA: { pool: '8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF', mint: 'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB', dex: 'Raydium CLMM', name: 'TSLAx / USDC' },
  NVDA: { pool: '49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6', mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh', dex: 'Raydium CLMM', name: 'NVDAx / USDC' },
  SPY: { pool: '6truu3rZuiB9rKQg4VYC3Dt3QwV7DgwGqXrYUcrvnDDE', mint: 'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W', dex: 'Raydium CLMM', name: 'SPYx / USDC' },
  QQQ: { pool: 'GMjGLWzvK75LPetrgAmdeXnvxc4fUuQPwJxeQqTDU1aG', mint: 'Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ', dex: 'Raydium CLMM', name: 'QQQx / USDC' },
  AAPL: { pool: 'CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y', mint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp', dex: 'Raydium CLMM', name: 'AAPLx / USDC' },
};

export const TICKERS = Object.keys(COVERAGE) as Ticker[];

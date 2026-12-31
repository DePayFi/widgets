// Match the exact settlement token. Do not infer native USDC from a symbol.
const markets = [
  {
    blockchain: 'base',
    network: 'Base',
    gasToken: 'ETH',
    token: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
    routes: [
      { label: 'Swap ETH for USDC on Base', url: 'https://www.bitpont.com/swap/base/eth/usdc/#swap-workspace' },
      { label: 'Bridge USDC from Ethereum to Base', url: 'https://www.bitpont.com/bridge/ethereum/usdc/base/usdc/#bridgeTicket' },
      { label: 'Bridge USDC from Solana to Base', url: 'https://www.bitpont.com/bridge/solana/usdc/base/usdc/#bridgeTicket' },
      { label: 'Bridge Binance-Peg USDC from BNB Smart Chain to Base', url: 'https://www.bitpont.com/bridge/evm-56/usdc/base/usdc/#bridgeTicket' }
    ]
  },
  {
    blockchain: 'arbitrum',
    network: 'Arbitrum',
    gasToken: 'ETH',
    token: '0xaf88d065e77c8cc2239327c5edb3a432268e5831',
    routes: [
      { label: 'Bridge USDC from Base to Arbitrum', url: 'https://www.bitpont.com/bridge/base/usdc/arbitrum/usdc/#bridgeTicket' },
      { label: 'Bridge USDC from Solana to Arbitrum', url: 'https://www.bitpont.com/bridge/solana/usdc/arbitrum/usdc/#bridgeTicket' },
      { label: 'Bridge Binance-Peg USDC from BNB Smart Chain to Arbitrum', url: 'https://www.bitpont.com/bridge/evm-56/usdc/arbitrum/usdc/#bridgeTicket' }
    ]
  },
  {
    blockchain: 'ethereum',
    network: 'Ethereum',
    gasToken: 'ETH',
    token: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
    routes: [
      { label: 'Bridge USDC from Base to Ethereum', url: 'https://www.bitpont.com/bridge/base/usdc/ethereum/usdc/#bridgeTicket' },
      { label: 'Bridge USDC from Solana to Ethereum', url: 'https://www.bitpont.com/bridge/solana/usdc/ethereum/usdc/#bridgeTicket' },
      { label: 'Bridge Binance-Peg USDC from BNB Smart Chain to Ethereum', url: 'https://www.bitpont.com/bridge/evm-56/usdc/ethereum/usdc/#bridgeTicket' }
    ]
  },
  {
    blockchain: 'polygon',
    network: 'Polygon',
    gasToken: 'POL',
    token: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
    routes: [
      { label: 'Bridge USDC from Base to Polygon', url: 'https://www.bitpont.com/bridge/base/usdc/polygon/usdc/#bridgeTicket' },
      { label: 'Bridge USDC from Solana to Polygon', url: 'https://www.bitpont.com/bridge/solana/usdc/polygon/usdc/#bridgeTicket' },
      { label: 'Bridge Binance-Peg USDC from BNB Smart Chain to Polygon', url: 'https://www.bitpont.com/bridge/evm-56/usdc/polygon/usdc/#bridgeTicket' }
    ]
  },
  {
    blockchain: 'avalanche',
    network: 'Avalanche',
    gasToken: 'AVAX',
    token: '0xb97ef9ef8734c71904d8002f8b6bc66dd9c48a6e',
    routes: [
      { label: 'Bridge USDC from Base to Avalanche', url: 'https://www.bitpont.com/bridge/base/usdc/avalanche/usdc/#bridgeTicket' },
      { label: 'Bridge USDC from Solana to Avalanche', url: 'https://www.bitpont.com/bridge/solana/usdc/avalanche/usdc/#bridgeTicket' },
      { label: 'Bridge Binance-Peg USDC from BNB Smart Chain to Avalanche', url: 'https://www.bitpont.com/bridge/evm-56/usdc/avalanche/usdc/#bridgeTicket' }
    ]
  },
  {
    blockchain: 'optimism',
    network: 'Optimism',
    gasToken: 'ETH',
    token: '0x0b2c639c533813f4aa9d7837caf62653d097ff85',
    routes: [
      { label: 'Swap ETH for USDC on Optimism', url: 'https://www.bitpont.com/swap/optimism/eth/usdc/#swap-workspace' },
      { label: 'Bridge USDC from Base to Optimism', url: 'https://www.bitpont.com/bridge/base/usdc/optimism/usdc/#bridgeTicket' },
      { label: 'Bridge USDC from Solana to Optimism', url: 'https://www.bitpont.com/bridge/solana/usdc/optimism/usdc/#bridgeTicket' },
      { label: 'Bridge Binance-Peg USDC from BNB Smart Chain to Optimism', url: 'https://www.bitpont.com/bridge/evm-56/usdc/optimism/usdc/#bridgeTicket' }
    ]
  },
  {
    blockchain: 'solana',
    network: 'Solana',
    gasToken: 'SOL',
    token: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    routes: [
      { label: 'Swap SOL for USDC on Solana', url: 'https://www.bitpont.com/swap/sol/usdc/#swap-workspace' },
      { label: 'Bridge USDC from Base to Solana', url: 'https://www.bitpont.com/bridge/base/usdc/solana/usdc/#bridgeTicket' },
      { label: 'Swap USDT for USDC on Solana', url: 'https://www.bitpont.com/swap/usdt/usdc/#swap-workspace' },
      { label: 'Bridge Binance-Peg USDC from BNB Smart Chain to Solana', url: 'https://www.bitpont.com/bridge/evm-56/usdc/solana/usdc/#bridgeTicket' }
    ]
  }
]

// The router can report a best route before a separate all-routes lookup
// returns empty. Only offer funding for an actual, priced request with neither.
export const canFundEmptyCheckout = ({ accept, foundBest, routes })=>{
  if(foundBest || !Array.isArray(routes) || routes.length !== 0 || accept?.length !== 1) { return false }
  const amount = accept[0]?.amount
  return Number.isFinite(amount) && amount > 0
}

export default ({ type, funding, integration, accept, allow, deny, whitelist, blacklist })=>{
  if(type !== 'payment' || funding !== 'bitpont' || integration || allow || deny || whitelist || blacklist) { return }
  if(!Array.isArray(accept) || accept.length !== 1) { return }

  const payment = accept[0]
  if(typeof payment?.token !== 'string' || payment.fromToken || payment.toToken || payment.fromAmount != null) { return }

  const token = payment.blockchain === 'solana' ? payment.token : payment.token.toLowerCase()
  return markets.find((market)=>market.blockchain === payment.blockchain && market.token === token)
}

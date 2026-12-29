// Match the exact settlement token. Do not infer native USDC from a symbol.
const markets = [
  {
    blockchain: 'base',
    network: 'Base',
    gasToken: 'ETH',
    token: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
    routes: [
      { label: 'Swap ETH for USDC on Base', url: 'https://www.bitpont.com/swap/base/eth/usdc/#swap-workspace' },
      { label: 'Bridge USDC from Ethereum to Base', url: 'https://www.bitpont.com/bridge/ethereum/usdc/base/usdc/#bridgeTicket' }
    ]
  },
  {
    blockchain: 'arbitrum',
    network: 'Arbitrum',
    gasToken: 'ETH',
    token: '0xaf88d065e77c8cc2239327c5edb3a432268e5831',
    routes: [
      { label: 'Swap ETH for USDC on Arbitrum', url: 'https://www.bitpont.com/swap/arbitrum/eth/usdc/#swap-workspace' },
      { label: 'Bridge USDC from Base to Arbitrum', url: 'https://www.bitpont.com/bridge/base/usdc/arbitrum/usdc/#bridgeTicket' }
    ]
  },
  {
    blockchain: 'solana',
    network: 'Solana',
    gasToken: 'SOL',
    token: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    routes: [
      { label: 'Swap SOL for USDC on Solana', url: 'https://www.bitpont.com/swap/sol/usdc/#swap-workspace' },
      { label: 'Bridge USDC from Base to Solana', url: 'https://www.bitpont.com/bridge/base/usdc/solana/usdc/#bridgeTicket' }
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

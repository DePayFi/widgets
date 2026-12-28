// Match the exact settlement token. Do not infer native USDC from a symbol.
const markets = [
  {
    blockchain: 'base',
    network: 'Base',
    token: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
    routes: [
      { label: 'Swap Base ETH', url: 'https://www.bitpont.com/swap/base/eth/usdc/' },
      { label: 'Bridge Ethereum USDC', url: 'https://www.bitpont.com/bridge/ethereum/usdc/base/usdc/' }
    ]
  },
  {
    blockchain: 'arbitrum',
    network: 'Arbitrum',
    token: '0xaf88d065e77c8cc2239327c5edb3a432268e5831',
    routes: [
      { label: 'Swap Arbitrum ETH', url: 'https://www.bitpont.com/swap/arbitrum/eth/usdc/' },
      { label: 'Bridge Base USDC', url: 'https://www.bitpont.com/bridge/base/usdc/arbitrum/usdc/' }
    ]
  },
  {
    blockchain: 'solana',
    network: 'Solana',
    token: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    routes: [
      { label: 'Swap SOL for USDC', url: 'https://www.bitpont.com/swap/sol/usdc/' },
      { label: 'Bridge Base USDC', url: 'https://www.bitpont.com/bridge/base/usdc/solana/usdc/' }
    ]
  }
]

export default ({ type, funding, integration, accept, allow, deny, whitelist, blacklist })=>{
  if(type !== 'payment' || funding !== 'bitpont' || integration || allow || deny || whitelist || blacklist) { return }
  if(!Array.isArray(accept) || accept.length !== 1) { return }

  const payment = accept[0]
  if(typeof payment?.token !== 'string' || payment.fromToken || payment.toToken || payment.fromAmount != null) { return }

  const token = payment.blockchain === 'solana' ? payment.token : payment.token.toLowerCase()
  return markets.find((market)=>market.blockchain === payment.blockchain && market.token === token)
}

import fundingOptions, { canFundEmptyCheckout } from 'src/helpers/fundingOptions'

describe('optional USDC funding', ()=>{
  const base = { blockchain: 'base', token: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' }
  const arbitrum = { blockchain: 'arbitrum', token: '0xaf88d065e77c8cc2239327c5edb3a432268e5831' }
  const ethereum = { blockchain: 'ethereum', token: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' }
  const polygon = { blockchain: 'polygon', token: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359' }
  const avalanche = { blockchain: 'avalanche', token: '0xb97ef9ef8734c71904d8002f8b6bc66dd9c48a6e' }
  const optimism = { blockchain: 'optimism', token: '0x0b2c639c533813f4aa9d7837caf62653d097ff85' }
  const solana = { blockchain: 'solana', token: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' }
  const config = { type: 'payment', funding: 'bitpont', accept: [base] }

  it('does not contradict a best route when the separate list comes back empty', ()=>{
    const request = { accept: [{ ...base, amount: 0.01 }], foundBest: false, routes: [] }
    expect(canFundEmptyCheckout(request)).toBe(true)
    expect(canFundEmptyCheckout({ ...request, foundBest: true })).toBe(false)
    expect(canFundEmptyCheckout({ ...request, routes: [{}] })).toBe(false)
    expect(canFundEmptyCheckout({ ...request, routes: undefined })).toBe(false)
  })

  it('requires a priced payment even if a token was configured', ()=>{
    const empty = { foundBest: false, routes: [] }
    expect(canFundEmptyCheckout({ ...empty, accept: [] })).toBe(false)
    for(const amount of [undefined, 0, -1, NaN, Infinity]) {
      expect(canFundEmptyCheckout({ ...empty, accept: [{ ...base, amount }] })).toBe(false)
    }
  })

  it('only offers help for an explicit, unrestricted payment', ()=>{
    for(const override of [
      { funding: undefined }, { funding: 'https://invalid.example/' }, { type: 'sale' },
      { integration: 'managed' }, { allow: {} }, { deny: {} }, { whitelist: {} }, { blacklist: {} },
      { accept: [] }, { accept: [base, arbitrum] }
    ]) {
      expect(fundingOptions({ ...config, ...override })).toBeUndefined()
    }
  })

  it('checks both network and address, including case for Solana', ()=>{
    for(const payment of [
      { ...base, blockchain: 'arbitrum' }, { ...base, token: 'USDC' },
      { ...polygon, token: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174' }, // Bridged USDC.e
      { ...ethereum, token: polygon.token }, { ...polygon, token: ethereum.token },
      { ...avalanche, token: '0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664' }, // Bridged USDC.e
      { ...optimism, token: '0x7f5c764cbc14f9669b88837ca1490cca17c31607' }, // Bridged USDC.e
      { ...avalanche, token: optimism.token }, { ...optimism, token: avalanche.token },
      { ...solana, token: solana.token.toLowerCase() }, { ...base, fromToken: 'other' },
      { ...base, toToken: 'other' }, { ...base, fromAmount: 1 }, {}
    ]) {
      expect(fundingOptions({ ...config, accept: [payment] })).toBeUndefined()
    }
  })

  it('links only to static routes and never includes order data', ()=>{
    for(const [asset, paths] of [
      [base, ['/swap/base/eth/usdc/#swap-workspace', '/bridge/ethereum/usdc/base/usdc/#bridgeTicket', '/bridge/solana/usdc/base/usdc/#bridgeTicket', '/bridge/evm-56/usdc/base/usdc/#bridgeTicket']],
      [arbitrum, ['/bridge/base/usdc/arbitrum/usdc/#bridgeTicket', '/bridge/solana/usdc/arbitrum/usdc/#bridgeTicket', '/bridge/evm-56/usdc/arbitrum/usdc/#bridgeTicket']],
      [ethereum, ['/bridge/base/usdc/ethereum/usdc/#bridgeTicket', '/bridge/solana/usdc/ethereum/usdc/#bridgeTicket', '/bridge/evm-56/usdc/ethereum/usdc/#bridgeTicket']],
      [polygon, ['/bridge/base/usdc/polygon/usdc/#bridgeTicket', '/bridge/solana/usdc/polygon/usdc/#bridgeTicket', '/bridge/evm-56/usdc/polygon/usdc/#bridgeTicket']],
      [avalanche, ['/bridge/base/usdc/avalanche/usdc/#bridgeTicket', '/bridge/solana/usdc/avalanche/usdc/#bridgeTicket', '/bridge/evm-56/usdc/avalanche/usdc/#bridgeTicket']],
      [optimism, ['/swap/optimism/eth/usdc/#swap-workspace', '/bridge/base/usdc/optimism/usdc/#bridgeTicket', '/bridge/solana/usdc/optimism/usdc/#bridgeTicket', '/bridge/evm-56/usdc/optimism/usdc/#bridgeTicket']],
      [solana, ['/swap/sol/usdc/#swap-workspace', '/bridge/base/usdc/solana/usdc/#bridgeTicket', '/swap/usdt/usdc/#swap-workspace', '/bridge/evm-56/usdc/solana/usdc/#bridgeTicket']]
    ]) {
      const accept = [{ ...asset, receiver: 'merchant', amount: 99 }]
      const { routes } = fundingOptions({ ...config, accept, wallet: 'wallet', payload: 'order' })
      expect(routes.map(({ url })=>url)).toEqual(paths.map((path)=>'https://www.bitpont.com'+path))
    }
  })
})

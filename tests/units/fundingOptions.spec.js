import fundingOptions, { canFundEmptyCheckout } from 'src/helpers/fundingOptions'

describe('optional USDC funding', ()=>{
  const base = { blockchain: 'base', token: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' }
  const arbitrum = { blockchain: 'arbitrum', token: '0xaf88d065e77c8cc2239327c5edb3a432268e5831' }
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
      { ...solana, token: solana.token.toLowerCase() }, { ...base, fromToken: 'other' },
      { ...base, toToken: 'other' }, { ...base, fromAmount: 1 }, {}
    ]) {
      expect(fundingOptions({ ...config, accept: [payment] })).toBeUndefined()
    }
  })

  it('links only to static routes and never includes order data', ()=>{
    for(const [asset, paths] of [
      [base, ['/swap/base/eth/usdc/#swap-workspace', '/bridge/ethereum/usdc/base/usdc/#bridgeTicket']],
      [arbitrum, ['/swap/arbitrum/eth/usdc/#swap-workspace', '/bridge/base/usdc/arbitrum/usdc/#bridgeTicket']],
      [solana, ['/swap/sol/usdc/#swap-workspace', '/bridge/base/usdc/solana/usdc/#bridgeTicket']]
    ]) {
      const accept = [{ ...asset, receiver: 'merchant', amount: 99 }]
      const { routes } = fundingOptions({ ...config, accept, wallet: 'wallet', payload: 'order' })
      expect(routes.map(({ url })=>url)).toEqual(paths.map((path)=>'https://www.bitpont.com'+path))
    }
  })
})

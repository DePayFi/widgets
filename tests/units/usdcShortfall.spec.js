import { request } from '@depay/web3-client'
import Token from '@depay/web3-tokens'
import { ethers } from 'ethers'
import usdcShortfall from 'src/helpers/usdcShortfall'

jest.mock('@depay/web3-client', ()=>({ request: jest.fn() }))
jest.mock('@depay/web3-tokens', ()=>jest.fn())

describe('checking a shortfall after routing returns no options', ()=>{
  const base = { blockchain: 'base', token: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913' }
  const solana = { blockchain: 'solana', token: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' }
  const balance = jest.fn()
  const check = (market, overrides = {}, payment = market, amount = 0.25)=>usdcShortfall({
    configuration: { type: 'payment', funding: 'bitpont', accept: [market], ...overrides },
    accept: [{ ...payment, amount }],
    account: 'payer'
  })

  beforeEach(()=>{
    jest.resetAllMocks()
    Token.mockImplementation(()=>({ balance }))
    Token.solana = { findProgramAddress: jest.fn().mockResolvedValue('token-account') }
  })

  it('avoids RPC for disabled, restricted, mismatched and sub-unit requests', async ()=>{
    expect(await check(base, { funding: undefined })).toBe(false)
    expect(await check(base, { allow: {} })).toBe(false)
    expect(await check(base, {}, solana)).toBe(false)
    expect(await check(base, {}, base, 0.0000001)).toBe(false)
    expect(balance).not.toHaveBeenCalled()
    expect(request).not.toHaveBeenCalled()
  })

  it.each([[0, true], [249999, true], [250000, false], [250001, false], [-1, false]])(
    'compares the full payment against %i atomic units', async (units, expected)=>{
      balance.mockResolvedValue(ethers.BigNumber.from(units))
      expect(await check(base)).toBe(expected)
      expect(Token).toHaveBeenCalledWith({ blockchain: 'base', address: base.token })
      expect(balance).toHaveBeenCalledWith('payer')
    }
  )

  it.each([
    ['ethereum', '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48'],
    ['polygon', '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359'],
    ['avalanche', '0xb97ef9ef8734c71904d8002f8b6bc66dd9c48a6e'],
    ['optimism', '0x0b2c639c533813f4aa9d7837caf62653d097ff85']
  ])('checks native USDC on %s and rejects a different settlement market', async (blockchain, token)=>{
    const market = { blockchain, token }
    expect(await check(market, {}, base)).toBe(false)
    expect(balance).not.toHaveBeenCalled()
    balance.mockResolvedValueOnce(ethers.BigNumber.from(249999)).mockResolvedValueOnce(ethers.BigNumber.from(250000))
    expect(await check(market)).toBe(true)
    expect(await check(market)).toBe(false)
    expect(Token).toHaveBeenCalledWith({ blockchain, address: token })
    expect(request).not.toHaveBeenCalled()
  })

  it('suppresses links on an RPC failure or missing result', async ()=>{
    balance.mockRejectedValueOnce(new Error('offline'))
    expect(await check(base)).toBe(false)
    expect(await check(base)).toBe(false)
    expect(await check(solana)).toBe(false)
  })

  it.each([['0', 6, true], ['249999', 6, true], ['250000', 6, false], ['0', 9, false], ['', 6, false]])(
    'checks the Solana token account with raw balance %s and %i decimals', async (amount, decimals, expected)=>{
      request.mockResolvedValue({ value: { amount, decimals } })
      expect(await check(solana)).toBe(expected)
      expect(Token.solana.findProgramAddress).toHaveBeenCalledWith({ token: solana.token, owner: 'payer' })
      expect(request).toHaveBeenCalledWith('solana://token-account/getTokenAccountBalance')
    }
  )
})

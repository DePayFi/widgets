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

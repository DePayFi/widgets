import ClosableContext from 'src/contexts/ClosableContext'
import ConfigurationContext from 'src/contexts/ConfigurationContext'
import NoPaymentOptionFoundDialog from 'src/dialogs/NoPaymentOptionFoundDialog'
import PaymentRoutingContext from 'src/contexts/PaymentRoutingContext'
import React from 'react'
import WalletContext from 'src/contexts/WalletContext'
import { renderToStaticMarkup } from 'react-dom/server'

jest.mock('src/components/Dialog', ()=>({ body })=>body)
jest.mock('src/graphics/wallets/questions', ()=>()=>null)

describe('USDC funding in the empty checkout', ()=>{
  const accept = [{ blockchain: 'base', token: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913' }]
  const render = (account, funding, fundingAccount, assets = accept)=>renderToStaticMarkup(
    <ConfigurationContext.Provider value={{ type: 'payment', accept: assets, funding }}>
      <WalletContext.Provider value={{ account }}>
        <ClosableContext.Provider value={{ close: jest.fn() }}>
          <PaymentRoutingContext.Provider value={{ fundingAccount }}>
            <NoPaymentOptionFoundDialog/>
          </PaymentRoutingContext.Provider>
        </ClosableContext.Provider>
      </WalletContext.Provider>
    </ConfigurationContext.Provider>
  )

  it('keeps links hidden without an account or explicit opt-in', ()=>{
    expect(render(undefined, 'bitpont')).not.toContain('Bitpont')
    expect(render('payer', undefined, 'payer')).not.toContain('Bitpont')
  })

  it('hides funding when another wallet checked routes or the new lookup is pending', ()=>{
    expect(render('second', 'bitpont', 'first')).not.toContain('Bitpont')
    expect(render('second', 'bitpont')).not.toContain('Bitpont')
  })

  it('offers SOL and Base USDC for the Solana mint with a fee reminder before both links', ()=>{
    const assets = [{ blockchain: 'solana', token: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' }]
    const html = render('payer', 'bitpont', 'payer', assets)
    expect(html).toContain('Need USDC on Solana?')
    expect(html).toContain('Keep SOL for network fees.')
    expect(html).toContain('Bitpont may earn a fee')
    expect(html).toContain('Swap SOL for USDC on Bitpont')
    expect(html).toContain('Bridge Base USDC on Bitpont')
    expect(html.indexOf('Bitpont may earn a fee')).toBeLessThan(html.indexOf('https://www.bitpont.com/swap/sol/usdc/'))
    expect(render('second', 'bitpont', 'first', assets)).not.toContain('Bitpont')
  })

  it('explains how to refresh the paused checkout without implying payment', ()=>{
    const html = render('payer', 'bitpont', 'payer')
    expect(html).toContain('Need USDC on Base?')
    expect(html).not.toContain('Keep SOL')
    expect(html).toContain('restart checkout')
    expect(html).toContain('does not complete this purchase')
  })
})

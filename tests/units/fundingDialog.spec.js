import ClosableContext from 'src/contexts/ClosableContext'
import ConfigurationContext from 'src/contexts/ConfigurationContext'
import NoPaymentOptionFoundDialog, { revealFunding } from 'src/dialogs/NoPaymentOptionFoundDialog'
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

  it.each([
    ['base', accept[0].token, 'Base', 'ETH', 'Ethereum'],
    ['arbitrum', '0xaf88d065e77c8cc2239327c5edb3a432268e5831', 'Arbitrum', 'ETH', 'Base'],
    ['ethereum', '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', 'Ethereum', 'ETH', 'Base'],
    ['polygon', '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359', 'Polygon', 'POL', 'Base'],
    ['avalanche', '0xb97ef9ef8734c71904d8002f8b6bc66dd9c48a6e', 'Avalanche', 'AVAX', 'Base'],
    ['optimism', '0x0b2c639c533813f4aa9d7837caf62653d097ff85', 'Optimism', 'ETH', 'Base'],
    ['solana', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 'Solana', 'SOL', 'Base']
  ])('names the destination and gas token before all %s funding links', (blockchain, token, network, gas, source)=>{
    const assets = [{ blockchain, token }]
    const html = render('payer', 'bitpont', 'payer', assets)
    const reminder = `Keep ${gas} on ${network} for network fees.`
    expect(html).toContain(`Need USDC on ${network}?`)
    expect(html).toContain(reminder)
    expect(html).toContain('Bitpont may earn a fee')
    const bridgeOnly = ['ethereum', 'polygon', 'arbitrum', 'avalanche'].includes(blockchain)
    const swap = `Swap ${gas} for USDC on ${network}`
    if(bridgeOnly) {
      expect(html).not.toContain(swap)
      expect(html).not.toContain('https://www.bitpont.com/swap/')
    } else {
      expect(html).toContain(swap)
    }
    expect(html).toContain(`Bridge USDC from ${source} to ${network}`)
    expect(html).toContain(network === 'Solana' ? 'Swap USDT for USDC on Solana' : `Bridge USDC from Solana to ${network}`)
    expect(html).toContain('source network')
    expect(render('payer', undefined, 'payer', assets)).not.toContain('Bitpont')
    const firstLink = html.indexOf('https://www.bitpont.com/')
    expect(html.indexOf(reminder)).toBeLessThan(firstLink)
    expect(html.indexOf('Bitpont may earn a fee')).toBeLessThan(firstLink)
    expect(html.match(/target="_blank" rel="noopener noreferrer"/g)).toHaveLength(bridgeOnly ? 3 : 4)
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

describe('opening optional funding in a scrollable checkout', ()=>{
  it.each([
    ['two links below the footer', true, 420, 820, 165],
    ['the whole section already fits', true, 120, 640, 25],
    ['a tall section keeps its summary and fee reminder first', true, 190, 900, 155],
    ['closing the section', false, 420, 820, 25],
  ])('%s', (_, open, top, bottom, expected)=>{
    const body = { scrollTop: 25, getBoundingClientRect: ()=>({ top: 60, bottom: 680 }) }
    const section = { open, getBoundingClientRect: ()=>({ top, bottom }) }
    revealFunding(body, section)
    expect(body.scrollTop).toBe(expected)
  })
})

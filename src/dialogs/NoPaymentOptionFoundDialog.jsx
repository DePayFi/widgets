import fundingOptions from '../helpers/fundingOptions'

import Blockchains from '@depay/web3-blockchains'
import ClosableContext from '../contexts/ClosableContext'
import ConfigurationContext from '../contexts/ConfigurationContext'
import Dialog from '../components/Dialog'
import QuestionsGraphic from '../graphics/wallets/questions'
import PaymentRoutingContext from '../contexts/PaymentRoutingContext'
import React, { useContext, useRef } from 'react'
import WalletContext from '../contexts/WalletContext'

// Scroll only the dialog. For tall sections, show the summary and fee reminder first.
export const revealFunding = (body, section)=>{
  if(!body || !section.open) { return }
  const viewport = body.getBoundingClientRect()
  const bounds = section.getBoundingClientRect()
  const shift = Math.min(bounds.bottom - viewport.bottom, bounds.top - viewport.top)
  if(shift > 0) { body.scrollTop += Math.ceil(shift) }
}

export default ()=> {

  const bodyRef = useRef(null)
  const configuration = useContext(ConfigurationContext)
  const { accept } = configuration
  const { close } = useContext(ClosableContext)
  const { wallet, account: walletAddress } = useContext(WalletContext)
  const routing = useContext(PaymentRoutingContext)
  const options = walletAddress && routing?.fundingAccount === walletAddress && fundingOptions(configuration)

  return(
    <Dialog
      bodyRef={ bodyRef }
      header={
        <div className="PaddingTopS PaddingLeftM PaddingRightM TextLeft">
          <a 
            href={`https://support.depay.com?account=${walletAddress}&wallet=${wallet?.name}&query=${encodeURIComponent(`Not enough funds available`)}`}
            target="_blank"
            className="Card secondary small inlineBlock"
          >
            Contact support
          </a>
        </div>
      }
      body={
        <div className="TextCenter">
          
          <div className="GraphicWrapper">
            <QuestionsGraphic/>
          </div>

          <div className="PaddingTopXS PaddingBottomXS">

            <h1 className="LineHeightL Text FontSizeL PaddingTopXS FontWeightBold">Not Enough Funds</h1>
            
            <div className="Text PaddingTopS PaddingBottomXS PaddingLeftM PaddingRightM">
              <strong className="FontSizeM">
                Please check that you have sufficient funds on one of these blockchains:
              </strong>
            </div>

            <div className="Text PaddingTopXS PaddingBottomS PaddingLeftM PaddingRightM">
              { [...new Set(accept.map((accept)=>accept.blockchain))].map((blockchain)=>{return(
                <div key={blockchain} className="Card tiny disabled inlineBlock MarginRightXS MarginBottomXS">
                  <img className={"BlockchainLogo small bottomRight " + Blockchains[blockchain].name} style={{ backgroundColor: Blockchains[blockchain].logoBackgroundColor }} src={ Blockchains[blockchain].logo } alt={ Blockchains[blockchain].label } title={ Blockchains[blockchain].label }/>
                  <span className="PaddingLeftXS ResponsiveText FontWeightLight">{Blockchains[blockchain].label}</span>
                </div>
              )}) }
            </div>

            <div className="Text PaddingBottomXS PaddingLeftM PaddingRightM">
              <div className="Card tiny disabled transparent center Opacity03">
                <div className="ResponsiveText FontWeightLight TextCenter">{walletAddress}</div>
              </div>
            </div>

            { options && (
              <details
                className="Text PaddingTopS PaddingBottomXS PaddingLeftM PaddingRightM"
                onToggle={ (event)=>revealFunding(bodyRef.current, event.currentTarget) }
              >
                <summary>Need USDC on {options.network}?</summary>
                <p className="PaddingTopS PaddingBottomXS">
                  Fund your own wallet on {options.network}. Check the receiving address, minimum received and fees.
                  Use native USDC, not USDC.e. For a bridge, you also need gas on the source network.
                  Keep {options.gasToken} on {options.network} for network fees.
                  Links open Bitpont in a new tab. Bitpont may earn a fee on eligible routes.
                  Once USDC arrives, restart checkout to review the payment.
                  Funding your wallet does not complete this purchase.
                </p>
                { options.routes.map(({ label, url })=>(
                  <div key={url} className="PaddingTopS">
                    <a className="Card secondary small inlineBlock" href={url} target="_blank" rel="noopener noreferrer">
                      {label}
                    </a>
                  </div>
                )) }
              </details>
            ) }

          </div>
        </div>
      }
      footer={
        <div className="PaddingTopXS PaddingRightM PaddingLeftM PaddingBottomM">
          <button className="ButtonPrimary" onClick={ close }>
            Ok
          </button>
        </div>
      }
    />
  )
}

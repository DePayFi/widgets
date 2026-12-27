import fundingOptions from '../helpers/fundingOptions'

import Blockchains from '@depay/web3-blockchains'
import ClosableContext from '../contexts/ClosableContext'
import ConfigurationContext from '../contexts/ConfigurationContext'
import Dialog from '../components/Dialog'
import QuestionsGraphic from '../graphics/wallets/questions'
import React, { useContext, useState } from 'react'
import WalletContext from '../contexts/WalletContext'

export default ()=> {

  const configuration = useContext(ConfigurationContext)
  const { accept } = configuration
  const { close } = useContext(ClosableContext)
  const { wallet, account: walletAddress } = useContext(WalletContext)
  // PaymentProvider pauses route updates when no routes are available.
  // Never reuse this checkout's funding suggestion for another account.
  const [ checkedAccount ] = useState(walletAddress)
  const options = walletAddress && checkedAccount === walletAddress && fundingOptions(configuration)

  return(
    <Dialog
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
              <details className="Text PaddingTopS PaddingBottomXS PaddingLeftM PaddingRightM">
                <summary>Need USDC on {options.network}?</summary>
                <p className="PaddingTopS PaddingBottomXS">
                  Review fees on Bitpont and fund your own wallet. Once the USDC arrives,
                  restart checkout to check your balance and review the payment.
                  Funding your wallet does not complete this purchase.
                </p>
                { options.routes.map(({ label, url })=>(
                  <div key={url} className="PaddingTopS">
                    <a className="Card secondary small inlineBlock" href={url} target="_blank" rel="noopener noreferrer">
                      {label} on Bitpont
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

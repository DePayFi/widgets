/*#if _EVM

import { request } from '@depay/web3-client-evm'
import Token from '@depay/web3-tokens-evm'

/*#elif _SVM

import { request } from '@depay/web3-client-svm'
import Token from '@depay/web3-tokens-svm'

//#else */

import { request } from '@depay/web3-client'
import Token from '@depay/web3-tokens'

//#endif

import { ethers } from 'ethers'
import fundingOptions from './fundingOptions'

// An empty list can also mean the router could not validate its candidates.
// Check the accepted token through the wallet RPC before suggesting a swap.
export default async ({ configuration, accept, account })=>{
  const market = fundingOptions(configuration)
  if(!market || !account || fundingOptions({ ...configuration, accept }) !== market) { return false }
  const { blockchain, token } = market
  try {
    const required = ethers.utils.parseUnits(String(accept[0].amount), 6)
    if(required.lte(0)) { return false }
    let balance
    // Token.balance maps an absent Solana RPC response to zero. Require a
    // reported token amount instead of treating a missing read as a shortfall.
    if(blockchain === 'solana') {
      const address = await Token.solana.findProgramAddress({ token, owner: account })
      if(!address) { return false }
      const result = await request(`solana://${address}/getTokenAccountBalance`)
      const value = result?.value
      if(value?.decimals !== 6 || typeof value.amount !== 'string' || !/^\d+$/.test(value.amount)) { return false }
      balance = ethers.BigNumber.from(value.amount)
    } else {
      balance = await new Token({ blockchain, address: token }).balance(account)
    }
    return ethers.BigNumber.isBigNumber(balance) && balance.gte(0) && balance.lt(required)
  } catch {
    return false
  }
}

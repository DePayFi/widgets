/*#if _EVM

import { request } from '@depay/web3-client-evm'

/*#elif _SVM

import { request } from '@depay/web3-client-svm'

//#else */

import { request } from '@depay/web3-client'

//#endif

import Blockchains from '@depay/web3-blockchains'
import ChangableAmountContext from '../contexts/ChangableAmountContext'
import ConfigurationContext from '../contexts/ConfigurationContext'
import debounce from '../helpers/debounce'
import PaymentRoutingContext from '../contexts/PaymentRoutingContext'
import React, { useState, useContext, useEffect, useCallback, useMemo } from 'react'
import round from '../helpers/round'
import routePayments from '../helpers/routePayments'
import UpdatableContext from '../contexts/UpdatableContext'
import usdcShortfall from '../helpers/usdcShortfall'
import WalletContext from '../contexts/WalletContext'
import ErrorContext from '../contexts/ErrorContext'
import { canFundEmptyCheckout } from '../helpers/fundingOptions'
import { ethers } from 'ethers'

const RELOAD_PERIOD = 15_000;

export default (props)=>{
  const [ allRoutes, setAllRoutes ] = useState()
  const [ updatedRoutes, setUpdatedRoutes ] = useState()
  const [ updatedRouteWithNewPrice, setUpdatedRouteWithNewPrice ] = useState()
  const [ selectedRoute, setSelectedRoute ] = useState()
  const [ slowRouting, setSlowRouting ] = useState(false)
  const [ reloadCount, setReloadCount ] = useState(0)
  const [ allRoutesLoaded, setAllRoutesLoaded ] = useState(false)
  const { account, wallet, solanaPayWallet } = useContext(WalletContext)
  const { updatable } = useContext(UpdatableContext)
  const configuration = useContext(ConfigurationContext)
  const { amountsMissing, amount } = useContext(ChangableAmountContext)
  const { setError } = useContext(ErrorContext)

  // Tie optional funding help to the wallet and checkout that requested routes.
  // Never infer that a late, empty result belongs to the currently visible wallet.
  const fundingSession = useMemo(()=>({ account, wallet, accept: props.accept }), [account, wallet, props.accept])
  const [ fundingCheck, setFundingCheck ] = useState()

  const getPaymentRoutes = async ({ allRoutes, selectedRoute, updatable })=>{
    if(updatable == false || !props.accept || !account) { return }
    const check = configuration.funding === 'bitpont' && { session: fundingSession }
    if(check) { setFundingCheck(check) }
    let foundBest = false
    let slowRoutingTimeout = setTimeout(() => { setSlowRouting(true) }, 3000)
    let allRoutesLoadedStart = Date.now()
    return new Promise((resolve, reject)=>{
      routePayments(Object.assign({}, configuration, {
        accept: props.accept,
        account,
        best: (route)=>{
          if(route) { foundBest = true }
          if(route && !selectedRoute) {
            roundAmounts([route]).then((routes)=>{
              setSelectedRoute(routes[0])
              clearInterval(slowRoutingTimeout)
            })
          }
        }
      }))
      .then((routes)=>{
        if(check && canFundEmptyCheckout({ accept: props.accept, foundBest, routes })) {
          setFundingCheck((latest)=>latest === check ? { ...check, routes } : latest)
        }
        setUpdatedRoutes(routes)
        clearInterval(slowRoutingTimeout)
        resolve()
      }).catch((error)=>{
        setError(error)
        resolve()
      })
    })
  }

  const updateRouteAmount = (route, amountBN)=> {
    route.fromAmount = amountBN.toString()
  }

  const roundAmount = async (route, amountBN)=> {
    if(route.directTransfer){ return route }
    let readableAmount = await route.fromToken.readable(amountBN || route.fromAmount)
    if(round(readableAmount) === 0) { return route }
    let roundedAmountBN = await route.fromToken.BigNumber(round(readableAmount))
    updateRouteAmount(route, roundedAmountBN)
    return route
  }

  const roundAmounts = async (routes)=> {
    return Promise.all(routes.map((route)=>roundAmount(route)))
  }

  const updateRouteWithNewPrice = async ()=> {
    setSelectedRoute({...updatedRouteWithNewPrice})
    setUpdatedRouteWithNewPrice(null)
  }

  const refreshPaymentRoutes = ()=>{
    return getPaymentRoutes({ allRoutes, selectedRoute: undefined, updatable })
  }

  useEffect(() => {
    const timeout = setTimeout(() => {
      if(allRoutesLoaded) { // do not reload if first routes have not been loaded yet
        setReloadCount(reloadCount + 1)
        getPaymentRoutes({ allRoutes, selectedRoute, updatable })
      }
    }, RELOAD_PERIOD);

    return () => clearTimeout(timeout)
  }, [reloadCount, allRoutes, allRoutesLoaded, selectedRoute, updatable])

  useEffect(() => {
    if(account && props.accept && !solanaPayWallet) {
      refreshPaymentRoutes()
    } else if (props.accept === undefined) {
      setSelectedRoute()
      setAllRoutesLoaded(false)
      setUpdatedRoutes()
      setAllRoutes()
    }
  }, [account, solanaPayWallet, props.accept])

  const updateAllRoutes = useCallback(debounce((selectedRoute, updatedRoutes)=>{
    if(updatedRoutes === undefined){ return }
    if(updatedRoutes.length == 0) {
      setAllRoutes(updatedRoutes)
    } else {
      roundAmounts(updatedRoutes).then((roundedRoutes)=>{
        if(typeof selectedRoute == 'undefined') {
          let selectRoute = roundedRoutes[0]
          setSelectedRoute(selectRoute)
        } else {
          const updatedSelectedRoute = roundedRoutes[
            roundedRoutes.findIndex(
              (route)=>(
                route.fromToken.address == selectedRoute.fromToken.address && 
                route.blockchain == selectedRoute.blockchain
              )
            )
          ]
          if(updatedSelectedRoute) {
            if(selectedRoute.fromAmount != updatedSelectedRoute.fromAmount) {
              setUpdatedRouteWithNewPrice(updatedSelectedRoute)
            }
          } else {
            setSelectedRoute(roundedRoutes[0])
          }
        }
        roundedRoutes.assets = updatedRoutes.assets
        setAllRoutes(roundedRoutes)
        setAllRoutesLoaded(true)
      })
    }
  }, 500), [])

  useEffect(()=>{
    updateAllRoutes(selectedRoute, updatedRoutes)
  }, [selectedRoute, updatedRoutes])

  // The exact empty result must still be current after the routing debounce.
  const currentCheck = (
    allRoutes?.length === 0 &&
    fundingCheck?.session === fundingSession &&
    fundingCheck.routes === allRoutes
  ) ? fundingCheck : undefined
  const [ shortfall, setShortfall ] = useState()

  useEffect(()=>{
    if(!currentCheck) { return }
    let active = true
    usdcShortfall({ configuration, accept: props.accept, account }).then((short)=>{
      if(active && short) { setShortfall(currentCheck) }
    })
    return ()=>{ active = false }
  }, [currentCheck, configuration, props.accept, account])

  const fundingAccount = currentCheck && shortfall === currentCheck ? account : undefined

  return(
    <PaymentRoutingContext.Provider value={{
      selectedRoute,
      setSelectedRoute,
      refreshPaymentRoutes,
      allRoutes,
      fundingAccount,
      allRoutesLoaded,
      slowRouting,
      updatedRouteWithNewPrice,
      updateRouteWithNewPrice
    }}>
      { props.children }
    </PaymentRoutingContext.Provider>
  )
}

import { createContext, useContext, useReducer, useEffect, useMemo } from 'react'
import { normalizeCartItem } from '../data/productCatalog'

const CartContext = createContext(null)

const initialState = {
  items: [],
  panelOpen: false,
  sealedStatus: false,
  lastAddedTimestamp: null
}

function initCartState(baseState) {
  try {
    const saved = localStorage.getItem('nomad-manifest')
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) {
        return {
          ...baseState,
          items: parsed.map(normalizeCartItem)
        }
      }
    }
  } catch (e) {
    console.warn('Failed to parse manifest from localStorage')
  }
  return baseState
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM': {
      const existingItemIndex = state.items.findIndex(
        item => item.id === action.payload.id && item.variant === action.payload.variant
      )
      
      let newItems
      if (existingItemIndex >= 0) {
        newItems = [...state.items]
        newItems[existingItemIndex] = {
          ...newItems[existingItemIndex],
          quantity: newItems[existingItemIndex].quantity + 1,
          addedAt: Date.now()
        }
      } else {
        newItems = [...state.items, normalizeCartItem({ ...action.payload, quantity: 1, addedAt: Date.now() })]
      }
      
      return { 
        ...state, 
        items: newItems,
        lastAddedTimestamp: Date.now(),
        lastAddedItem: action.payload
      }
    }
    case 'INCREMENT': {
      const newItems = state.items.map(item => 
        item.id === action.payload.id && item.variant === action.payload.variant
          ? { ...item, quantity: item.quantity + 1, addedAt: item.addedAt || Date.now() }
          : item
      )
      return { ...state, items: newItems, lastAddedTimestamp: Date.now(), lastAddedItem: action.payload }
    }
    case 'DECREMENT': {
      const newItems = state.items.map(item => 
        item.id === action.payload.id && item.variant === action.payload.variant
          ? { ...item, quantity: Math.max(1, item.quantity - 1) }
          : item
      )
      return { ...state, items: newItems }
    }
    case 'REMOVE_ITEM': {
      const newItems = state.items.filter(item => 
        !(item.id === action.payload.id && item.variant === action.payload.variant)
      )
      return { ...state, items: newItems }
    }
    case 'TOGGLE_PANEL':
      return { ...state, panelOpen: action.payload ?? !state.panelOpen, sealedStatus: false }
    case 'CLEAR_CART':
    case 'SEAL_FINISH':
      return { ...state, items: [], sealedStatus: false, panelOpen: false }
    case 'HYDRATE':
      return {
        ...state,
        items: action.payload.map(normalizeCartItem)
      }
    default:
      return state
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, initialState, initCartState)

  // Persist on change
  useEffect(() => {
    try {
      localStorage.setItem('nomad-manifest', JSON.stringify(state.items))
      if (state.items.length > 0) {
        sessionStorage.removeItem('nomad-confirmed-order')
      }
    } catch (e) {
      console.warn('Failed to persist manifest to localStorage')
    }
  }, [state.items])

  const resolvedItems = useMemo(
    () => state.items.map(normalizeCartItem),
    [state.items]
  )

  // Context value helpers
  const totalItems = resolvedItems.reduce((sum, item) => sum + item.quantity, 0)
  const totalPrice = resolvedItems.reduce((sum, item) => {
    const numericPrice = typeof item.price === 'number' 
      ? item.price 
      : parseInt(String(item.price).replace(/[^0-9]/g, ''), 10) || 0
    return sum + (numericPrice * item.quantity)
  }, 0)

  const value = {
    state: {
      ...state,
      items: resolvedItems,
    },
    dispatch,
    totalItems,
    totalPrice
  }

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}

import { useContext } from 'react'
import { AppDataContext, type AppDataContextValue } from './AppDataTypes'

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext)
  if (!context) throw new Error('useAppData deve ser utilizado dentro de AppDataProvider.')
  return context
}

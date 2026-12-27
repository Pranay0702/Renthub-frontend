import React, { createContext, useCallback, useContext, useState } from 'react'
import ConfirmDialog from './ConfirmDialog'

const ConfirmContext = createContext(null)

/** `const confirm = useConfirm()`, then `if (!(await confirm({ title, message }))) return`. */
export const useConfirm = () => useContext(ConfirmContext)

export function ConfirmProvider({ children }) {
  const [question, setQuestion] = useState(null)
  const confirm = useCallback((details) => new Promise(resolve => setQuestion({ ...details, resolve })), [])
  const answer = (yes) => {
    question.resolve(yes)
    setQuestion(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        open={Boolean(question)} title={question?.title} message={question?.message}
        confirmLabel={question?.confirmLabel} variant={question?.variant}
        onConfirm={() => answer(true)} onCancel={() => answer(false)}
      />
    </ConfirmContext.Provider>
  )
}

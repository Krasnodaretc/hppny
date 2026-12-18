import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import type { ReactNode } from 'react'

export type ScreenSwitchProps = {
  /** Сменился — значит сменился экран. */
  screenKey: string
  children: ReactNode
}

/**
 * Уводит старый экран влево и приводит новый справа.
 * reducedMotion="user" гасит само движение, когда система об этом просит,
 * но смену экранов не отменяет — иначе квест встанет.
 */
export function ScreenSwitch({ screenKey, children }: ScreenSwitchProps) {
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={screenKey}
          className="screen"
          initial={{ opacity: 0, x: 56, scale: 0.98 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -56, scale: 0.98 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  )
}

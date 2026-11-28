'use client'

import { Children, ReactNode } from 'react'
import { motion } from 'framer-motion'
import { popIn, stagger, viewport } from '@/lib/motion'

// A grid or list whose children rise in one after another, and fold back when scrolled away
export default function MStagger({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div initial="hidden" whileInView="visible" viewport={viewport} variants={stagger} className={className}>
      {Children.map(children, (child) => (
        <motion.div variants={popIn} className="h-full">
          {child}
        </motion.div>
      ))}
    </motion.div>
  )
}

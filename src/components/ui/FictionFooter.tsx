import { FICTION_NOTICE } from '@/narrative'

export function FictionFooter({ className = '' }: { className?: string }) {
  return <p className={`text-center text-base text-grey ${className}`}>{FICTION_NOTICE}</p>
}

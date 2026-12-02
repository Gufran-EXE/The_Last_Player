import { Button } from '@/components/ui'
import { CREDITS } from '@/data/credits'

export function CreditsPanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="space-y-5 text-xl">
      {CREDITS.map((section) => (
        <section key={section.heading}>
          <h3 className={`tracking-[0.25em] uppercase ${section.warn ? 'text-blood-hot' : 'text-term'}`}>
            {section.heading}
          </h3>
          <ul className={`mt-1 whitespace-pre-wrap ${section.warn ? 'text-blood' : 'text-bone'}`}>
            {section.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}
      <div className="flex justify-end">
        <Button onClick={onClose}>Close</Button>
      </div>
    </div>
  )
}

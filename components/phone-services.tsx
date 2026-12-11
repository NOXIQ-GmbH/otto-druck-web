import { ChevronDown } from "lucide-react";

type Offering = { title: string; text: string; examples: string };

export default function PhoneServices({ items, steps, inquiry, label }: {
  items: Offering[];
  steps: string[][];
  inquiry: string;
  label: string;
}) {
  return (
    <section className="phone-only phone-offerings content-section">
      <a className="button magenta" href={inquiry}>{label}</a>
      {items.map(({ title, text, examples }) => (
        <details key={title}>
          <summary>{title}<ChevronDown size={20} aria-hidden="true" /></summary>
          <p>{text}</p>
          <p>{examples}</p>
        </details>
      ))}
      <details>
        <summary>So läuft Ihr Projekt ab<ChevronDown size={20} aria-hidden="true" /></summary>
        {steps.map(([title, text]) => (
          <p key={title}><strong>{title}</strong><br />{text}</p>
        ))}
      </details>
    </section>
  );
}

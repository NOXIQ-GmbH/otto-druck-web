"use client";

import { usePathname } from "next/navigation";
import { CloudUpload, FilePenLine, House, Layers, MessagesSquare, Smartphone } from "lucide-react";
import { products } from "@/lib/products";

const destinations = [
  { href: "/", label: "Start", Icon: House },
  { href: "/produkte", label: "Produkte", Icon: Layers },
  { href: "/anfrage", label: "Anfrage", Icon: FilePenLine },
  { href: "/druckdaten", label: "Upload", Icon: CloudUpload },
  { href: "/kontakt", label: "Kontakt", Icon: MessagesSquare },
];

const serviceCategories: Record<string, string> = {
  "/gestaltung": "Grafik & Gestaltung",
  "/webdesign": "Webseite",
};

export function PhoneNavigation() {
  const pathname = usePathname() || "/";
  const product = products.find(item => pathname === "/produkte/" + item.slug);
  const category = product?.title ?? serviceCategories[pathname];

  return (
    <nav className="phone-only phone-tabs" aria-label="Schnellzugriff">
      {destinations.map(({ href, label, Icon }) => {
        const current = pathname === href || pathname.startsWith(href + "/");
        const target = href === "/anfrage" && category
          ? "/anfrage?produkt=" + encodeURIComponent(category)
          : href;
        return (
          <a key={href} href={target} aria-current={current ? "page" : undefined}
            onClick={event => {
              // Keep files and form entries when a customer taps the current tab again.
              if (pathname === href && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                event.preventDefault();
                window.scrollTo({ top: 0 });
              }
            }}>
            <Icon size={23} strokeWidth={current ? 2.3 : 1.8} aria-hidden="true" />
            {label}
          </a>
        );
      })}
    </nav>
  );
}

export function InstallGuide() {
  return (
    <details className="phone-only phone-install">
      <summary><Smartphone size={20} aria-hidden="true" />Als App speichern</summary>
      <p><strong>iPhone</strong> Öffnen Sie diese Seite in Safari. Wählen Sie „Teilen“ und dann „Zu Home-Bildschirm hinzufügen“. Aktivieren Sie, falls angeboten, „Als Web-App öffnen“ und tippen Sie auf „Hinzufügen“.</p>
      <p><strong>Android</strong> Öffnen Sie in Chrome das Dreipunkt-Menü. Wählen Sie „Installieren und Verknüpfung erstellen“ oder „Zum Startbildschirm hinzufügen“ und dann „Installieren“.</p>
    </details>
  );
}

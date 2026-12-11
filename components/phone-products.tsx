"use client";

import { useRef, useState } from "react";
import {
  BookOpen, BookText, Box, ChevronRight, CloudUpload, FilePenLine,
  Files, IdCard, Layers, Mail, Monitor, PenTool, Phone, Search,
  ShoppingBag, Signpost, Sticker, Wallpaper, X, type LucideIcon,
} from "lucide-react";
import { products } from "@/lib/products";

const categoryIcons: Record<string, LucideIcon> = {
  geschaeftsausstattung: IdCard,
  "flyer-werbung": Files,
  "broschueren-kataloge": BookOpen,
  "buecher-hardcover": BookText,
  "etiketten-aufkleber": Sticker,
  "plakate-grossformat": Wallpaper,
  werbetechnik: Signpost,
  verpackungen: Box,
  "taschen-beutel": ShoppingBag,
  mailings: Mail,
};

const services = [
  { href: "/produkte", title: "Druckprodukte", hint: "Visitenkarten, Flyer, Bücher und mehr", Icon: Layers },
  { href: "/gestaltung", title: "Design & Medien", hint: "Logos, Layout und Reinzeichnung", Icon: PenTool },
  { href: "/webdesign", title: "Webgestaltung", hint: "Webdesign und Programmierung", Icon: Monitor },
];

function normalize(text: string) {
  return text.toLocaleLowerCase("de")
    .replace(/ß/g, "ss")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/([aou])e/g, "$1")
    .replace(/[^a-z0-9]+/g, "");
}

export function ProductFinder({ compact = false }: { compact?: boolean }) {
  const [query, setQuery] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  const results = products.filter(product => {
    const keywords = [product.title, ...product.items].map(normalize);
    return terms.every(term => keywords.some(keyword => keyword.includes(term)));
  });

  return (
    <div className="phone-only phone-catalog">
      <div role="search" className="phone-search">
        <Search size={21} aria-hidden="true" />
        <input ref={searchInput} type="search" aria-label="Druckprodukte suchen" placeholder="Druckprodukt suchen"
          value={query} onChange={event => setQuery(event.target.value)} />
        {query && (
          <button type="button" aria-label="Suche löschen" onClick={() => {
            setQuery("");
            searchInput.current?.focus();
          }}><X size={20} /></button>
        )}
      </div>
      <div role="status" className="sr-only">
        {terms.length > 0 && (results.length === 1 ? "Eine passende Produktgruppe" : results.length + " passende Produktgruppen")}
      </div>
      {(!compact || terms.length > 0) && (
        <div className="phone-list">
          {results.map(product => {
            const Icon = categoryIcons[product.slug] ?? Layers;
            const examples = product.items.filter(item => terms.some(term => normalize(item).includes(term)));
            return (
              <a key={product.slug} href={"/produkte/" + product.slug}>
                <Icon aria-hidden="true" size={23} />
                <span>{product.title}<small>{(examples.length ? examples : product.items).slice(0, 2).join(" · ")}</small></span>
                <ChevronRight size={19} aria-hidden="true" />
              </a>
            );
          })}
          {!results.length && (
            <div className="phone-empty">
              <p>Kein passendes Produkt gefunden.</p>
              <a href="/anfrage?produkt=Sonstiges">Individuelles Produkt anfragen</a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function PhoneHome() {
  return (
    <section className="phone-only phone-home wrap" aria-label="Druck und Gestaltung">
      <ProductFinder compact />
      <div className="phone-actions">
        <a href="/anfrage"><FilePenLine aria-hidden="true" /><span>Angebot<br />anfragen</span></a>
        <a href="/druckdaten"><CloudUpload aria-hidden="true" /><span>Druckdaten<br />hochladen</span></a>
      </div>
      <h2>Unsere Leistungen</h2>
      <div className="phone-list phone-services">
        {services.map(({ href, title, hint, Icon }) => (
          <a key={href} href={href}>
            <Icon size={24} aria-hidden="true" />
            <span>{title}<small>{hint}</small></span>
            <ChevronRight size={19} aria-hidden="true" />
          </a>
        ))}
      </div>
      <a className="phone-call" href="tel:+493515014904">
        <Phone size={19} aria-hidden="true" />0351 501 49 04
      </a>
    </section>
  );
}

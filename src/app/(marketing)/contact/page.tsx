import type { Metadata } from "next";
import { ContactForm } from "@/components/landing/contact-form";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Send the Phanera team a message.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return (
    <div className="container-reading py-16 sm:py-24">
      <h1 className="text-3xl leading-[1.08] font-medium tracking-[-0.03em] sm:text-[2.75rem]">Contact us</h1>
      <div className="mt-10 max-w-lg">
        <ContactForm />
      </div>
    </div>
  );
}

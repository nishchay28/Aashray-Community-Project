import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import { type ReactNode } from "react";

export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({
  value,
  title,
  children,
}: {
  value: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <AccordionPrimitive.Item value={value} className="rounded-lg border border-slate-200 bg-white">
      <AccordionPrimitive.Header>
        <AccordionPrimitive.Trigger className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-slate-900">
          {title}
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition group-data-[state=open]:rotate-180" />
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>
      <AccordionPrimitive.Content className="px-5 pb-5 text-sm leading-6 text-slate-600">{children}</AccordionPrimitive.Content>
    </AccordionPrimitive.Item>
  );
}

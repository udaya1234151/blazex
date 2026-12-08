import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatLKR(amount: number): string {
  return `LKR ${new Intl.NumberFormat("en-LK", {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export function formatPrice(num: number | string): string {
  const n = typeof num === "string" ? parseFloat(num) : num;
  if (Number.isNaN(n)) return "0.00";
  if (n >= 1000) return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (n >= 1) return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return n.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 6 });
}

export interface WhatsAppQuotationParams {
  quotationRef: string;
  planName: string;
  durationLabel: string;
  email: string;
  customerName?: string;
  customerPhone?: string;
  listPriceLkr: number;
  finalPriceLkr: number;
  couponCode?: string;
  offerLabel?: string;
  features?: string[];
}

export function buildWhatsAppQuotationText(params: WhatsAppQuotationParams): string {
  const discountLkr = Math.max(0, params.listPriceLkr - params.finalPriceLkr);
  const dateStr = new Date().toLocaleString("en-LK", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  const lines = [
    `*BLAZEX SIGNALS — OFFICIAL QUOTATION*`,
    `BlazeX Software Solutions`,
    `--------------------------------`,
    `*Quotation Ref:* ${params.quotationRef}`,
    `*Issued (Colombo):* ${dateStr}`,
    `*Account Email:* ${params.email || "Not provided"}`,
  ];

  if (params.customerName) {
    lines.push(`*Client Name:* ${params.customerName}`);
  }
  if (params.customerPhone) {
    lines.push(`*Client WhatsApp:* ${params.customerPhone}`);
  }

  lines.push(
    `--------------------------------`,
    `*Package:* ${params.planName}`,
    `*Access Duration:* ${params.durationLabel}`,
    `*List Price:* ${formatLKR(params.listPriceLkr)}`
  );

  if (discountLkr > 0) {
    const reason = [params.offerLabel, params.couponCode ? `Coupon ${params.couponCode}` : ""]
      .filter(Boolean)
      .join(" + ");
    lines.push(
      `*Discount${reason ? ` (${reason})` : ""}:* -${formatLKR(discountLkr)}`
    );
  }

  lines.push(`*TOTAL PAYABLE:* *${formatLKR(params.finalPriceLkr)}*`);

  if (params.features && params.features.length > 0) {
    lines.push(`--------------------------------`, `*Included Deliverables:*`);
    params.features.slice(0, 6).forEach((f) => {
      lines.push(`• ${f}`);
    });
  }

  lines.push(
    `--------------------------------`,
    `Please reply with bank transfer / payment details to confirm Quotation *${params.quotationRef}* and activate my Premium access.`
  );

  return lines.join("\n");
}

export function buildWhatsAppUrl(
  phone: string,
  quotation: WhatsAppQuotationParams
): string {
  const cleanPhone = phone.replace(/[^\d]/g, "");
  const normalizedPhone = cleanPhone.startsWith("0")
    ? `94${cleanPhone.slice(1)}`
    : cleanPhone;

  const text = buildWhatsAppQuotationText(quotation);
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(text)}`;
}

export function getDaysRemaining(expiryDate: string | null, isLifetime?: boolean): number | null {
  if (isLifetime) return null;
  if (!expiryDate) return 0;
  const diff = new Date(expiryDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const escaped = str.replace(/"/g, '""');
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@]/.test(escaped) ? `'${escaped}` : escaped;
  return `"${safe}"`;
}

export function exportToCsv(filename: string, headers: string[], rows: unknown[][]) {
  const lines = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((r) => r.map(sanitizeCsvCell).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

import { publicServices } from "./discovery";
import { corePlans, offerById, type Offer } from "./service-catalog";

export const contactServiceOptions = [
  ...publicServices.map(service => ({ value: service.contact, label: service.label })),
  { value: "gis", label: "GIS or field operations" },
  { value: "automation", label: "Reporting or a recurring task" },
  { value: "connected-frontiers", label: "Connected Frontiers workspace setup" },
] as const;

export const engagementOptions = [
  { value: "one-time", label: "One-time help" },
  { value: "ongoing", label: "Ongoing care" },
  { value: "project", label: "Defined project" },
] as const;

export const contactLocations = ["Western Colorado", "Elsewhere in Colorado", "Outside Colorado"] as const;

export type InquirySelection = {
  service: string;
  engagement: string;
  offer: string;
  quantity: string;
};

const serviceChoice = (id: string | null) => contactServiceOptions.find(option => option.value === id);
const engagementChoice = (id: string | null) => engagementOptions.find(option => option.value === id);
export const contactServiceLabel = (id: string) => serviceChoice(id)?.label ?? "General inquiry";
export const engagementLabel = (id: string) => engagementChoice(id)?.label ?? "To discuss";

export function quantityLabel(offer: Offer) {
  switch (offer.price.unit) {
    case "plan": return "Number of Windows workstations";
    case "computer": return "Number of computers";
    case "user": return "Number of covered users";
    case "site": return "Number of offices";
    case "website": return "Number of websites";
    case "application": return "Number of applications";
  }
}

export function validQuantity(value: string, offer: Offer): boolean {
  return !!quantityLabel(offer) && /^[1-9]\d{0,2}$/.test(value) && Number(value) >= offer.price.minimum;
}

export function needsQuantityQuote(offer: Offer, quantity: number) {
  const plan = corePlans.find(item => item.id === offer.id);
  return plan ? quantity > plan.computers : (["site", "website", "application"].includes(offer.price.unit) && quantity > 1);
}

export function inquirySelection(query: URLSearchParams): InquirySelection {
  const requestedOffer = query.get("offer");
  const offer = offerById(requestedOffer);
  const quantity = query.get("quantity") ?? "";
  if (requestedOffer && !offer) return { service: "", engagement: "", offer: "", quantity: "" };
  return {
    service: offer?.service ?? serviceChoice(query.get("service"))?.value ?? "",
    engagement: offer ? "ongoing" : engagementChoice(query.get("engagement"))?.value ?? "",
    offer: offer?.id ?? "",
    quantity: offer && validQuantity(quantity, offer) ? quantity : "",
  };
}

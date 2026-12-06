import { CareGuide, careGuideMetadata } from "../care-guide";
import { itCareGuides } from "../it-care-guides";

const guide = itCareGuides.recovery;
export const metadata = careGuideMetadata(guide);
export default function Page() { return <CareGuide guide={guide} />; }

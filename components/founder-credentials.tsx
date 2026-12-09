import Image from "next/image";

const credentials = [
  {
    title: "OpenAI Consultative Solutions Practitioner",
    issuer: "OpenAI Partner Network",
    description: "Recognizes skills in assessing AI opportunities, defining useful use cases and recommending an AI solution.",
    image: "/credentials/openai-consultative-solutions-practitioner.png",
    issued: "2026-12-09",
    expires: "2027-12-09",
    verificationUrl: "https://oaipartnernetwork.credential.net/c7951411-d846-429a-974a-1008d621bfcf",
  },
  {
    title: "OpenAI Technical Practitioner",
    issuer: "OpenAI Partner Network",
    description: "Recognizes skills in designing and validating OpenAI solutions, including model selection, API integration, retrieval, security governance and data readiness.",
    image: "/credentials/openai-technical-practitioner.png",
    issued: "2026-12-09",
    expires: "2027-12-09",
    verificationUrl: "https://oaipartnernetwork.credential.net/8a22e1b8-76c7-4912-99e8-542c1b58628d",
  },
  {
    title: "ChatGPT Solutions Practitioner",
    issuer: "OpenAI Partner Network",
    description: "Recognizes skills in assessing ChatGPT opportunities, prioritizing customer workflows and recommending a practical next step.",
    image: "/credentials/chatgpt-solutions-practitioner.png",
    issued: "2026-12-09",
    expires: "2027-12-09",
    verificationUrl: "https://oaipartnernetwork.credential.net/a855d53b-023f-48ac-bfc8-c776272706cd",
  },
  {
    title: "ChatGPT Deployment Practitioner",
    issuer: "OpenAI Partner Network",
    description: "Recognizes skills in planning and managing a ChatGPT rollout, from setup and governance through adoption and measuring results.",
    image: "/credentials/chatgpt-deployment-practitioner.png",
    issued: "2026-12-09",
    expires: "2027-12-09",
    verificationUrl: "https://oaipartnernetwork.credential.net/a8a6270e-e38e-4cd7-962f-441795d5a0ec",
  },
];

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function FounderCredentials() {
  return (
    <section className="content-section" id="credentials" aria-labelledby="credentials-heading">
      <h2 id="credentials-heading">Credentials</h2>
      <p>Professional credentials earned by Christopher Randall, founder of Randall Automation Works.</p>
      <ul className="credential-list" role="list">
        {credentials.map((credential) => (
          <li key={credential.verificationUrl} className="plain-card credential-card">
            <Image src={credential.image} alt="" width={120} height={120} className="credential-badge" unoptimized />
            <div>
              <h3>{credential.title}</h3>
              <p>{credential.issuer}</p>
              <p>{credential.description}</p>
              <p>
                Issued <time dateTime={credential.issued}>{dateFormat.format(new Date(credential.issued))}</time>
                {" · "}
                Expires <time dateTime={credential.expires}>{dateFormat.format(new Date(credential.expires))}</time>
              </p>
              <a className="text-link" href={credential.verificationUrl} aria-label={"Verify credential for " + credential.title}>
                Verify credential
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

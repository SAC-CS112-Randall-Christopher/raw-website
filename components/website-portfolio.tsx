import Image from "next/image";
import Link from "next/link";

const projects = [
  {
    name: "Randall Automation Works",
    relationship: "RAW’s own website",
    image: "raw",
    alt: "Copper lettering and a dark mountain illustration on the RAW homepage",
    description: "The site you’re on. I built it so small businesses can find the right service, see pricing and get in touch.",
  },
  {
    name: "JBI Construction",
    relationship: "Client website",
    image: "jbi-construction",
    alt: "JBI Construction homepage with a residential project photo and its blue logo",
    description: "For this residential contractor, I built the site around the decisions a homeowner makes before reaching out: what work the company does, what its projects look like and how to get in touch.",
    highlights: [
      "Project photos show the kind of residential work the company takes on.",
      "Service information helps homeowners decide whether their project fits.",
      "A clear contact path gives interested homeowners a next step.",
    ],
    url: "https://jbiconstructionoc.com/",
  },
  {
    name: "True to Plan",
    relationship: "RAW product website",
    image: "true-to-plan",
    alt: "True to Plan homepage showing an illustrated construction plan beside the product introduction",
    description: "A product website that shows contractors how the estimating workflow moves from plans to a proposal.",
    url: "https://truetoplan.com/",
  },
  {
    name: "Connected Frontiers",
    relationship: "RAW product website",
    image: "connected-frontiers",
    alt: "Connected Frontiers homepage with a cream background and links to browse industries and the workspace",
    description: "A business software website that helps buyers find the pages for their industry and explore the workspace.",
    url: "https://connectedfrontiers.com/",
  },
];

export function WebsitePortfolio() {
  return (
    <section className="website-portfolio" id="website-examples" aria-labelledby="website-examples-heading">
      <div className="shell">
        <h2 id="website-examples-heading">Websites I’ve built</h2>
        <div className="website-portfolio-grid">
          {projects.map((project) => (
            <article className="website-project" key={project.image}>
              <Image src={`/images/website-design/${project.image}.webp`} width={1200} height={750} alt={project.alt} unoptimized />
              <div className="website-project-copy">
                <h3>{project.name}</h3>
                <p><strong>{project.relationship}</strong></p>
                <p>{project.description}</p>
                {project.highlights && <ul>{project.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul>}
                {project.url ? <a className="text-link" href={project.url}>Visit {project.name}</a> : <Link className="text-link" href="/">Visit the RAW homepage</Link>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

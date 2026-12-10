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
    description: "A residential contractor website that helps homeowners browse finished work, compare renovations and call about a project.",
    caseStudy: "#jbi-construction-case-study",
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
                {project.caseStudy && <a className="text-link" href={project.caseStudy}>Read the {project.name} case study</a>}
                {project.url ? <a className="text-link" href={project.url}>Visit {project.name}</a> : <Link className="text-link" href="/">Visit the RAW homepage</Link>}
              </div>
            </article>
          ))}
        </div>
        <article className="website-project website-case-study" id="jbi-construction-case-study" aria-labelledby="jbi-case-study-heading">
          <div className="website-project-copy">
            <h3 id="jbi-case-study-heading">JBI Construction website case study</h3>
            <p><strong>Residential contractor website · Tustin, California</strong></p>
            <p>I built JBI Construction’s website around three questions homeowners ask when choosing a contractor. What kind of work do you do? Can I see examples? How do I get in touch about my project?</p>
            <h4>What I built</h4>
            <p>The homepage opens with a finished JBI project. The project gallery shows kitchens, baths, outdoor living spaces, and custom cabinetry. Paired before-and-after photos show how JBI changed a kitchen, a fireplace and living room, and a primary bath. A separate gallery shows the foundation reinforcement, structural supports, and framing behind the finished spaces.</p>
            <p>I organized the site so visitors can jump straight to the work, transformations, or services. The services section explains JBI’s residential construction, project coordination, and renovation work. Tap-to-call links appear in the navigation, near the top of the page, and at the end.</p>
            <h4>From project photos to a phone call</h4>
            <p>A homeowner can see work similar to what they have in mind, check whether the project fits JBI’s services, and call from the same page to discuss it.</p>
            <div className="website-design-actions">
              <a className="text-link" href="https://jbiconstructionoc.com/">Visit the JBI Construction website</a>
              <a className="text-link" href="/case-studies/jbi-construction.pdf" download>Download the case study (PDF)</a>
              <Link className="text-link" href="/contact?service=website&from=website-design">Request a contractor website quote</Link>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

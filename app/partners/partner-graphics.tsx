import Image from "next/image";
import Link from "next/link";
import {
  partnerGraphicsAnchor,
  partnerGraphicsArchive,
  partnerGraphicsAssetRoot,
  partnerGraphicsSeries,
  partnerGraphicsSlideFiles,
} from "../../lib/partner-graphics";

const slideTopics = ["What it offers", "What stands out", "Small-business example", "How it fits with RAW"];

export function PartnerGraphics() {
  return (
    <section id={partnerGraphicsAnchor} className="partner-graphics" aria-labelledby="partner-graphics-heading">
      <div className="partner-graphics-header">
        <div>
          <h2 id="partner-graphics-heading">Partner graphics</h2>
          <p>See how five technology partners fit into small-business IT. The examples show how each technology could be used.</p>
        </div>
        <a className="button button-secondary" href={partnerGraphicsArchive} download>
          Download all 20 graphics (ZIP)
        </a>
      </div>

      {partnerGraphicsSeries.map((partner) => {
        const assetRoot = partnerGraphicsAssetRoot + "/" + partner.folder;
        return (
          <details key={partner.folder} className="partner-series">
            <summary>
              <span className="partner-series-heading">
                <span>
                  <strong>{partner.name}</strong>
                  <span>{partner.category} · View four slides</span>
                </span>
                <Image
                  src={assetRoot + "/" + partnerGraphicsSlideFiles[0]}
                  alt=""
                  width={1280}
                  height={720}
                  loading="lazy"
                  unoptimized
                />
              </span>
            </summary>
            <p className="partner-series-relationship">{partner.relationship}</p>
            <div className="partner-series-slides">
              {partner.slides.map(([heading, summary, points], index) => (
                <figure className="partner-slide" key={heading}>
                  <Image
                    src={assetRoot + "/" + partnerGraphicsSlideFiles[index]}
                    width={1280}
                    height={720}
                    alt={partner.name + " — " + heading + ". " + summary}
                    loading="lazy"
                    unoptimized
                  />
                  <figcaption>
                    <p className="partner-slide-topic">{slideTopics[index]}</p>
                    <h3>{heading}</h3>
                    <p>{summary}</p>
                    <dl>
                      {points.map(([label, explanation]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{explanation}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="partner-slide-links">
                      <a
                        className="text-link"
                        href={assetRoot + "/" + partnerGraphicsSlideFiles[index]}
                        download={partner.folder + "-" + partnerGraphicsSlideFiles[index]}
                        aria-label={"Download " + partner.name + " “" + heading + "” PNG"}
                      >
                        Download PNG
                      </a>
                      {index === partnerGraphicsSlideFiles.length - 1 && (
                        <Link className="text-link" href={partner.service}>{partner.callToAction}</Link>
                      )}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </details>
        );
      })}
    </section>
  );
}

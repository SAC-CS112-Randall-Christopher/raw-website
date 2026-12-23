import { coverageStatement } from "../lib/discovery";
import { launchOfferFaqs } from "../lib/launch-offer";
import { careFaqs } from "../lib/service-catalog";

export type InfoCard = { title: string; text: string; label?: string; details?: string[]; href?: string; linkLabel?: string };
export type PriceRow = { name: string; price: string; description: string };
export type ContentSection = { id?: string; priceRows?: PriceRow[]; heading: string; intro?: string; bullets?: string[]; cards?: InfoCard[]; callout?: { title: string; text: string } };
export type PageFaq = { question: string; answer: string };
type PageClosing = {
  heading: string;
  text: string;
  action: { label: string; href: string };
  alternative?: { label: string; href: string };
};
export type PageContent = { slug: string; navLabel: string; metaTitle: string; eyebrow: string; title: string; lead: string; metaDescription: string; aside: string; sections: ContentSection[]; closing?: PageClosing; faqs?: PageFaq[]; indexable?: boolean };

export const pages: PageContent[] = [
  {
    slug: "website-design",
    navLabel: "Website Design",
    metaTitle: "Small Business Website Design Nationwide | RAW",
    eyebrow: "Small-business website design",
    title: "I built the website you’re on right now.",
    lead: "Make it easy for customers to see your work and call, book or request a quote from their phones. I design and redesign websites for small businesses remotely across the United States.",
    metaDescription: "Website design for small businesses across the United States, using WCAG 2.2 Level AA as the accessibility standard. See Chris Randall’s work and request a quote.",
    aside: "Have a site already? Send me the link and tell me what you’d like it to do better. Starting from scratch? Tell me what you do and how customers usually get in touch.",
    sections: [
      {
        heading: "Make it easy for customers to hire you",
        cards: [
          { title: "A site that works on a phone", text: "Show your services, where you work and examples of your work. Give visitors an easy way to call or request a quote." },
          { title: "A clear path from search to inquiry", text: "Set up useful service pages, page titles and a sitemap. Connect your quote form or existing booking tool and check that it works before launch." },
          { title: "A launch you can plan around", text: "We agree on the pages, who supplies the copy and photos, and what revisions are included. If you have an existing site, we plan redirects for the pages that move." },
          { title: "Hosting and care if you need it", text: "Keep your domain in your business’s name. RAW can quote hosting and agreed maintenance separately from the design work.", href: "/pricing#hosting-workload-quotes", linkLabel: "See hosting pricing" },
        ],
      },
      {
        id: "accessibility",
        heading: "Accessible website design",
        intro: "I use the Web Content Accessibility Guidelines (WCAG) 2.2 Level AA as the design and testing standard for new sites and redesigns. This work supports applicable accessibility requirements under the Americans with Disabilities Act (ADA).",
        bullets: [
          "Check that customers can open menus and reach links and form fields using only a keyboard.",
          "Check that text stays readable on phones, including where it appears over a photo.",
          "Give form fields clear labels and explain how to correct an error when someone requests a quote.",
        ],
      },
      {
        "heading": "Design, hosting and ongoing care",
        "intro": "Website design and redesign are quoted as projects. Light Website Hosting covers hosting and agreed basic maintenance. Choose Website Care when you want form tests, backup history and recovery checks included.",
        "cards": [
          {
            "title": "Website Care",
            "text": "Keep a supported website hosted, maintained, protected and checked for working forms.",
            "href": "/packages/website-care",
            "linkLabel": "See Website Care pricing"
          },
          {
            "title": "Light Website Hosting",
            "text": "See other hosting options and what the scope covers.",
            "href": "/pricing#hosting-workload-quotes",
            "linkLabel": "Compare hosting options"
          }
        ]
      }
    ],
    faqs: [
      { question: "Can you redesign my existing website?", answer: "Yes. Share your current site and what you want to improve. We’ll review which pages and URLs should carry over, and plan the launch around your existing domain and business email." },
      { question: "What will the website cost?", answer: "RAW provides a written project quote after reviewing the pages, content and features you need. If you want ongoing hosting or maintenance, those costs are quoted separately." },
      { question: "Can you connect a quote form or booking link?", answer: "Yes. We can add a contact or quote form, or link to the booking tool you already use. We agree where inquiries should go and test the customer’s path before launch." },
    ],
  },
  {
    slug: "cybersecurity",
    navLabel: "Cybersecurity",
    metaTitle: "Small Business Cybersecurity & Remote Protection | RAW",
    eyebrow: "Small-business cybersecurity",
    title: "Cybersecurity for businesses that have to keep running.",
    lead: "I’ve been the sole person responsible for a water utility’s cybersecurity, IT infrastructure, and ongoing maintenance. I bring that experience to small businesses across the United States through remote account and device protection and supported firewall care. RAW schedules physical firewall installation in Western Colorado.",
    metaDescription: "Remote small-business cybersecurity across the United States. Explore Huntress endpoint and identity protection, FortiGate firewall care and Western Colorado on-site service.",
    aside: "Tell me what would bring work to a standstill. We’ll start there. Keep passwords, access keys, and sensitive system details out of the contact form.",
    sections: [
      {
        "heading": "Protection for devices, accounts and the office network",
        "intro": "Choose the scope that matches what needs protecting. Each service defines what we monitor, what we review and how we follow up.",
        "cards": [
          {
            "title": "Managed IT and recovery",
            "text": "Compare workstation protection, scheduled maintenance, backups and support hours.",
            "href": "/pricing#monthly-it-care",
            "linkLabel": "Compare IT care plans"
          },
          {
            "title": "Microsoft 365 Identity & Recovery",
            "text": "Combine identity monitoring, employee training and backup of covered Microsoft 365 data.",
            "href": "/packages/microsoft-365-identity-recovery",
            "linkLabel": "See Microsoft 365 care"
          },
          {
            "title": "Office Network Care",
            "text": "Plan firewall monitoring and maintenance for one office. Equipment, subscriptions, installation and expansion are separate.",
            "href": "/packages/office-network-care",
            "linkLabel": "See network care"
          }
        ]
      },
      {
        heading: "Detect threats on your computers. Control access to your network.",
        intro: "Huntress analysts investigate threats on enrolled endpoints around the clock. FortiGate firewall care is scoped to the office network. Chris coordinates changes and follow-up during your agreed RAW support hours.",
        cards: [
          { title: "Huntress Managed EDR", label: "Threat detection and response", text: "RAW helps confirm which computers are supported, enroll them and agree on who handles follow-up. Huntress monitors enrolled devices around the clock, investigates suspicious activity and responds within the agreed scope. If account takeover is also a concern, ask about Huntress Managed ITDR for Microsoft 365.", href: "/contact?service=cybersecurity", linkLabel: "Request endpoint security setup" },
          { title: "Fortinet FortiGate", label: "Firewall and network security", text: "A FortiGate firewall helps control what can reach your network and who can connect remotely. RAW can help select, configure, and maintain the firewall and plan changes such as separating guest Wi-Fi from your business systems.", href: "https://www.fortinet.com/products/next-generation-firewall", linkLabel: "Explore FortiGate firewalls" },
        ],
      },
      {
        heading: "Know who can get in and how you’ll recover",
        cards: [
          { title: "Accounts and sign-ins", text: "Set up multi-factor authentication, review who has administrator access, and make a plan for removing access when someone leaves." },
          { title: "Computers and networks", text: "Review software updates, device settings, and remote access. Agree on when to apply changes and how to check that everyday tools still work.", href: "/demos#fortinet", linkLabel: "Watch the office network demo" },
          { title: "Backups and recovery", text: "Check what’s backed up, what needs to come back first, and how to test a restore. Leave clear steps for the person who will handle recovery.", href: "/cloud-backups", linkLabel: "Explore backup and recovery help" },
          { title: "Ongoing maintenance", text: "Document who owns updates, access reviews, and follow-up. If you need continuing help, we can agree on the systems and responsibilities to cover.", href: "/demos#huntress", linkLabel: "Watch a security alert investigation" },
        ],
      },
      {
        heading: "Start with what would hurt most to lose",
        intro: "We’ll pick out the accounts, devices, and files your team needs to keep working. Then we’ll decide what to fix first, which tools earn their place, and how to make changes without unnecessary disruption.",
      }
    ],
    faqs: [
      {
        question: "What should a small business protect first?",
        answer: "Start with the accounts and equipment you need to take orders, schedule work and get paid. Check who can sign in, which computers have protection and whether you can restore the records you rely on. Chris can help you prioritize the gaps."
      },
      {
        question: "Does a firewall protect our Microsoft 365 accounts?",
        answer: "A firewall controls network traffic. Staff may sign in from home or a phone outside that network. Account protection covers those sign-ins, while a backup helps recover lost files or mail. We can review the coverage you already have before you add a service."
      },
      { question: "Can we start with one concern?", answer: "Yes. We can start with business email, remote access, or whether your backups can be restored. We’ll agree on the scope before work begins." },
      { question: "Can you work with my current IT provider?", answer: "Yes. We can agree on who is responsible for each system, share findings with your permission, and coordinate any changes your provider needs to make." },
      { question: "What should I bring to the first conversation?", answer: "A general description of the tools your team depends on and what you’re concerned about is enough to start. Keep credentials and sensitive configuration details out of the contact form." },
    ],
  },
  {
    "slug": "pricing",
    "navLabel": "Pricing",
    "metaTitle": "Small Business IT Plans and Pricing | RAW",
    "eyebrow": "Transparent pricing · USD",
    "title": "IT care plans, service rates and project pricing.",
    "lead": "Compare monthly IT plans, specialized care, hourly rates and common one-time jobs.",
    "metaDescription": "Compare small-business IT plans, hosting and specialized services. Remote support nationwide and on-site service in Western Colorado.",
    "aside": "Prices are in US dollars. We agree on onboarding, coverage and any additional costs before service begins.",
    "sections": [
      {
        "heading": "Hosting and workload-specific quotes",
        "id": "hosting-workload-quotes",
        "intro": "Light website hosting, Linux infrastructure and server protection have their own scopes. Website design and builds are separate projects. We quote hosting capacity, workloads and coverage before onboarding.",
        "cards": [
          {
            "title": "Website Care",
            "text": "Keep a supported website hosted, maintained, protected and checked for working forms.",
            "href": "/packages/website-care",
            "linkLabel": "See Website Care pricing"
          },
          {
            "title": "Business App Care",
            "text": "Combine application hosting, daily exports, maintenance and a tested recovery procedure for one supported application.",
            "href": "/packages/business-app-care",
            "linkLabel": "See Business App Care pricing"
          },
          {
            "title": "Workspace or standalone image backup",
            "text": "Ask about Google Workspace, a Microsoft 365 backup-only scope, server or NAS protection, or full-machine recovery outside a core plan.",
            "href": "/contact?service=cloud&engagement=ongoing&custom=yes",
            "linkLabel": "Request a workload quote"
          }
        ]
      },
      {
        "heading": "Hourly rates",
        "intro": "Choose practical help without a monthly commitment.",
        "priceRows": [
          {
            "name": "Remote IT support",
            "price": "$95 / hour",
            "description": "Everyday computer, printer, account and software troubleshooting."
          },
          {
            "name": "On-site IT support",
            "price": "$115 / hour",
            "description": "Scheduled help at your business in Western Colorado, with travel costs agreed before booking."
          },
          {
            "name": "AI consulting & training",
            "price": "$125 / hour",
            "description": "AI tool selection, setup and practical training."
          },
          {
            "name": "Advanced technical services",
            "price": "$150 / hour",
            "description": "Servers, advanced networking, software development, GIS and systems integration."
          }
        ]
      },
      {
        "heading": "Common IT jobs",
        "intro": "Starting prices for straightforward jobs with a defined scope. Complex work is quoted before you authorize it.",
        "priceRows": [
          {
            "name": "30-minute remote support appointment",
            "price": "$49",
            "description": "A separately booked short support appointment, not an additional hourly charge."
          },
          {
            "name": "Computer maintenance",
            "price": "From $89",
            "description": "Device health and routine software maintenance."
          },
          {
            "name": "New business computer setup",
            "price": "From $149",
            "description": "Configure a workstation and agreed applications."
          },
          {
            "name": "Employee computer & account setup",
            "price": "From $149",
            "description": "Prepare a device and agreed staff accounts."
          },
          {
            "name": "Computer migration",
            "price": "From $199",
            "description": "Move approved files and settings."
          },
          {
            "name": "Network diagnostic",
            "price": "From $129",
            "description": "Investigate connection or Wi-Fi problems."
          },
          {
            "name": "Printer or Wi-Fi setup",
            "price": "From $125",
            "description": "Connect and configure agreed equipment."
          },
          {
            "name": "Email account setup",
            "price": "From $79",
            "description": "Configure a mailbox; migrations quoted separately."
          },
          {
            "name": "Cloud file syncing setup",
            "price": "From $99",
            "description": "Configure approved cloud folders and synchronization."
          },
          {
            "name": "Network drive setup",
            "price": "From $79",
            "description": "Connect an existing shared drive."
          },
          {
            "name": "File sharing setup",
            "price": "From $119",
            "description": "Configure an agreed shared folder and permissions."
          },
          {
            "name": "SSD upgrade with data cloning",
            "price": "From $99 + parts",
            "description": "Confirm compatibility and backup needs before changing the drive."
          },
          {
            "name": "OS reinstall & data transfer",
            "price": "From $159",
            "description": "Reinstall a supported OS and restore agreed files when feasible."
          },
          {
            "name": "Small-business IT assessment",
            "price": "From $249",
            "description": "Review your setup and identify practical priorities."
          }
        ]
      },
      {
        "heading": "AI setup, training & projects",
        "priceRows": [
          {
            "name": "30-minute introductory consultation",
            "price": "Free",
            "description": "Discuss goals and scope; not a troubleshooting appointment."
          },
          {
            "name": "Small-business AI assessment",
            "price": "From $249",
            "description": "Identify useful tasks, tools, information boundaries and costs."
          },
          {
            "name": "AI fundamentals workshop",
            "price": "From $349",
            "description": "Two hours for up to five people."
          },
          {
            "name": "Half-day team training",
            "price": "From $599",
            "description": "Agree on topics, examples and participants."
          },
          {
            "name": "AI implementation, custom software & GIS",
            "price": "$150 / hour",
            "description": "Defined technical work; larger projects can be quoted separately."
          }
        ]
      },
      {
        "heading": "Larger projects & additional costs",
        "intro": "Network installation, email migration, custom AI assistants, software integrations, GIS, equipment and larger cloud migrations are quoted against an agreed result.",
        "bullets": [
          "Hardware, subscriptions, usage, applicable taxes, travel and additional labor are identified before work starts.",
          "Equipment purchases and provider commitments may require an agreed deposit before ordering or provisioning.",
          "Confirm availability, billing intervals and response expectations in writing. No subscription starts from visiting this page."
        ],
        "cards": [
          {
            "title": "One-time help",
            "text": "Describe your immediate technology problem.",
            "href": "/contact?service=it",
            "linkLabel": "Request IT help"
          },
          {
            "title": "AI project",
            "text": "Tell us what your team wants AI to do.",
            "href": "/contact?service=ai",
            "linkLabel": "Discuss AI services"
          },
          {
            "title": "Cloud or backups",
            "text": "Tell us which systems or files you need hosted or protected.",
            "href": "/contact?service=cloud",
            "linkLabel": "Request a cloud or backup quote"
          },
          {
            "title": "Business software",
            "text": "Tell us what you want to build, connect or improve.",
            "href": "/contact?service=software",
            "linkLabel": "Discuss software services"
          }
        ]
      }
    ],
    "faqs": [
      {
        "question": "How much does RAW charge for IT support?",
        "answer": "Remote support is $95 per hour and scheduled on-site support is $115 per hour. A separately booked 30-minute remote appointment is $49. Advanced technical work is $150 per hour. Confirm scope, travel and availability before booking."
      },
      {
        "question": "Can I get a price before you start?",
        "answer": "Yes. The introductory 30-minute consultation is free. RAW confirms the scope, pricing basis, expected costs and timing before work begins. Hardware, licenses, provider usage, taxes and travel are identified where applicable."
      },
      ...launchOfferFaqs,
      ...careFaqs
    ]
  },
  {
    "slug": "services",
    "navLabel": "Services",
    "metaTitle": "IT, AI & Cybersecurity Services for Small Businesses | RAW",
    "eyebrow": "AI & IT Services for Small Businesses",
    "title": "Technology help for the work in front of you.",
    "lead": "Practical technology support for small-business owners and small teams. Work directly with Chris Randall for one-time IT help, ongoing care, cybersecurity and AI that fits the way your business works.",
    "metaDescription": "IT, AI, cybersecurity, cloud backups, websites and business software for small businesses. Nationwide remote support and Western Colorado on-site service.",
    "aside": coverageStatement,
    "sections": [
      {
        "heading": "Three ways to work with RAW",
        "intro": "Choose the kind of help you need now. We confirm the scope, timing and costs together.",
        "cards": [
          {
            "title": "One-time help",
            "text": "Get a computer, network or account working again. Start with one support appointment.",
            "href": "/contact?service=it&engagement=one-time",
            "linkLabel": "Request one-time help"
          },
          {
            "title": "Ongoing care",
            "text": "Choose regular care for workstations, accounts, backups, a website or a business system.",
            "href": "/pricing#monthly-it-care",
            "linkLabel": "Compare ongoing care"
          },
          {
            "title": "Defined project",
            "text": "Agree on the scope and result for a move, new website, integration, AI setup or GIS project.",
            "href": "/contact?engagement=project",
            "linkLabel": "Discuss a project"
          }
        ]
      },
      {
        "heading": "How RAW can help",
        "cards": [
          {
            "title": "IT Setup & Support",
            "text": "Computers, printers, Wi-Fi, networks and business email. Get help with Microsoft 365, Google Workspace and the tools your team uses every day.",
            "label": "Everyday technology",
            "href": "/it-services",
            "linkLabel": "Explore IT help"
          },
          {
            "title": "AI Setup & Training",
            "text": "Choose useful AI tools, set up business accounts and teach your team how to use them. Build assistants and document tools around approved business information.",
            "label": "Useful AI",
            "href": "/ai-services",
            "linkLabel": "Explore AI help"
          },
          {
            "title": "Cloud & Backups",
            "text": "Move files and applications, organize access and set up backups with recovery checks. Discuss hosting and care for the applications RAW agrees to manage.",
            "label": "Files and systems",
            "href": "/cloud-backups",
            "linkLabel": "Explore cloud and backup help"
          },
          {
            "title": "Business Software",
            "text": "Set up applications, connect existing tools, improve reports or build a custom tool. Bring office and field information together with practical GIS support.",
            "label": "Work that runs better",
            "href": "/business-software",
            "linkLabel": "Explore software help"
          },
          {
            "title": "Website Design",
            "text": "Build or refresh a small-business website so customers can see your work and reach you.",
            "href": "/website-design",
            "linkLabel": "See website design examples"
          },
          {
            "title": "Cybersecurity",
            "text": "Review accounts, computers, remote access and backups with a plan to keep the systems your team uses working.",
            "href": "/cybersecurity",
            "linkLabel": "Explore cybersecurity services"
          }
        ]
      },
      {
        "heading": "Help that fits your organization",
        "cards": [
          {
            "title": "Small businesses",
            "text": "Practical help for an office, a service business or a team working between jobsites and the desk.",
            "href": "/small-businesses",
            "linkLabel": "See small-business examples"
          },
          {
            "title": "GIS and field teams",
            "text": "Maps, GPS collection, inspections and asset records connected to useful office information.",
            "href": "/gis-and-field-operations",
            "linkLabel": "Explore GIS and field work"
          },
          {
            "title": "Utilities and special districts",
            "text": "Reporting, administration and GIS support with qualified people retaining operational authority.",
            "href": "/utilities-and-special-districts",
            "linkLabel": "Explore utility services"
          }
        ]
      }
    ]
  },
  {
    "slug": "it-services",
    "navLabel": "IT Setup & Support",
    "metaTitle": "Small Business IT Support in Montrose, CO | RAW",
    "eyebrow": "IT Setup & Support",
    "title": "IT support that keeps your team working.",
    "lead": "Get help with a slow computer, unreliable Wi-Fi or a stalled mailbox. Chris works directly with small-business owners and teams on remote fixes, setup and supported IT care across the United States, with on-site appointments in Western Colorado.",
    "metaDescription": "Small-business IT support in Montrose and Western Colorado. Get help with computers, Wi-Fi, Microsoft 365 and Google Workspace. Remote appointments nationwide.",
    "aside": "Tell us what is not working, which devices or applications are involved and when you need help. Appointment timing is confirmed before work begins.",
    "faqs": [
      {
        "question": "Can you help with Microsoft 365 or Google Workspace?",
        "answer": "Yes. RAW can configure business email, calendars, shared files and staff accounts in Microsoft 365 or Google Workspace. We review account ownership, permissions, subscription costs and any migration work before making changes."
      },
      {
        "question": "Can we get remote help or request a visit?",
        "answer": "Yes. RAW offers remote support across the United States, including Western Colorado. Chris schedules on-site work around Montrose, Grand Junction and other Western Colorado communities and agrees on the route, appointment and travel costs with you."
      },
      {
        "question": "Can I book a single IT appointment?",
        "answer": "Yes. You can arrange one-time help for a defined setup or troubleshooting task. Describe the equipment and problem so Chris can agree on the work, timing and price with you. A larger repair, replacement or project is discussed separately."
      },
      ...careFaqs
    ],
    "sections": [
      {
        "heading": "Small-business IT support in Montrose and Western Colorado",
        "intro": "Ask for an on-site visit when an office problem needs hands-on help. For work that can be handled remotely, RAW schedules remote appointments nationwide.",
        "cards": [
          {
            "title": "Computers and printers",
            "text": "Set up a new workstation, move approved files and settings, connect a printer or investigate a computer that is slowing work down. Review replacement or repair options when needed."
          },
          {
            "title": "Networks and Wi-Fi",
            "text": "Troubleshoot connection problems, review coverage and configure network equipment around your office and devices. Discuss equipment and installation needs before making changes.",
            "href": "/packages/office-network-care",
            "linkLabel": "See ongoing firewall management"
          },
          {
            "title": "Business email and shared files",
            "text": "Configure Microsoft 365 or Google Workspace, business mailboxes, calendars and shared files. Set up staff access and help people use the tools consistently.",
            "href": "/insights/business-email-domain-handoff-checklist",
            "linkLabel": "Check who controls your email and domain"
          },
          {
            "title": "New staff and changing access",
            "text": "Prepare accounts and devices for a new employee, adjust permissions when roles change and document account ownership and recovery contacts.",
            "href": "/cybersecurity",
            "linkLabel": "Review account and device security"
          },
          {
            "title": "Recover a file or check your backups",
            "text": "Review the backups you have, check whether the files you need can be recovered and agree on the next step before changing your setup."
          },
          {
            "title": "Request local IT help",
            "text": "Tell Chris what needs attention and where your office is. He'll confirm the scope, timing and any travel costs before scheduling.",
            "href": "/contact?service=it&delivery=on-site",
            "linkLabel": "Request local IT help"
          }
        ]
      },
      {
        "heading": "A clear plan for the appointment",
        "bullets": [
          "Describe the problem and the equipment or accounts involved",
          "Agree on a remote or on-site appointment, timing and the work to cover",
          "Review access and backup needs before changes to files or settings",
          "Test the result with you and explain any remaining work or replacement options"
        ],
        "callout": {
          "title": "Know what happens next",
          "text": "You receive a plain-language explanation of what changed, how to use it and any follow-up that needs a separate decision."
        }
      },
      {
        "heading": "Catch issues before they interrupt work",
        "intro": "With ongoing IT care, we schedule routine maintenance and agree on who follows up when an alert comes in. We’ll agree on what’s covered, support hours, response expectations, and any hardware, licensing or provider costs.",
        "callout": {
          "title": "Level remote monitoring and management",
          "text": "RAW can use Level to monitor the health of covered computers, schedule approved updates, and troubleshoot remotely. We agree which devices can be accessed, when remote access can be used, and who handles alerts."
        },
        "cards": [
          {
            "title": "Tell Chris what you need help with",
            "text": "Start with the computer, printer, connection or email problem in front of you.",
            "href": "/contact?service=it",
            "linkLabel": "Ask about IT help"
          },
          {
            "title": "Check your files and backups",
            "text": "Review where business files live, who can access them and how recovery will be checked.",
            "href": "/cloud-backups",
            "linkLabel": "Explore Cloud & Backups"
          }
        ]
      }
    ]
  },
  {
    "slug": "ai-services",
    "navLabel": "AI Setup & Training",
    "metaTitle": "AI Setup & Online Training for Small Businesses | RAW",
    "eyebrow": "AI Setup & Training",
    "title": "Put AI to work on something useful.",
    "lead": "Choose AI tools for the work your small team repeats, such as drafting or finding information. Chris helps you set up tools and train your team online across the United States. In-person training is available by appointment in Western Colorado.",
    "metaDescription": "Practical AI setup and online training for small businesses across the United States. Get help with documents, assistants and workflows using approved information.",
    "aside": "Bring a task you would like help with: a draft, a document, a recurring report or questions your team answers repeatedly.",
    "faqs": [
      {
        "question": "Can you train employees who are new to AI?",
        "answer": "Yes. Training can start with choosing a useful task, asking clear questions and checking the result against source information. We use approved examples from your team's work and agree on which tools and information employees may use."
      },
      {
        "question": "Do I need new computers or a custom AI assistant?",
        "answer": "We start by reviewing your existing tools and equipment. The recommendation depends on your task, information and budget. A custom assistant or local AI setup is considered when it serves a defined need, with hardware, subscriptions and maintenance reviewed before you commit."
      },
      {
        "question": "What should I bring to an AI consultation?",
        "answer": "Bring a description of one task, the tools you use and what a useful result would look like. Start with a general description through the contact form. Chris will agree with you on how to review any business documents or account access needed for the work."
      }
    ],
    "sections": [
      {
        "heading": "Practical help at your starting point",
        "cards": [
          {
            "title": "Choose and set up AI tools",
            "text": "Compare options against the work, budget and information involved. Configure business accounts, user access and useful starting instructions."
          },
          {
            "title": "Teach your team",
            "text": "Practice with the tasks employees actually do. Learn how to ask useful questions, check answers and recognize when more information or human judgment is needed."
          },
          {
            "title": "Work with documents and reports",
            "text": "Prepare drafts, summarize approved documents and help staff find information. Keep source material available so the person using the result can check it."
          },
          {
            "title": "Build an assistant for your business",
            "text": "Explore an assistant for approved policies, procedures or other business information. Agree on who can access each source and how answers and suggested actions will be reviewed."
          }
        ]
      },
      {
        "heading": "Start with one task your team can check",
        "intro": "Choose a useful example, try it with representative information and compare the result with the way you work today. Review subscription and usage costs before deciding how widely to use it.",
        "bullets": [
          "Choose the task and what a good result looks like",
          "Agree on the information and provider accounts that may be used",
          "Test everyday examples and cases where the answer is uncertain",
          "Give staff practical instructions and an agreed route for help"
        ],
        "callout": {
          "title": "Your team stays responsible for decisions",
          "text": "AI can produce incomplete or incorrect answers. The setup includes review steps suited to the work, especially before sending information or changing records."
        }
      },
      {
        "heading": "Go further when the work calls for it",
        "cards": [
          {
            "title": "Custom AI assistants",
            "text": "Review approved sources, permissions and how a business assistant can connect to your existing tools.",
            "href": "/responsible-ai-and-security",
            "linkLabel": "Explore assistant setup"
          },
          {
            "title": "Local AI",
            "text": "Discuss running an appropriate model on your equipment, including hardware, maintenance and access needs.",
            "href": "/local-ai-deployments",
            "linkLabel": "Explore local AI"
          },
          {
            "title": "Hosted AI",
            "text": "Review hosted access, provider accounts, usage costs and support for an agreed application.",
            "href": "/hosted-ai-deployments",
            "linkLabel": "Explore hosted AI"
          },
          {
            "title": "Choose your first project",
            "text": "Use the guide to turn an idea into a task with a useful, checkable result.",
            "href": "/insights/first-ai-automation-project",
            "linkLabel": "Read the first-project guide"
          }
        ]
      },
      {
        "heading": "Start with setup, training or a defined assistant project",
        "intro": "We agree on the work, price and timing before starting. Ongoing support can cover the tools and responsibilities identified in your plan.",
        "cards": [
          {
            "title": "Tell us what you want AI to help with",
            "text": "You do not need to choose a model or write a technical brief before talking.",
            "href": "/contact?service=ai",
            "linkLabel": "Ask about AI help"
          }
        ]
      },
      {
        "heading": "Useful guides before a larger AI project",
        "intro": "For work that involves business information or connected systems, these guides explain the choices and checks in more detail.",
        "cards": [
          {
            "title": "Choose a useful first project",
            "text": "Start with a task your team can describe and a result they can check.",
            "href": "/insights/first-ai-automation-project",
            "linkLabel": "Read the first-project guide"
          },
          {
            "title": "Try an assistant with real examples",
            "text": "Check answers, difficult questions and the work left for your team before expanding a pilot.",
            "href": "/insights/ai-assistant-pilot-acceptance-tests",
            "linkLabel": "Read the pilot testing guide"
          },
          {
            "title": "Decide what needs approval",
            "text": "Set clear review steps before an assistant sends messages or changes business records.",
            "href": "/insights/ai-assistant-action-approval",
            "linkLabel": "Read about action approvals"
          },
          {
            "title": "Prepare your software connections",
            "text": "Review access, information ownership and what should happen when a connection fails.",
            "href": "/insights/ai-integration-readiness-checklist",
            "linkLabel": "Read the connection checklist"
          }
        ]
      }
    ]
  },
  {
    "slug": "cloud-backups",
    "navLabel": "Cloud & Backups",
    "metaTitle": "Cloud Migration & Small Business Backup Services | RAW",
    "eyebrow": "Cloud & Backups",
    "title": "Be ready to get your data back.",
    "lead": "Move files and applications, set up backups and test what you can recover. RAW helps small businesses remotely across the United States. Any work that requires physical access to equipment is scoped separately, with visits available in Western Colorado.",
    "metaDescription": "Remote cloud migrations, small-business backups and restore testing across the United States. Plan off-site backups with Veeam Data Cloud Vault and RAW.",
    "aside": "Start with where your files and applications live today, who needs access and which information would be hardest to replace.",
    "faqs": [
      {
        "question": "How do you check whether a backup can be restored?",
        "answer": "We agree on a recovery check, such as restoring sample files or testing an application recovery process. The result records what was restored, what was not covered and the steps needed to repeat it. Backup frequency, retention and responsibility for failed backups are part of the plan."
      },
      {
        "question": "How is a cloud migration planned around business hours?",
        "answer": "We review which files, applications and people are affected, then agree on timing, access and checks after the move. The plan identifies any expected interruption and how to return to the previous setup if needed. Staff confirm that the agreed work can be completed in the new system."
      },
      {
        "question": "Can RAW host and maintain a business application?",
        "answer": "For an application RAW installs or agrees to manage, support can include hosting configuration, updates, backup checks and troubleshooting. The agreement identifies the provider charges, routine work, support hours and response expectations before service begins."
      }
    ],
    "sections": [
      {
        "heading": "Choose how much protection you need",
        "intro": "Live file sharing, backup and application maintenance are separate jobs. Pick coverage for your devices and data before adding another service.",
        "cards": [
          {
            "title": "Managed IT and recovery",
            "text": "Compare workstation protection, scheduled maintenance, backups and support hours.",
            "href": "/pricing#monthly-it-care",
            "linkLabel": "Compare IT care plans"
          },
          {
            "title": "Critical Workstation Recovery",
            "text": "Add more frequent backup and a measured recovery exercise for a selected PC on a core plan.",
            "href": "/packages/critical-workstation-recovery",
            "linkLabel": "See the recovery add-on"
          },
          {
            "title": "Standalone Managed File Backup",
            "text": "Choose managed file protection for eligible computers that do not already have overlapping backup coverage.",
            "href": "/packages/standalone-managed-file-backup",
            "linkLabel": "See standalone file backup"
          },
          {
            "title": "Microsoft 365 Identity & Recovery",
            "text": "Combine identity monitoring, employee training and backup of covered Microsoft 365 data.",
            "href": "/packages/microsoft-365-identity-recovery",
            "linkLabel": "See Microsoft 365 care"
          },
          {
            "title": "Website Care",
            "text": "Keep a supported website hosted, maintained, protected and checked for working forms.",
            "href": "/packages/website-care",
            "linkLabel": "See Website Care pricing"
          },
          {
            "title": "Business App Care",
            "text": "Combine application hosting, daily exports, maintenance and a tested recovery procedure for one supported application.",
            "href": "/packages/business-app-care",
            "linkLabel": "See Business App Care pricing"
          }
        ]
      },
      {
        "heading": "Organize the systems behind your work",
        "cards": [
          {
            "title": "Move files and applications",
            "text": "Plan a move to an appropriate cloud service or a new system. Review accounts, file ownership, compatibility and the order of the move, then check the result with staff."
          },
          {
            "title": "Set up useful backups",
            "text": "Identify the files and systems to cover, choose a backup schedule and retention period, and document where the copies are stored. Review provider costs and responsibility for failed backups."
          },
          {
            "title": "Check recovery",
            "text": "Restore agreed sample files or test an application recovery process. Record the result, missing coverage and the steps someone will need when recovery matters."
          },
          {
            "title": "Manage account access",
            "text": "Configure individual access, multifactor authentication and recovery contacts where supported. Review permissions when staff join, change roles or leave."
          }
        ]
      },
      {
        "heading": "Backups you can put to the test",
        "intro": "RAW uses Veeam Data Cloud Vault for off-site computer backups on core plans. We confirm the folders, storage and recovery checks for each workload.",
        "cards": [
          {
            "title": "Veeam Backup & Replication",
            "label": "Backup and recovery",
            "text": "Set up backups for supported systems, such as servers and virtual machines. Decide what to protect, how far back you need to go, and which files or systems to test restoring.",
            "href": "https://www.veeam.com/products/veeam-data-platform/backup-recovery.html",
            "linkLabel": "Explore Veeam Backup & Replication"
          },
          {
            "title": "Veeam Data Cloud Vault",
            "label": "Core plan storage",
            "text": "Keep protected files and retained versions off-site. Choose extra storage for your computers when building your plan.",
            "href": "/build-your-plan",
            "linkLabel": "Build your own package"
          },
          {
            "title": "Backblaze B2 Cloud Storage",
            "label": "Alternative off-site backup storage",
            "text": "Keep a backup copy away from the equipment it protects. Where the setup supports it, Object Lock can protect selected copies from changes or deletion for an agreed retention period.",
            "href": "https://www.backblaze.com/cloud-storage/integrations/veeam",
            "linkLabel": "See how Backblaze B2 works with Veeam"
          }
        ]
      },
      {
        "heading": "Plan the move and the way back",
        "bullets": [
          "List the files, applications and accounts included",
          "Confirm owners, staff access and provider billing",
          "Agree on the backup schedule, retention and recovery checks",
          "Plan migration timing and how to return to the previous setup if needed",
          "Document routine checks and what the support agreement covers"
        ],
        "callout": {
          "title": "Make recovery part of the setup",
          "text": "File syncing and backups serve different purposes. We review what can be recovered, from which point in time, and how an agreed recovery check will be carried out."
        }
      },
      {
        "heading": "Hosting and ongoing care",
        "intro": "RAW can set up DigitalOcean hosting for web apps and other business services. For applications RAW agrees to manage, ongoing care can include updates, backup checks and troubleshooting. We agree on provider charges, routine work, support hours and response expectations before service begins.",
        "cards": [
          {
            "title": "Discuss your files, backups or cloud move",
            "text": "Bring a description of the current setup and the work you need it to support.",
            "href": "/contact?service=cloud",
            "linkLabel": "Ask about cloud and backup help"
          },
          {
            "title": "Connect the applications you use",
            "text": "Review software setup, reporting and integrations alongside the hosting and support they require.",
            "href": "/business-software",
            "linkLabel": "Explore Business Software"
          }
        ]
      }
    ]
  },
  {
    "slug": "business-software",
    "navLabel": "Business Software",
    "metaTitle": "Small Business Software Setup & Integration | RAW",
    "eyebrow": "Business Software",
    "title": "Make your software fit the way your business works.",
    "lead": "Set up an application, improve a report, connect existing tools or build something for a particular job. RAW delivers software setup, integrations, reporting and custom development remotely for small businesses across the United States.",
    "metaDescription": "Remote business software setup, integrations, reporting, custom tools and GIS support for small businesses across the United States.",
    "aside": "Bring the application or spreadsheet you use today and an example of what you need it to do. We will review the options and costs with you.",
    "faqs": [
      {
        "question": "Can you connect the software we already use?",
        "answer": "RAW starts with your existing applications, spreadsheets and records. We check the available connections, exports, permissions and provider costs before recommending an integration. The proposed work identifies the information to transfer and how missing records, duplicates or failures will be handled."
      },
      {
        "question": "When does a custom business tool make sense?",
        "answer": "A custom tool is worth considering when a specific need remains after reviewing the features and configuration of your current software. We define the result, compare the setup and ongoing costs, and agree on ownership, hosting and maintenance before building."
      },
      {
        "question": "What happens when a software project is handed over?",
        "answer": "We test the agreed workflow with representative examples and the people who will use it. The handoff includes useful instructions and the ownership, account access, licenses and ongoing responsibilities specified in the project agreement. Any follow-up work is identified with you."
      }
    ],
    "sections": [
      {
        "heading": "Useful improvements to everyday work",
        "cards": [
          {
            "title": "Choose and set up software",
            "text": "Review business needs, available features, subscriptions and setup work. Configure fields, permissions and everyday processes, then help staff get started."
          },
          {
            "title": "Connect existing tools",
            "text": "Reduce repeated entry between forms, inboxes, spreadsheets and business applications. Check required information and keep duplicates or failed transfers visible for review."
          },
          {
            "title": "Improve reports and spreadsheets",
            "text": "Turn approved exports or database records into useful reports. Check totals and missing information against the source, then make the recurring work easier to repeat."
          },
          {
            "title": "Build a custom tool",
            "text": "Create a focused application, form or script when the available software leaves a specific gap. Agree on ownership, hosting, maintenance and the result to deliver before building."
          }
        ]
      },
      {
        "heading": "Connect the office and the field",
        "intro": "Bring job information, inspections, photos, maps and asset records into a process your team can follow. GIS and field applications can be scoped around existing equipment, software and data.",
        "cards": [
          {
            "title": "GIS and field operations",
            "text": "Explore ArcGIS, QGIS, GPS collection, inspections and reporting for teams working with locations and assets.",
            "href": "/gis-and-field-operations",
            "linkLabel": "Explore GIS services"
          },
          {
            "title": "From an approved quote to the job",
            "text": "Check that the accepted scope, location and next responsible person reach the team doing the work.",
            "href": "/insights/quote-to-job-handoff-checklist",
            "linkLabel": "Read the quote-to-job guide"
          }
        ]
      },
      {
        "heading": "Connected Frontiers is one option",
        "intro": "Connected Frontiers is a business workspace developed by RAW. Explore it when shared tasks, documents and reporting would help. Software selection starts with your requirements and can include improving the tools you already use.",
        "cards": [
          {
            "title": "Explore Connected Frontiers",
            "text": "Review the platform and discuss the available setup and connections for your business.",
            "href": "https://connectedfrontiers.com/platform/",
            "linkLabel": "Explore the platform"
          }
        ]
      },
      {
        "heading": "Agree on a result, then test it with your team",
        "intro": "Projects include a defined scope, costs, representative examples, instructions and a handoff. Ongoing care can cover the software and connections named in your support agreement.",
        "cards": [
          {
            "title": "Tell Chris what your software needs to do",
            "text": "Start with one report, connection, application or recurring task.",
            "href": "/contact?service=software",
            "linkLabel": "Ask about software help"
          },
          {
            "title": "See practical examples",
            "text": "Explore reporting, customer follow-up and GIS patterns that can be adapted to an agreed project.",
            "href": "/workflow-automation-examples",
            "linkLabel": "See examples"
          }
        ]
      },
      {
        "heading": "Keep the application working after handoff",
        "intro": "Use your existing tools where they fit. If an app needs ongoing hosting or maintenance, agree on capacity, exports and recovery checks. RAW’s own products are optional.",
        "cards": [
          {
            "title": "Business App Care",
            "text": "Combine application hosting, daily exports, maintenance and a tested recovery procedure for one supported application.",
            "href": "/packages/business-app-care",
            "linkLabel": "See Business App Care pricing"
          },
          {
            "title": "Get help with the existing setup",
            "text": "Start with a scoped fix or project when you have a specific problem.",
            "href": "/contact?service=software&engagement=project",
            "linkLabel": "Discuss a software project"
          },
          {
            "title": "True to Plan",
            "text": "Explore RAW’s construction-estimating product if it fits your workflow.",
            "href": "https://truetoplan.com/",
            "linkLabel": "Explore True to Plan"
          }
        ]
      }
    ]
  },
  {
    slug: "utilities-and-special-districts", navLabel: "Utilities", metaTitle: "Utility & Special District Automation | Randall Automation Works", eyebrow: "Utilities & special districts",
    title: "Operationally grounded automation for organizations that cannot afford careless technology.",
    lead: "Support reporting, administration, GIS, maintenance information and institutional knowledge while qualified people retain operational authority. RAW can work remotely across the United States with approved records and systems. Scheduled field work is available in Western Colorado.",
    metaDescription: "Remote consulting for utilities, special districts and municipal departments. Plan responsible AI, reporting and GIS workflows, with field work in Western Colorado.",
    aside: "Utility work begins with clear system boundaries, approved information sources and defined human responsibility.",
    sections: [
      { heading: "Built for the realities of a small utility", intro: "Small districts often balance aging systems, limited internal IT capacity, regulatory workload and significant knowledge carried by a few experienced employees.", bullets: ["Recurring management and board reporting", "Customer-service and billing workflows", "SOP and institutional-knowledge organization", "Maintenance and work-order information", "GIS and asset reporting", "Employee onboarding and documentation", "Approved operational-log summaries", "Security and access practices"] },
      { heading: "Read-only operational intelligence", intro: "Approved exports can support useful analysis without giving AI authority over utility operations.", cards: [{ title: "Alarm and communication trends", text: "Summarize recurring alarms, communication failures and historical patterns from approved records." }, { title: "Runtime and cycling review", text: "Prepare pump-runtime or cycling summaries for operator and maintenance review." }, { title: "Operator summaries", text: "Draft daily or weekly operational narratives with links back to source information." }, { title: "Maintenance context", text: "Connect approved logs with GIS, work-order or maintenance information in a separate reporting environment." }], callout: { title: "Your operators stay in charge", text: "AI interpretations remain advisory drafts. Qualified operators and licensed professionals retain review, judgment and decision authority." } },
      { heading: "A firm initial boundary around OT", intro: "The consultancy does not initially perform or enable autonomous infrastructure control.", bullets: ["No direct pump or valve commands", "No chemical-feed, pressure or treatment-process control", "No PLC programming or operational configuration changes", "No write-enabled AI access to OT systems", "No public AI services installed directly in a control environment", "No replacement of licensed engineering or qualified operator judgment"] },
      { heading: "A controlled information pathway", intro: "When operational information is in scope, approved data should move through an intentional and documented path.", bullets: ["Identify the approved source and responsible owner", "Export only the necessary information", "Move information into a separate reporting environment", "Apply least-privilege and read-only access", "Flag AI-generated content as a draft", "Require qualified human review before use"] },
      { heading: "Administrative and organizational resilience", intro: "Administrative workflows often provide the safest, fastest place to begin.", bullets: ["Recurring report preparation", "Meeting notes and action tracking", "Form and document intake", "Customer communication drafts", "Policy and SOP search", "Training and employee knowledge support"] },
      {
        "heading": "Keep the supporting office systems covered",
        "intro": "Ask about access for office and field users and recovery of approved files or applications. Operational control, engineering and surveying remain separate responsibilities.",
        "cards": [
          {
            "title": "Office Network Care",
            "text": "Plan firewall monitoring and maintenance for one office. Equipment, subscriptions, installation and expansion are separate.",
            "href": "/packages/office-network-care",
            "linkLabel": "See network care"
          },
          {
            "title": "Managed IT and recovery",
            "text": "Compare workstation protection, scheduled maintenance, backups and support hours.",
            "href": "/pricing#monthly-it-care",
            "linkLabel": "Compare IT care plans"
          },
          {
            "title": "GIS modernization",
            "text": "Clean up foundational maps, records and identifiers before expanding field data collection.",
            "href": "/gis-modernization",
            "linkLabel": "Explore GIS modernization"
          }
        ]
      }
    ],
  },
  {
    "slug": "small-businesses",
    "navLabel": "Small Businesses",
    "metaTitle": "Small Business IT Support & Workflow Automation | RAW",
    "eyebrow": "Owner-operated businesses and small teams",
    "title": "Practical technology help for your small business.",
    "lead": "When you’re running a small business without a dedicated IT person, work directly with Chris on the computer, email account, security concern or recurring task holding up your day. Remote appointments are available across the United States, with on-site visits in Western Colorado.",
    "metaDescription": "Get help with office IT, cybersecurity and business automation. Connect quotes, scheduling and reports with the software you use. Remote or in Western Colorado.",
    "aside": "Tell Chris what is happening and what you need to get done. You’ll agree on the right service, timing and price together.",
    "sections": [
      {
        "heading": "Three ways to work with RAW",
        "intro": "Choose the kind of help you need now. We confirm the scope, timing and costs together.",
        "cards": [
          {
            "title": "One-time help",
            "text": "Get a computer, network or account working again. Start with one support appointment.",
            "href": "/contact?service=it&engagement=one-time",
            "linkLabel": "Request one-time help"
          },
          {
            "title": "Ongoing care",
            "text": "Choose regular care for workstations, accounts, backups, a website or a business system.",
            "href": "/pricing#monthly-it-care",
            "linkLabel": "Compare ongoing care"
          },
          {
            "title": "Defined project",
            "text": "Agree on the scope and result for a move, new website, integration, AI setup or GIS project.",
            "href": "/contact?engagement=project",
            "linkLabel": "Discuss a project"
          }
        ]
      },
      {
        "heading": "Start with the problem in front of you",
        "cards": [
          {
            "title": "Get the office working",
            "text": "Set up a computer, connect a printer, troubleshoot Wi-Fi or organize business email and shared files.",
            "href": "/it-services",
            "linkLabel": "Explore IT Setup & Support"
          },
          {
            "title": "Find a useful place for AI",
            "text": "Choose tools, set up business accounts and train staff using examples from their daily work.",
            "href": "/ai-services",
            "linkLabel": "Explore AI Setup & Training"
          },
          {
            "title": "Know how your files are protected",
            "text": "Review staff access, backups and an agreed recovery check before the information is needed in a hurry.",
            "href": "/cloud-backups",
            "linkLabel": "Explore Cloud & Backups"
          },
          {
            "title": "Protect your accounts and devices",
            "text": "Review sign-ins, security updates and device protection. Agree on the changes and who will follow up.",
            "href": "/cybersecurity",
            "linkLabel": "Explore Cybersecurity"
          },
          {
            "title": "Make the business software easier to use",
            "text": "Set up applications, connect records or improve a report your team rebuilds every week.",
            "href": "/business-software",
            "linkLabel": "Explore Business Software"
          }
        ]
      },
      {
        "heading": "What can you automate in a small business?",
        "intro": "Start where someone copies the same details into two places. For example, an accepted quote can start a draft job with the address and approved work already filled in. Your scheduler checks the details and confirms the date. Chris can check what your current tools support and compare time and corrections before and after a change.",
        "cards": [
          {
            "title": "Bring a new employee on board",
            "text": "Prepare the email account, computer and shared-file access the employee needs. Leave a clear record of which accounts belong to the business.",
            "href": "/insights/ai-automation-for-small-business",
            "linkLabel": "Compare seven automation ideas"
          },
          {
            "title": "Stop entering the same details twice",
            "text": "Tell Chris which two tools you use, what gets copied and where work gets held up. A made-up example is enough to discuss the project.",
            "href": "/contact?service=automation&engagement=project&from=small-business#inquiry",
            "linkLabel": "Ask about automating a task"
          },
          {
            "title": "Get an approved quote to the right people",
            "text": "Carry the accepted scope, service location and next step from the office to scheduling and the team doing the job.",
            "href": "/insights/quote-to-job-handoff-checklist",
            "linkLabel": "Read the quote-to-job handoff checklist"
          },
          {
            "title": "Prepare the recurring report",
            "text": "Bring approved spreadsheet or database exports together, check totals and exceptions, and give the responsible employee a report they can review.",
            "href": "/insights/workflow-automation-audit-small-business",
            "linkLabel": "Find the step worth automating"
          }
        ]
      },
      {
        "heading": "Work with your current tools or review a new option",
        "intro": "We review what you use today before proposing a change. Connected Frontiers is one option for shared tasks, documents and reporting; a smaller setup or connection may meet the immediate need.",
        "cards": [
          {
            "title": "Client work and follow-up",
            "text": "Explore Connected Frontiers for shared delivery information, approvals and follow-up.",
            "href": "https://connectedfrontiers.com/industries/professional-services/",
            "linkLabel": "Explore client delivery and approvals"
          },
          {
            "title": "Field visits and office follow-through",
            "text": "Explore visit preparation, missing information and follow-up for a service team.",
            "href": "https://connectedfrontiers.com/industries/field-service/",
            "linkLabel": "Explore field-service workflows"
          },
          {
            "title": "A focused connection or report",
            "text": "See examples of improvements built around existing records and tools.",
            "href": "/workflow-automation-examples",
            "linkLabel": "See practical examples"
          }
        ]
      },
      {
        "heading": "Know the scope and cost before work begins",
        "intro": "We agree on the result, timing, price and any ongoing hardware or service costs. Setup includes checking the result with you and explaining how to use it. Ongoing support covers the systems, tasks and hours named in your agreement.",
        "cards": [
          {
            "title": "Choose a recurring task worth improving",
            "text": "The small-business guide walks through reporting, follow-up and other everyday work where automation can help.",
            "href": "/insights/ai-automation-for-small-business",
            "linkLabel": "Read the small-business automation guide"
          },
          {
            "title": "Discuss a recurring task",
            "text": "Tell Chris which tools are involved and where work gets delayed or repeated.",
            "href": "/contact?service=automation&from=small-business",
            "linkLabel": "Ask about reporting or automation"
          },
          {
            "title": "Tell us what you need help with",
            "text": "Start with a brief description. We will discuss the right service and next step.",
            "href": "/contact",
            "linkLabel": "Contact Chris"
          }
        ]
      },
      {
        "heading": "Support for the systems you rely on",
        "intro": "Solve a single problem or plan ongoing help for the office. Protect accounts and backups separately from website or app projects where the scope calls for it.",
        "cards": [
          {
            "title": "Managed IT and recovery",
            "text": "Compare workstation protection, scheduled maintenance, backups and support hours.",
            "href": "/pricing#monthly-it-care",
            "linkLabel": "Compare IT care plans"
          },
          {
            "title": "Office Network Care",
            "text": "Plan firewall monitoring and maintenance for one office. Equipment, subscriptions, installation and expansion are separate.",
            "href": "/packages/office-network-care",
            "linkLabel": "See network care"
          },
          {
            "title": "Website Care",
            "text": "Keep a supported website hosted, maintained, protected and checked for working forms.",
            "href": "/packages/website-care",
            "linkLabel": "See Website Care pricing"
          },
          {
            "title": "Business App Care",
            "text": "Combine application hosting, daily exports, maintenance and a tested recovery procedure for one supported application.",
            "href": "/packages/business-app-care",
            "linkLabel": "See Business App Care pricing"
          }
        ]
      }
    ]
  },
  {
    "slug": "gis-and-field-operations",
    "navLabel": "GIS & Field Operations",
    "metaTitle": "Remote GIS Services & Western Colorado Field Work | RAW",
    "eyebrow": "GIS, GPS & field operations",
    "title": "Bring field records, mapped assets and office work together.",
    "lead": "RAW provides remote GIS configuration, data cleanup and reporting for utilities, special districts and field teams across the United States. Get help with ArcGIS Field Maps, Survey123 and QGIS. Schedule hands-on work such as Trimble GPS/GNSS collection in Western Colorado.",
    "metaDescription": "Remote ArcGIS Field Maps, Survey123, QGIS and GIS data support across the United States, with hands-on GPS/GNSS collection in Western Colorado.",
    "aside": "Start with the map, field form, GPS equipment or recurring report you use today. We’ll identify the missing connection and agree on a practical scope.",
    "sections": [
      {
        "heading": "GIS tools shaped around the work",
        "cards": [
          {
            "title": "ArcGIS Field Maps",
            "text": "Configure web maps, asset layers, field forms and editing permissions for mobile data collection. Review offline map areas, sync behavior and GPS/GNSS location settings against the team’s equipment and workflow."
          },
          {
            "title": "ArcGIS Survey123",
            "text": "Build inspection and maintenance forms with required fields, conditional questions, photos and asset references. Survey123 Connect and XLSForm can support more specific form requirements and related-record workflows."
          },
          {
            "title": "ArcGIS Pro, ArcGIS Online and dashboards",
            "text": "Prepare spatial data, publish appropriate layers, organize web maps and create reporting views. Review ArcGIS Enterprise connections against the existing environment, access and licensing."
          },
          {
            "title": "QGIS and spatial data cleanup",
            "text": "Work with QGIS projects, GeoPackage, shapefiles, GeoJSON and approved spatial databases such as PostGIS. Review coordinate reference systems, attributes, geometry and exports so records can be reused reliably."
          },
          {
            "title": "Trimble GPS/GNSS field work",
            "text": "Collect and update GIS asset locations with Trimble equipment, then review coordinates, attributes and available accuracy metadata before bringing records into ArcGIS or QGIS. Scope receiver, correction-service and software requirements around the accuracy the work needs."
          },
          {
            "title": "GIS data integration and automation",
            "text": "Connect stable asset IDs, inspection records, work orders, photos and approved business-system exports. Use repeatable Python, SQL and API workflows for validation, reporting and exception review."
          }
        ]
      },
      {
        "heading": "What the field-to-office workflow can look like",
        "intro": "These examples describe workflows we can design and test together. Your existing systems, permissions and data quality determine the final scope.",
        "cards": [
          {
            "title": "An inspection that reaches the right person",
            "text": "A technician completes a Survey123 inspection tied to a mapped asset. Required information is checked, exceptions are routed for review and staff can see the next responsible person instead of searching separate inboxes."
          },
          {
            "title": "An asset location with usable context",
            "text": "GPS/GNSS collection captures the asset and its attributes. The office reviews location quality, coordinate systems and missing details before the information is added to an asset inventory or maintenance map."
          },
          {
            "title": "Maintenance history that supports planning",
            "text": "Link approved inspection and repair records to asset IDs, then prepare recurring condition and activity summaries. Managers can trace priorities back to records when reviewing maintenance and capital improvement plans."
          }
        ]
      },
      {
        "heading": "GIS support for utilities, districts and field teams",
        "intro": "Projects can support water and wastewater utilities, special districts, public works, contractors, property-maintenance teams and organizations managing mapped assets. Common starting points include asset inventory, condition assessments, valve and hydrant inspections, maintenance records, mobile forms and field-to-office reporting.",
        "cards": [
          {
            "title": "Modernize the GIS foundation",
            "text": "Review legacy maps, spreadsheets, maintenance history and ArcGIS setup before connecting additional workflows.",
            "href": "/gis-modernization",
            "linkLabel": "Explore GIS modernization"
          },
          {
            "title": "Coordinate the work around a visit",
            "text": "Connected Frontiers focuses on visit readiness and follow-up. Discuss a scoped GIS connection when maps and field records need to support that broader workflow.",
            "href": "https://connectedfrontiers.com/industries/field-service/",
            "linkLabel": "Explore Connected Frontiers for field service"
          }
        ]
      },
      {
        "heading": "Start with one field workflow",
        "bullets": [
          "Review a representative form, layer, asset record or report with your team",
          "Agree on required attributes, location accuracy, permissions and the source system",
          "Configure and test the workflow with real equipment and representative records",
          "Check missing data, offline/sync behavior where relevant and exception handling",
          "Document the process, train staff and define support and recovery responsibilities"
        ],
        "callout": {
          "title": "Match location accuracy to the job",
          "text": "GPS/GNSS accuracy depends on equipment, corrections, conditions and configuration. GIS asset mapping is scoped separately from licensed boundary surveying or engineering work."
        },
        "cards": [
          {
            "title": "Test offline inspections before rollout",
            "text": "Use a sample field record to verify that it reaches the office with the right asset ID, attachment and follow-up after reconnection.",
            "href": "/insights/offline-field-inspection-sync-checklist",
            "linkLabel": "Read the offline inspection checklist"
          },
          {
            "title": "Talk through your GIS or GPS project",
            "text": "Bring the tools you use today and the result your crew or office needs. Start with a free 30-minute conversation with Chris.",
            "href": "/contact?service=gis&from=gis-field",
            "linkLabel": "Discuss your field workflow"
          }
        ]
      },
      {
        "heading": "Keep the supporting office systems covered",
        "intro": "Ask about access for office and field users and recovery of approved files or applications. Operational control, engineering and surveying remain separate responsibilities.",
        "cards": [
          {
            "title": "Office Network Care",
            "text": "Plan firewall monitoring and maintenance for one office. Equipment, subscriptions, installation and expansion are separate.",
            "href": "/packages/office-network-care",
            "linkLabel": "See network care"
          },
          {
            "title": "Managed IT and recovery",
            "text": "Compare workstation protection, scheduled maintenance, backups and support hours.",
            "href": "/pricing#monthly-it-care",
            "linkLabel": "Compare IT care plans"
          },
          {
            "title": "GIS modernization",
            "text": "Clean up foundational maps, records and identifiers before expanding field data collection.",
            "href": "/gis-modernization",
            "linkLabel": "Explore GIS modernization"
          }
        ]
      }
    ]
  },
  {
    "slug": "responsible-ai-and-security",
    "navLabel": "Custom AI Assistants",
    closing: {
      heading: "What would you like an assistant to help with?",
      text: "Bring one task, the information the assistant may use and the person who will review its work.",
      action: { label: "Discuss a custom assistant", href: "/contact?service=ai&engagement=project" },
    },
    "metaTitle": "Custom AI Assistants & Data Handling | Randall Automation Works",
    "eyebrow": "Custom AI Assistants",
    "title": "An AI assistant set up for your business.",
    "lead": "Start with a task your small team wants help with. Working remotely across the United States, Chris can help choose the model, connect approved information and tools, test the workflow and show your team how to use it.",
    "metaDescription": "Remote custom AI assistant setup across the United States. Get help with model selection, document search, software integrations, local or hosted deployment and team training.",
    "aside": "You do not need to choose a model or hosting platform before we talk. Start with the work you want help with.",
    "sections": [
      {
        "heading": "What would you like help with?",
        "cards": [
          {
            "title": "Front-office work",
            "text": "Assist with routine administration, information lookup and drafts that staff can review."
          },
          {
            "title": "Finding internal answers",
            "text": "Help employees search approved procedures, policies and documentation, with links back to the source."
          },
          {
            "title": "Working inside your software",
            "text": "Connect AI to existing applications, with rule-based code handling validation and repeatable steps."
          }
        ]
      },
      {
        "heading": "What the setup includes",
        "bullets": [
          "One defined workflow, its users and a clear way to judge the result",
          "Model selection based on the task, response quality and running costs",
          "Approved document sources, tool connections and access permissions",
          "Testing with typical work, difficult cases and clear failure handling",
          "Human review before consequential actions or decisions",
          "Operating instructions, employee training and an agreed support plan"
        ]
      },
      {
        "heading": "Choose where your assistant runs",
        "intro": "Start with the information your team can share, who needs access and who will maintain the system.",
        "cards": [
          {
            "title": "Local AI",
            "text": "Run selected models on your own workstation or server when data needs to stay on-site or connectivity is limited. We review the hardware, upkeep and any connections that send information off-site.",
            "href": "/local-ai-deployments",
            "linkLabel": "Compare local setup"
          },
          {
            "title": "Hosted & managed AI",
            "text": "Give staff access to cloud models through a shared application. We review provider terms, data retention, access and who will manage the service.",
            "href": "/hosted-ai-deployments",
            "linkLabel": "Compare hosted setup"
          }
        ]
      },
      {
        "heading": "Clear boundaries from the start",
        "cards": [
          {
            "title": "Business cybersecurity",
            "text": "For protection of everyday accounts, computers and office networks, see RAW’s cybersecurity services.",
            "href": "/cybersecurity",
            "linkLabel": "Explore cybersecurity"
          }
        ],
        "intro": "AI can be wrong. We agree on approved data, permissions, review points, vendor terms and ongoing costs before implementation. Consequential outputs need human review.",
        "callout": {
          "title": "Utility operations stay separate",
          "text": "AI services do not receive write-enabled access to SCADA, PLCs or operational controls. Qualified people retain responsibility for safety-critical decisions."
        }
      },
      {
        "heading": "For technical teams",
        "intro": "Integration can use APIs, SDKs or Model Context Protocol (MCP). Document search can use retrieval-augmented generation (RAG). Where useful, deterministic C# or other rule-based code validates outputs and routes tasks between language models. Model choice, logging and evaluation are scoped to the actual workflow."
      }
    ]
  },
  {
    "slug": "local-ai-deployments",
    "navLabel": "Local AI Setup",
    closing: {
      heading: "Would local AI fit your office?",
      text: "Tell Chris about the task, the hardware you already have and what needs to stay on-site.",
      action: { label: "Discuss a local AI project", href: "/contact?service=ai&engagement=project" },
    },
    "metaTitle": "Local AI & LLM Setup | Randall Automation Works",
    "eyebrow": "AI setup · local",
    "title": "Run AI on your own hardware.",
    "lead": "Set up a language model on a workstation or server your organization controls. Chris can plan and configure supported setups remotely across the United States, with any physical work scoped separately.",
    "metaDescription": "Run AI on your own hardware. RAW offers remote planning, supported setup, integrations, testing, training and optional support across the United States.",
    "aside": "Local does not automatically mean secure, private or inexpensive. Connected tools may still send data elsewhere; the full design needs review.",
    "sections": [
      {
        "heading": "When local is worth considering",
        "cards": [
          {
            "title": "Information kept on-site",
            "text": "Your workflow needs approved documents or processing to stay within a defined local environment."
          },
          {
            "title": "Limited connectivity",
            "text": "Your team needs selected tasks to work without dependable Internet access. External integrations may still require a connection."
          },
          {
            "title": "Existing local systems",
            "text": "The assistant needs to work with files, databases or applications already on your network."
          }
        ]
      },
      {
        "heading": "What I help set up",
        "bullets": [
          "Hardware and model selection based on your actual tasks and number of users",
          "Approved document search and connections to existing tools",
          "User access, review steps and clearly defined data boundaries",
          "Tests for answer quality, response time and failure handling",
          "Backup, update and recovery procedures",
          "Team training and documentation for day-to-day use"
        ]
      },
      {
        "heading": "Test the fit before buying hardware",
        "intro": "Local models vary in capability and hardware needs. Compare the quality, speed and full cost of a representative workflow before committing to a machine. Include model licensing, electricity, maintenance and replacement costs.",
        "callout": {
          "title": "A practical comparison",
          "text": "A hosted or hybrid setup may be a better fit when model capability, remote access or simpler maintenance matters more. We can compare these options together."
        }
      },
      {
        "heading": "Know who maintains it",
        "intro": "Agree on who owns the machine and accounts, installs updates, handles backups and provides support. Optional managed support has defined access, hours and responsibilities. Local AI remains separate from safety-critical operational control."
      },
      {
        "heading": "Compare the whole office workflow",
        "intro": "The model location is one part of the decision. Compare document access, unavailable services, ownership and support for the same employee task.",
        "cards": [
          {
            "title": "Local vs hosted AI assistants",
            "text": "Use a synthetic office example and six acceptance checks before choosing where the assistant runs.",
            "href": "/insights/local-vs-hosted-ai-assistants",
            "linkLabel": "Use the deployment checklist"
          }
        ]
      }
    ]
  },
  {
    "slug": "hosted-ai-deployments",
    "navLabel": "Hosted & Managed AI",
    closing: {
      heading: "Plan a hosted assistant for your team",
      text: "Describe who needs access, which tools they use and which information a provider may handle.",
      action: { label: "Discuss a hosted AI project", href: "/contact?service=ai&engagement=project" },
    },
    "metaTitle": "Hosted & Managed AI Setup | Randall Automation Works",
    "eyebrow": "AI setup · hosted & managed",
    "title": "AI your team can use, with a clear support plan.",
    "lead": "A hosted assistant can connect your team to cloud models and business tools without maintaining a local model server. Chris works remotely with teams across the United States on setup, training and agreed support.",
    "metaDescription": "Remote hosted and managed AI setup for businesses across the United States. Plan cloud model integration, access controls, testing, team training and defined support.",
    "aside": "Hosting, model usage and support are separate costs to understand before you commit. The setup and service agreement define what is included.",
    "sections": [
      {
        "heading": "Choose the right arrangement",
        "cards": [
          {
            "title": "Hosted application",
            "text": "Employees use an application connected to approved cloud services. Account ownership, access and provider choices are agreed before setup."
          },
          {
            "title": "Client-owned cloud",
            "text": "Use your own cloud or model accounts where practical, with configuration and support provided through approved access."
          },
          {
            "title": "Hybrid setup",
            "text": "Combine local processing with hosted access where the workflow needs both. Document exactly what information moves between them."
          }
        ]
      },
      {
        "heading": "What the setup includes",
        "bullets": [
          "An assistant configured for one agreed workflow",
          "Approved knowledge sources and software integrations",
          "Individual access and permissions suited to each role",
          "Human review points, test cases and operating instructions",
          "Usage limits and visibility into model and service costs",
          "Employee training and a clear handoff"
        ]
      },
      {
        "heading": "Optional ongoing support",
        "intro": "A support plan can include service checks, troubleshooting, source updates and tested improvements. Agree on support hours, response expectations, change approval and an exit process.",
        "cards": [
          {
            "title": "Keep it working",
            "text": "Review errors, integrations and usage within the support plan. Update prompts, models and connections through agreed testing."
          },
          {
            "title": "Keep ownership clear",
            "text": "Record who manages users, documents, billing, backups and provider accounts. Make access revocable and document the handoff."
          }
        ]
      },
      {
        "heading": "Review data handling before launch",
        "intro": "Confirm which providers receive information, where it is stored, how long it is retained and whether their terms fit the work. Local and hosted systems both need deliberate access and security decisions.",
        "bullets": [
          "Keep each client’s knowledge and credentials separate",
          "Use only approved information and provider accounts",
          "Require human review for consequential actions",
          "Keep AI separate from safety-critical operational control"
        ]
      },
      {
        "heading": "Hosting for an AI assistant or a business application",
        "intro": "Hosted AI has its own data permissions, model and review requirements. For a supported non-AI application, see the separate application care scope.",
        "cards": [
          {
            "title": "Business App Care",
            "text": "Combine application hosting, daily exports, maintenance and a tested recovery procedure for one supported application.",
            "href": "/packages/business-app-care",
            "linkLabel": "See Business App Care pricing"
          }
        ]
      }
    ]
  },
  {
    "slug": "workflow-automation-examples",
    "navLabel": "Examples",
    closing: {
      heading: "Discuss a similar project",
      text: "Tell Chris which example matches your work, what tools you use today and what you’d like to improve.",
      action: { label: "Discuss your project", href: "/contact?engagement=project" },
      alternative: { label: "Explore RAW services", href: "/services" },
    },
    "metaTitle": "IT, Website, Recovery & Software Examples | Randall Automation Works",
    "eyebrow": "Work examples",
    "title": "See how practical technology work takes shape.",
    "lead": "See how RAW approaches IT setup, backup recovery, security, websites, and software or field work. The examples distinguish published work from illustrative scenarios.",
    "metaDescription": "Explore Randall Automation Works examples for IT, recovery, cybersecurity, web design, business software and GIS. See published client website work and RAW-owned demos.",
    "aside": "Use a relevant example to start a conversation about your own work. Published client work and RAW product sites are labeled. Illustrative scenarios show what a project could involve.",
    "sections": [
      {
        "heading": "Work examples and scenarios",
        "intro": "The scenarios below illustrate how RAW would scope and verify the work. The website portfolio has published examples and identifies our own sites.",
        "cards": [
          {
            "title": "Illustrative IT setup",
            "text": "Set up a Windows workstation and business account, confirm they work for the employee, and document how access will be managed.",
            "href": "/it-services",
            "linkLabel": "Explore IT support"
          },
          {
            "title": "Illustrative recovery check",
            "text": "Restore an agreed sample file to a safe location, verify it opens and document the recovery point and result.",
            "href": "/insights/backup-recovery-checks",
            "linkLabel": "See the recovery guide"
          },
          {
            "title": "Illustrative security review",
            "text": "Review authorized administrator and firewall access, save an approved configuration change and record what to follow up.",
            "href": "/cybersecurity",
            "linkLabel": "Explore cybersecurity"
          },
          {
            "title": "Published website work",
            "text": "See the JBI Construction website and RAW-owned site examples.",
            "href": "/website-design#website-examples",
            "linkLabel": "See the website portfolio"
          },
          {
            "title": "Illustrative software integration",
            "text": "Carry the customer’s approved scope from an estimate into a job record, then check what dispatch sees before scheduling the work.",
            "href": "/business-software",
            "linkLabel": "Explore business software services"
          }
        ]
      },
      {
        "heading": "RAW-owned software examples",
        "intro": "These are RAW’s own products. You can also hire Chris to work with the software your business already uses.",
        "cards": [
          {
            "title": "Connected Frontiers",
            "text": "A workspace for teams to keep tasks, documents and reporting together, with industry-specific starting points and hands-on setup.",
            "href": "https://connectedfrontiers.com/platform/",
            "linkLabel": "Explore Connected Frontiers"
          },
          {
            "title": "True to Plan",
            "text": "Estimating software for contractors working from construction plans through to a proposal.",
            "href": "https://truetoplan.com/",
            "linkLabel": "Explore True to Plan"
          }
        ]
      },
      {
        "heading": "Illustrative reporting and field workflows",
        "cards": [
          {
            "label": "Reporting",
            "title": "A report you don’t rebuild every week.",
            "text": "Bring approved database records and spreadsheet exports into a repeatable report. Flag missing inputs and keep the source of each figure visible.",
            "details": [
              "Start with: one recurring report and its source files",
              "Useful result: a consistent report with exceptions to review"
            ]
          },
          {
            "label": "Customer follow-up",
            "title": "Recurring customer-notification lists",
            "text": "Prepare a reviewable customer list from approved business rules. Keep missing information visible and require employee approval before sending notices.",
            "details": [
              "Start with: the selection rules and permitted customer records",
              "Useful result: a checked list ready for your communication tool"
            ]
          },
          {
            "label": "GIS & field information",
            "title": "Asset and business-data reconciliation",
            "text": "Match field observations and business records to mapped assets. Show missing identifiers, duplicates and records that need correction.",
            "details": [
              "Start with: one asset group and its related records",
              "Useful result: a clear exception list for the right person"
            ],
            "href": "/gis-and-field-operations",
            "linkLabel": "Explore field workflows"
          }
        ]
      }
    ]
  },
  {
    "slug": "how-engagements-work",
    "navLabel": "How Working with RAW Works",
    closing: {
      heading: "What would you like help with?",
      text: "Tell Chris about the problem or project. If you’re looking for regular support, compare the care plans to see what fits.",
      action: { label: "Request help", href: "/contact" },
      alternative: { label: "Compare monthly IT care", href: "/pricing#monthly-it-care" },
    },
    "metaTitle": "How Small Business IT, AI & Cybersecurity Services Work | RAW",
    "eyebrow": "Working with RAW",
    "title": "Tell us what you need. Agree on the work. Get it done.",
    "lead": "Work directly with Chris to arrange one-time help, ongoing care or a technology project for your small business. Agree on the scope, price and timing before work begins.",
    "metaDescription": "See how RAW scopes and schedules small-business IT, AI and cybersecurity work. Remote across the United States and on-site in Western Colorado.",
    "aside": "Start with a free 30-minute introductory conversation or send a short description of the problem. A service appointment or project is arranged separately.",
    "sections": [
      {
        "heading": "Three ways to work with RAW",
        "intro": "Choose the kind of help you need now. We confirm the scope, timing and costs together.",
        "cards": [
          {
            "title": "One-time help",
            "text": "Get a computer, network or account working again. Start with one support appointment.",
            "href": "/contact?service=it&engagement=one-time",
            "linkLabel": "Request one-time help"
          },
          {
            "title": "Ongoing care",
            "text": "Choose regular care for workstations, accounts, backups, a website or a business system.",
            "href": "/pricing#monthly-it-care",
            "linkLabel": "Compare ongoing care"
          },
          {
            "title": "Defined project",
            "text": "Agree on the scope and result for a move, new website, integration, AI setup or GIS project.",
            "href": "/contact?engagement=project",
            "linkLabel": "Discuss a project"
          }
        ]
      },
      {
        "heading": "What onboarding covers",
        "intro": "For ongoing care, we inventory agreed systems and accounts, define protection and recovery checks, and agree on support days and response expectations. Monthly reports show what was checked and what needs attention.",
        "cards": [
          {
            "title": "Managed IT and recovery",
            "text": "Compare workstation protection, scheduled maintenance, backups and support hours.",
            "href": "/pricing#monthly-it-care",
            "linkLabel": "Compare IT care plans"
          },
          {
            "title": "Existing-client help",
            "text": "Use the support method in your agreement or get in touch through RAW’s published business contacts.",
            "href": "/contact#existing-client-help",
            "linkLabel": "Find existing-client help"
          }
        ]
      },
      {
        "heading": "1. Tell Chris what you need help with",
        "intro": "Describe what is happening, the devices or software involved and when you need a result. We will discuss whether a service appointment, training session or project is the right fit."
      },
      {
        "heading": "2. Agree on the work and cost",
        "intro": "Confirm the result to deliver, the work included, timing and price. Hardware, subscriptions, provider usage and other ongoing costs are identified. A complex project may begin with a separately priced review so you can choose an informed next step.",
        "callout": {
          "title": "A useful review stands on its own",
          "text": "If a paid assessment is the right starting point, its findings and recommendations are part of the agreed deliverable. A later implementation is a separate decision."
        }
      },
      {
        "heading": "3. Schedule and prepare",
        "intro": "Choose remote service across the United States or an on-site appointment in Western Colorado. Confirm the appointment time and time zone, who needs to be involved and what access you’ll approve. Before changes, review backups, likely disruption and how to return to the previous setup if needed."
      },
      {
        "heading": "4. Check the result together",
        "intro": "Try the setup with the people who will use it. Check representative work, explain any remaining issues and leave instructions suited to the job. Larger projects include agreed milestones and acceptance checks."
      },
      {
        "heading": "5. Choose any ongoing help",
        "intro": "A support plan can cover agreed devices, applications, backups or software connections. The agreement identifies routine tasks, support hours, response expectations, provider costs and how future changes are approved."
      }
    ]
  },
  {
    "slug": "about",
    "navLabel": "About",
    "metaTitle": "About Chris Randall | Small Business IT, AI & Cybersecurity | RAW",
    "eyebrow": "The person behind RAW",
    "title": "Local IT experience. A practical approach.",
    "lead": "I’m Chris Randall, founder of Randall Automation Works. My experience spans utility operations, network and computer support, business systems and GIS. I bring that hands-on experience to small-business owners and teams, and you work directly with me.",
    "metaDescription": "Meet Chris Randall, founder of RAW in Montrose. Personal small-business IT, AI and cybersecurity across the United States, with Western Colorado on-site support.",
    "aside": coverageStatement,
    "sections": [
      {
        "heading": "Technology that helps with everyday work.",
        "intro": "Along the way, I’ve developed specialized experience in IT, GIS, software and automation. I enjoy figuring out why something is not working, explaining the options and helping people get useful results from their technology.",
        "cards": [
          {
            "title": "Everyday IT and ongoing care",
            "text": "Computers, business email, networks, access controls, backup and recovery, employee training and practical documentation. Support is arranged around the systems and responsibilities we agree to manage."
          },
          {
            "title": "Business software and reporting",
            "text": "I help teams set up applications, connect the tools they already use and build reports they can run again when they need them."
          },
          {
            "title": "GIS, assets and field operations",
            "text": "Web maps, spatial data, field forms and asset records that connect field observations with office reporting, planning and follow-up."
          },
          {
            "title": "Practical AI and training",
            "text": "Assistants that search approved information, help with documents and support defined workflows, with appropriate permissions and human review. I use AI where it helps and straightforward code where the rules are clear."
          }
        ]
      },
      {
        "heading": "Putting down roots in Montrose.",
        "intro": "My growing family and I are putting down roots in Montrose, Colorado. Through RAW, I help small-business owners and small teams with practical IT, AI and cybersecurity support. I work directly with clients across the United States remotely and provide on-site support in Western Colorado."
      },
      {
        "heading": "Experience on both sides of the counter.",
        "intro": "My path into technology has included plumbing, office administration, accounts payable and receivable, project management, and customer service—including bartending and serving. I’ve worked in the field, behind a desk and face to face with customers. That range has taught me to listen, adapt and understand what people need to get through a busy day.",
        "cards": [
          {
            "title": "Field work and follow-through",
            "text": "Plumbing and utility operations have shaped my appreciation for practical solutions, clear information and the handoff between the people in the field and the people in the office."
          },
          {
            "title": "The business behind the work",
            "text": "Administration, AP/AR and project management have given me a close view of the records, details, deadlines and coordination that keep an organization moving."
          },
          {
            "title": "People come first",
            "text": "Bartending, serving and customer service taught me to stay attentive under pressure, communicate clearly and work with people from all walks of life."
          }
        ]
      },
      {
        "heading": "A direct working relationship.",
        "intro": "When you work with RAW, you work with me—from the first conversation through testing and handoff. You don’t need a technical vocabulary or a polished project brief. Tell me what takes too long, what keeps getting missed or what you wish worked better. We’ll talk it through, agree on a realistic scope and build from there."
      },
      {
        "heading": "Tools I work with",
        "intro": "My tools include Python, C#, SQL, JSON, APIs and SDKs, plus Visual Basic and VBA for established office processes."
      },
      {
        "heading": "Software developed by RAW",
        "intro": "Connected Frontiers brings that same perspective into a business workspace for shared tasks, documents and reporting. It is one option within RAW’s software services. IT appointments, AI training, reporting and GIS projects begin with your own needs and the tools that fit them.",
        "cards": [
          {
            "title": "Connected Frontiers",
            "text": "Explore the workspace and industry workflows, with hands-on setup and integration help from RAW.",
            "href": "https://connectedfrontiers.com/platform/",
            "linkLabel": "Explore Connected Frontiers"
          },
          {
            "title": "How a project works",
            "text": "A clear scope, agreed costs, testing with your team, documentation and optional ongoing support.",
            "href": "/how-engagements-work",
            "linkLabel": "See the working process"
          }
        ]
      }
    ]
  },
  {
    "slug": "frequently-asked-questions",
    "navLabel": "Frequently Asked Questions",
    "metaTitle": "Small Business IT, AI & Cybersecurity FAQ | RAW",
    "eyebrow": "Frequently asked questions",
    "title": "Straight answers before you get started.",
    "lead": "Find out what RAW can do for your small business, how to arrange remote help or a local visit and what to expect from ongoing support.",
    "metaDescription": "Answers about small-business IT, AI and cybersecurity, nationwide remote appointments, Western Colorado visits, pricing and ongoing support.",
    "aside": "Have a question about your own setup? Send Chris a short description and we will discuss the right next step.",
    "faqs": [
      {
        "question": "Can you help with ordinary computer, printer or Wi-Fi problems?",
        "answer": "Yes. IT Setup & Support includes computer and printer setup, connection troubleshooting, business email, Microsoft 365 and Google Workspace. Describe the issue and equipment so we can agree on the work and appointment timing."
      },
      {
        "question": "Can RAW help if our business is outside Colorado?",
        "answer": "Yes. RAW provides remote IT help, supported IT care and technology projects to small businesses across the United States. Tell Chris about the devices, accounts and work involved so you can agree on the right service."
      },
      {
        "question": "How does a remote appointment work?",
        "answer": "Chris confirms the scope, appointment time and time zone with you, then sends instructions for the session. You approve access before Chris connects. Afterward, Chris checks the result with you and explains any next steps."
      },
      {
        "question": "Where can I request an on-site visit?",
        "answer": "RAW schedules visits in Western Colorado, generally within about a two-hour drive of Montrose. Chris confirms the route, appointment and travel costs with you. You can also choose remote help from a Western Colorado location."
      },
      {
        "question": "What if I need hands-on work outside Western Colorado?",
        "answer": "Chris can help identify the on-site work that’s needed and agree on the next steps with you or your chosen local technician."
      },
      {
        "question": "Do we need to know which AI tool or service to choose?",
        "answer": "No. Bring a task you want help with and the tools you use today. We can review suitable options, costs and setup needs, then teach your team how to use and check the results."
      },
      {
        "question": "Can RAW help if we only have a small team?",
        "answer": "Yes. RAW works with small-business owners and small teams on one-time help, ongoing IT care and technology projects. Tell Chris what you use today and what you need help with so you can agree on the right scope."
      },
      {
        "question": "Do we need to replace our software or use Connected Frontiers?",
        "answer": "No. We first review your existing applications, spreadsheets and shared files. Connected Frontiers is a product option when it fits your requirements. You can hire RAW for IT help, AI training or a software project on its own."
      },
      {
        "question": "How is work priced?",
        "answer": "We agree on the scope, price and timing before starting. Work may be arranged as a service appointment, a defined project or an ongoing support plan. Hardware, software subscriptions, AI usage and other provider costs are identified separately. More complex work may begin with a separately priced assessment."
      },
      {
        "question": "Can you provide ongoing support?",
        "answer": "Yes, for systems and responsibilities agreed in a support plan. The agreement names the covered devices or applications, routine tasks, support hours, response expectations and costs. New projects and changes are discussed before additional work begins."
      },
      {
        "question": "Does every project use AI?",
        "answer": "No. Computer setup, file access, backups, reporting and many software connections use ordinary IT tools or clear rules. AI is considered where it helps with the task and the result can be reviewed."
      },
      {
        "question": "Will AI output always be correct?",
        "answer": "No. AI can misunderstand information or produce incorrect content. Setup and training include checking source information and reviewing results before decisions or consequential actions."
      },
      {
        "question": "How is our information handled when using AI?",
        "answer": "We agree on approved information, user access and provider accounts before setup. Retention and training terms depend on the selected service and configuration. Client information is not used to train public models without authorization."
      },
      {
        "question": "Can this connect to SCADA or utility operations?",
        "answer": "Only approved read-only exports or separated reporting pathways may be considered initially. The consultancy does not perform autonomous control, write-enabled AI access, PLC programming or safety-critical operational decisions. Qualified operators retain operational authority."
      },
      {
        "question": "Who owns our data and the resulting work?",
        "answer": "Client data remains client-owned. The written agreement identifies ownership of deliverables, licenses, reusable components, provider accounts and third-party services, along with the handoff and ongoing responsibilities."
      },
      ...launchOfferFaqs,
      ...careFaqs
    ],
    "sections": []
  },
  {
    "slug": "contact",
    "navLabel": "Contact",
    "metaTitle": "Contact Chris for Small Business IT, AI & Cybersecurity | RAW",
    "eyebrow": "Contact Chris",
    "title": "Tell us what you need help with.",
    "lead": "Ask Chris about care for your own computer or help for your business. RAW offers remote help across the United States and on-site support in Western Colorado. Include your city, state and preferred appointment times.",
    "metaDescription": "Contact Chris Randall for household support, small-business IT, AI and cybersecurity help. Request remote support across the United States or an on-site visit in Western Colorado.",
    "aside": "Please do not send passwords, protected records, confidential customer data or sensitive operational information through the contact form.",
    "sections": []
  },
  {
    slug: "privacy", navLabel: "U.S. Privacy Policy", metaTitle: "Privacy Policy | Randall Automation Works", eyebrow: "U.S. privacy policy",
    title: "How RAW uses your information",
    lead: "Randall Automation Works LLC handles information you give us when you ask for help, book a consultation or use our referral partner portal. Chris Randall is the contact for privacy requests.",
    metaDescription: "How RAW handles website inquiries, affiliate applications, referrals, messages and analytics, and how to request access, correction or deletion.",
    aside: "Effective December 11, 2026. RAW posts material changes on this page with a new effective date. This policy covers RAW’s website and referral program. The data a customer asks RAW to manage as an IT provider is governed by the service agreement.",
    sections: [
      { heading: "Inquiries and bookings", intro: "The contact form asks for your name, email, message and permission to reply. You can also give your organization, phone, location, service choices or a referral code. RAW saves the inquiry in its private intake on Cloudflare and sends a copy through Formspree so Chris can follow up. An inquiry can include the public page where your visit started and a broad traffic source. Booking a consultation opens Google Calendar. You can also email or call Chris directly." },
      { heading: "Applying to the affiliate program", id: "affiliate-portal", intro: "Google sign-in gives RAW a verified email address and an account identifier. Google handles your password. If you apply, RAW records the name you enter, your optional note, the terms version you accepted, the application date and Chris’s decision. RAW uses affiliate application details to review your application and contact you about participation. An application sent directly to Chris by email is also held in business correspondence." },
      { heading: "Introductions, messages and commissions", intro: "When a partner introduces a prospect, RAW records the business and contact details, the introduction, and the partner’s confirmation that the prospect agreed. Chris uses these records to follow up, decide referral credit and track service payments and commissions.", bullets: [
        "Chris can see the original inquiry and manage the related customer or task in Connected Frontiers. Partners can see their own referral progress and earnings. Other partners cannot browse their referrals or questions.",
        "Questions and replies are saved in the portal for Chris and the partner in that conversation. Resend emails Chris about new applications and questions, and emails the partner about approvals and replies. The email contains a short notice and a portal link. The application note and conversation text stay in the portal.",
        "RAW keeps the accepted terms, payment and payout amounts and references, and a history of changes so Chris can explain a decision or reconcile a commission. Please keep passwords, card numbers, health information and confidential customer files out of forms and messages.",
      ] },
      { heading: "Affiliate tax setup", id: "affiliate-tax", intro: "When tax setup is available, an active affiliate can submit payee details and a signed W-9 through the portal. RAW uses them to verify the payee and meet tax reporting obligations. The signed PDF contains the taxpayer identification number and is stored in a private Cloudflare bucket with access through the RAW owner workspace. Tax details and documents stay out of affiliate notifications and website analytics. If your information changes, you can submit an updated form. RAW retains earlier versions as needed for tax records." },
      { heading: "Who helps run these services", id: "providers", cards: [
        { title: "Cloudflare", text: "Hosts the site, private portal database and private tax document storage, and provides website traffic measurements.", href: "https://www.cloudflare.com/privacypolicy/", linkLabel: "Cloudflare privacy policy" },
        { title: "Formspree", text: "Receives contact inquiries for delivery to RAW’s business inbox.", href: "https://formspree.io/legal/privacy-policy/", linkLabel: "Formspree privacy policy" },
        { title: "Google", text: "Handles Google sign-in, Calendar bookings and optional website analytics.", href: "https://policies.google.com/privacy", linkLabel: "Google privacy policy" },
        { title: "Resend", text: "Receives the destination email address, notification and portal link to deliver affiliate email. RAW records delivery status and the provider’s message reference when available.", href: "https://resend.com/legal/privacy-policy", linkLabel: "Resend privacy policy" },
      ] },
      { heading: "How long records stay", id: "retention", intro: "A Google sign-in attempt expires after five minutes and a portal session after eight hours. Signing out ends the current session. Expired sign-in records are cleared in batches during later sign-ins.", bullets: [
        "Applications, inquiries, conversations, referral histories, notification records and financial records have no automatic deletion date in the portal. Ending participation or revoking sign-in leaves these records in place.",
        "When reviewing a deletion request, Chris considers whether information is still needed for an open inquiry, earned or unpaid commissions, accounting, a legal obligation or a dispute. Copies in email, service-provider systems and backups have separate retention arrangements.",
      ] },
      { heading: "Website analytics", intro: "Cloudflare Web Analytics measures website traffic and page performance. Separate aggregate counts record public page views, contact-link clicks, successful contact inquiry acknowledgments, booking-link clicks and Connected Frontiers link clicks. Reports group counts by public page, broad source and broad device category. When you submit an inquiry, we may save its public landing page and broad source, such as Google or an AI assistant, with your inquiry to see which visits lead to work. These event counts do not include form contents, names, email addresses, IP addresses, full referral URLs, search queries or visitor identifiers. During your browser session, the site remembers the public landing page, broad source category and most recent public service page or service link so we can understand which pages lead to contact. Global Privacy Control and Do Not Track preferences disable these separate event counts. Booking-link clicks do not confirm an appointment. Test events are kept separate from ordinary traffic.", cards: [
        { title: "Cloudflare Web Analytics data collection", text: "Details from the analytics provider about the information its beacon collects.", href: "https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/", linkLabel: "Read the data-collection documentation" },
      ] },
      { heading: "Optional Google Analytics", intro: "When the Google Analytics choice appears in the footer, you can allow analytics cookies to help us understand how visitors find the website and which services interest them. Google Tag Manager loads Google Analytics only after you choose Allow Google Analytics. Google receives approved public page addresses, broad traffic sources, and events for service visits, successful contact submissions and clicks to call, email, book a consultation or visit Connected Frontiers. We send the action only for contact and booking links. The events contain no contact-form answers, destination phone numbers, email addresses, appointment details or private-page activity. Google may process device and browser information and use cookies to distinguish visits. RAW keeps advertising and ad personalization off. When the preference appears, choose Keep Google Analytics off in the footer to withdraw consent. Global Privacy Control and Do Not Track disable it. You can still use the contact form and schedule a consultation with analytics off.", cards: [
        { title: "How Google uses this information", text: "Google explains how it processes information from sites that use its services.", href: "https://policies.google.com/technologies/partner-sites", linkLabel: "Read Google's data-use explanation" },
      ] },
      { heading: "Embedded videos", id: "embedded-videos", intro: "When you choose to load a video on the Demos page, your browser connects to YouTube’s privacy-enhanced player. Google may receive your IP address, browser and device information, and activity in the video player. Each player loads only when you choose to load that video. This choice is separate from the Google Analytics setting. If you allow optional analytics, RAW counts when each embedded demo starts playing so we can see which demos visitors use.", cards: [
        { title: "Google privacy policy", text: "See how Google handles information when you use YouTube.", href: "https://policies.google.com/privacy", linkLabel: "Read Google’s privacy policy" },
      ] },
      { heading: "Privacy requests and U.S. state rights", id: "requests", intro: "Email chris@randallautomationworks.com or call (970) 787-2161. Tell Chris whether the request concerns an inquiry, application, referral or message. A person introduced by a partner can contact Chris directly. You do not need a portal account to ask for access, correction or deletion.", bullets: [
        "Chris reviews requests manually and may ask for enough information to verify your identity or an agent’s authority. Please leave passwords, ID documents and financial details out of your first message. Ask Chris which records can be removed or must be kept, including copies held with service providers.",
        "Depending on the state law that applies, including the Colorado Privacy Act, you may also have rights to a portable copy, to opt out of sale, targeted advertising or certain profiling, and to appeal a decision. To appeal, reply to Chris and identify the decision you want reviewed.",
      ] }
    ],
  },
  {
    slug: "terms", navLabel: "Terms & Disclaimer", metaTitle: "Terms & Disclaimer | Randall Automation Works", eyebrow: "Terms & professional disclaimer",
    title: "Clear boundaries support better professional work.",
    lead: "These website terms describe general informational use of the Randall Automation Works LLC website and do not replace the written agreement for a consulting engagement.",
    metaDescription: "Website terms and professional disclaimer for Randall Automation Works.",
    aside: "Website information reviewed September 30, 2026. Questions: chris@randallautomationworks.com or (970) 787-2161.",
    sections: [
      { heading: "General information", intro: "Website content is provided for general informational purposes and may change. It is not a substitute for advice based on a complete review of a specific situation." },
      { heading: "No professional substitution", intro: "The consultancy does not replace licensed engineering, legal, accounting, cybersecurity, regulatory or qualified operator judgment." },
      { heading: "AI limitations", intro: "AI-generated content can be incomplete, biased or incorrect. Consequential outputs require appropriate human review." },
      { heading: "Operational systems", intro: "Website content does not authorize autonomous control, write-enabled access to operational technology, safety-critical decisions, PLC changes or substitution for qualified infrastructure personnel." },
      { heading: "No engagement through website use", intro: "Viewing the site or sending an inquiry does not create a client relationship. An engagement begins only through a mutually executed written agreement." },
      { heading: "Third-party services", intro: "References to third-party tools do not constitute a warranty or endorsement. Availability, features, pricing and terms are controlled by their providers." },
      { heading: "Intellectual property", intro: "Website text, design and original materials are protected by applicable law. Client deliverable ownership is governed by the written consulting agreement." },
      { heading: "Contact", intro: "For questions about this website or a proposed engagement, contact Chris Randall at chris@randallautomationworks.com or (970) 787-2161. Engagement-specific terms belong in the written consulting agreement." },
    ],
  },
];

export const pageBySlug = Object.fromEntries(pages.map((page) => [page.slug, page])) as Record<string, PageContent>;

export const partnerGraphicsHref = "/partner-graphics";
export const partnerGraphicsAssetRoot = "/affiliate-kit/partner-graphics";
export const partnerGraphicsArchive = partnerGraphicsAssetRoot + "/RAW-Partner-Marketing-Graphics.zip";

export const partnerGraphicsSlideFiles = [
  "01-What-it-offers.png",
  "02-What-stands-out.png",
  "03-Small-business-example.png",
  "04-How-it-fits-with-RAW.png",
] as const;

// Text equivalents for the published graphics.
export const partnerGraphicsSeries = [
  {
    name: "DigitalOcean",
    folder: "DigitalOcean",
    category: "Cloud hosting",
    relationship: "Registered Channel Partner",
    service: "/cloud-backups",
    callToAction: "Discuss cloud hosting",
    slides: [
      [
        "Cloud hosting for your website or app",
        "DigitalOcean provides cloud infrastructure. RAW helps you choose the right setup, move the workload and define who maintains it.",
        [
          ["Business websites","Host the site customers use to learn about you and get in touch."],
          ["Business applications","Run a supported app such as an internal tool or customer portal."],
        ],
      ],
      [
        "Choose how much infrastructure you manage",
        "Droplets and App Platform are two hosting options RAW can scope. The choice depends on the software and how it needs to be maintained.",
        [
          ["Droplets","Configurable Linux servers for workloads that need control over the environment."],
          ["App Platform","Deploy from Git or a container image on infrastructure DigitalOcean manages."],
        ],
      ],
      [
        "A hosting plan sized to your workload",
        "A small business is moving its website and one internal app. Each has its own hosting and maintenance needs.",
        [
          ["Size","Estimate what the site and app use today."],
          ["Budget","Identify hosting, data and ongoing care costs."],
          ["Ownership","Document who controls accounts and deployments."],
        ],
      ],
      [
        "Where hosting fits in your IT plan",
        "DigitalOcean hosts the workload. RAW scopes the operating responsibilities and whether separate backup and recovery checks belong in the plan.",
        [
          ["Website or app","Define what needs to run"],
          ["DigitalOcean","Host the workload"],
          ["RAW","Scope care and recovery"],
        ],
      ],
    ],
  },
  {
    name: "Google Cloud",
    folder: "Google-Cloud",
    category: "Business email and collaboration",
    relationship: "Member of the Google Cloud Partner Network",
    service: "/it-services",
    callToAction: "Discuss Google Workspace",
    slides: [
      [
        "Set up Google Workspace for your team",
        "RAW helps small businesses move business email, set up shared files and give staff access to the tools they need.",
        [
          ["Business email","Use Gmail with your business domain."],
          ["Team files","Use shared drives where your Workspace edition supports them."],
        ],
      ],
      [
        "Team files stay with the team",
        "Google Workspace shared drives keep files in a team-owned space. Staff can come and go while the work stays available to the people who need it.",
        [
          ["Team membership","Grant access through a shared drive’s members or approved groups."],
          ["File ownership","The organization owns files in the shared drive, so they can remain after someone leaves."],
        ],
      ],
      [
        "Keep projects moving when staff change",
        "A contractor needs office staff and field leads to find current project documents while limiting access to financial records.",
        [
          ["Email","Plan the mailbox move around the workday."],
          ["Files","Organize project documents in shared drives."],
          ["Access","Set up roles for staff who join or leave."],
        ],
      ],
      [
        "Where Workspace fits in your IT plan",
        "Workspace handles everyday collaboration. RAW can help with account setup and sharing, and scope separate backup if your business needs it.",
        [
          ["Your business","Own the domain and accounts"],
          ["Google Workspace","Run email and team files"],
          ["RAW","Set up accounts and access"],
        ],
      ],
    ],
  },
  {
    name: "Fortinet",
    folder: "Fortinet",
    category: "Office network security",
    relationship: "Fortinet Engage Advocate Partner, Integrator",
    service: "/cybersecurity",
    callToAction: "Discuss office network security",
    slides: [
      [
        "A firewall for the way your office works",
        "FortiGate® helps control traffic passing through your network. RAW can help select, configure and maintain a supported firewall.",
        [
          ["Office traffic","Set rules around which systems people can reach."],
          ["Remote access","Design a secure access path for approved users where the setup supports it."],
        ],
      ],
      [
        "Give guests a separate network",
        "RAW can design a FortiGate network that gives guests internet access while keeping business devices on a separate segment.",
        [
          ["Guest Wi-Fi","Guests can connect for internet access."],
          ["Staff network","Business systems stay on a separate segment with access rules."],
        ],
      ],
      [
        "Plan what the network actually needs",
        "A small office has staff devices, guests and an owner who needs remote access. The quote starts with those needs and the equipment already in place.",
        [
          ["Equipment","Choose a model for the site and connection."],
          ["Services","Scope subscriptions for the features you need."],
          ["Care","Agree on configuration and maintenance work."],
        ],
      ],
      [
        "Where the firewall fits in your IT plan",
        "The firewall helps manage network access. Device security and backups are separate layers that RAW can scope alongside it.",
        [
          ["Staff and guests","Connect through approved paths"],
          ["FortiGate","Apply network access rules"],
          ["RAW","Maintain the agreed setup"],
        ],
      ],
    ],
  },
  {
    name: "Veeam",
    folder: "Veeam",
    category: "Backup and recovery",
    relationship: "Member of Veeam’s reseller and cloud service provider programs",
    service: "/cloud-backups",
    callToAction: "Discuss backup and recovery",
    slides: [
      [
        "Back up what the business needs to recover",
        "Veeam provides backup and restore tools. RAW helps scope protection for supported workstations and servers, then plans how to check recovery.",
        [
          ["Choose coverage","Identify the devices, folders and workloads that matter."],
          ["Plan restores","Agree how far back to keep copies and what to test."],
        ],
      ],
      [
        "Choose file or system recovery",
        "Veeam Agent for Microsoft Windows can protect selected folders or capture a larger volume. The right coverage depends on what you need to recover.",
        [
          ["Selected files","Bring back an eligible file or folder from a retained backup."],
          ["System image","A suitable full-system backup can support rebuilding a failed computer."],
        ],
      ],
      [
        "Test a restore before you need one",
        "An estimating workstation holds bid files and specialized software. A recovery check can show what comes back and where the team still needs an installer or license.",
        [
          ["Select","Pick files or a machine to test."],
          ["Restore","Recover the agreed sample in a test location."],
          ["Record","Document results and any follow-up work."],
        ],
      ],
      [
        "Where backup software fits in your IT plan",
        "Veeam creates and restores backups for the agreed workload. An off-site copy may be part of the design, and RAW documents the restore procedure.",
        [
          ["Protected workload","Define the recovery scope"],
          ["Veeam","Create and restore backups"],
          ["RAW","Check recovery and record results"],
        ],
      ],
    ],
  },
  {
    name: "Backblaze",
    folder: "Backblaze",
    category: "Off-site backup storage",
    relationship: "Backblaze B2 Cloud Storage MSP",
    service: "/cloud-backups",
    callToAction: "Discuss off-site backup storage",
    slides: [
      [
        "Keep an off-site copy in Backblaze B2",
        "Backblaze B2 provides cloud storage for backup copies. RAW helps decide what to send off site and how long to keep it.",
        [
          ["Off-site storage","Keep a copy outside the office or the environment running your app."],
          ["Retention planning","Estimate storage based on the data and history your business needs."],
        ],
      ],
      [
        "Set a retention period with Object Lock",
        "B2 Object Lock can protect backup copies against changes or deletion for a defined retention period.",
        [
          ["Lock the copy","Apply the retention settings to supported backup copies."],
          ["Keep enough history","Choose a lock period and storage allowance that fit the recovery plan."],
        ],
      ],
      [
        "Scope storage around the data you need",
        "A small business needs an off-site copy of project files. RAW estimates storage from the size of the files, how often they change and how much history to keep.",
        [
          ["Data","List the files and systems to protect."],
          ["History","Decide how far back you need to recover."],
          ["Test","Check a restore from an off-site copy."],
        ],
      ],
      [
        "Where off-site storage fits in your IT plan",
        "On supported setups, Veeam Backup & Replication can send backup copies to Backblaze B2. RAW plans retention and restore checks.",
        [
          ["Veeam","Create a copy of the workload"],
          ["Backblaze B2","Store the copy off site"],
          ["RAW","Plan retention and restore checks"],
        ],
      ],
    ],
  },
  {
    name: "Huntress",
    folder: "Huntress",
    category: "Managed endpoint detection and response",
    relationship: "Managed endpoint security",
    service: "/cybersecurity",
    callToAction: "Request endpoint security setup",
    slides: [
      [
        "Threat monitoring for work computers",
        "Huntress Managed EDR watches for suspicious activity on supported, enrolled computers. Huntress analysts investigate threats around the clock.",
        [
          ["Monitor enrolled devices", "Collect endpoint activity that can help identify a threat."],
          ["Investigate suspicious activity", "Huntress analysts review activity and report confirmed incidents."],
        ],
      ],
      [
        "Get an incident report with next steps",
        "A Huntress incident report explains what its analysts found and recommends actions. The response options depend on the device and the configured permissions.",
        [
          ["What happened", "See the affected endpoint and the activity Huntress investigated."],
          ["What to do next", "Use the recommended actions to plan containment and cleanup."],
        ],
      ],
      [
        "A test computer isolated in the RAW lab",
        "In a controlled RAW lab exercise, Huntress issued an incident report and isolated the enrolled test computer.",
        [
          ["Test device", "RAW ran the exercise on an enrolled lab computer."],
          ["Incident report", "Huntress explained its findings and recommended actions."],
          ["Containment", "RAW confirmed the test computer was isolated."],
        ],
      ],
      [
        "How Huntress works with RAW",
        "Huntress monitors enrolled computers 24/7 and investigates threats. RAW handles setup and coordinates follow-up during your agreed support hours.",
        [
          ["Enrolled computer", "Supply endpoint activity"],
          ["Huntress", "Investigate and report findings"],
          ["RAW", "Set up coverage and coordinate follow-up"],
        ],
      ],
    ],
  },
] as const;

export const partnerGraphicsCount = partnerGraphicsSeries.reduce(
  (count, { slides }) => count + slides.length,
  0,
);

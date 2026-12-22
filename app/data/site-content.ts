
export const siteConfig = {
  name: "Sprout PR",
  displayName: "SPROUT",
  descriptor: "360° MARKETING · ADVERTISING · BRAND EXPERIENCES",
  tagline: "Big ideas deserve to be seen.",
  email: "sproutpr.ng@gmail.com",
  phoneDisplay: "+234 811 064 5434",
  phoneE164: "2348110645434",
};

export const whatsappUrl =
  `https://wa.me/${siteConfig.phoneE164}?text=${encodeURIComponent(
    "Hello Sprout PR, I'd like to make an enquiry."
  )}`;

export const instagramUrl = "https://www.instagram.com/sproutpr_ng/";
export const xUrl = "https://x.com/SPROUTng";

export const websiteAddress = "";

// Homepage service families

export const serviceFamilies = [
  {
    number: "01",
    title: "Outdoor & Transit Advertising",
    tag: "OOH & TRANSIT",
    description:
      "Taking brands into public spaces through strategic outdoor placements and transit advertising.",
    items: [
      "Billboard advertising",
      "BRT advertising",
      "Outdoor advertising",
      "Lamp-post advertising",
      "Shuttle bus advertising",
      "Keke full-body branding",
      "Keke in-ads branding",
    ],
  },
  {
    number: "02",
    title: "Digital & Direct Marketing",
    tag: "DIGITAL",
    description:
      "Connecting brands with their audiences through digital channels and direct communication.",
    items: [
      "Digital marketing",
      "SMS marketing",
      "Email marketing",
    ],
  },
  {
    number: "03",
    title: "Branding & Creative Services",
    tag: "CREATIVE",
    description:
      "Building recognisable identities and creating visual communication that makes an impression.",
    items: [
      "Branding",
      "Graphic design",
      "Website design",
    ],
  },
  {
    number: "04",
    title: "Promotions, PR & Integrated Marketing",
    tag: "ENGAGEMENT",
    description:
      "Bringing brands closer to people through promotions, strategic communication and memorable experiences.",
    items: [
      "Influencer marketing",
      "Promotions",
      "Public relations",
      "Traditional marketing",
      "Brand activations",
    ],
  },
];

// Interactive portfolio categories

export const campaignCategories = [
  { id: "all", label: "All work" },
  { id: "outdoor-media", label: "Outdoor Media" },
  { id: "transit-fleet", label: "Transit & Fleet" },
  { id: "street-level", label: "Street-Level Advertising" },
  { id: "billboards", label: "Billboards" },
];

// Existing campaign photographs, organised for the new portfolio.
// Additional projects can be added without changing the gallery component.

export const campaigns = [
  {
    id: "rentall-shuttle",
    title: "RentAll on the move",
    categoryIds: ["transit-fleet"],
    categoryId: "transit",
    category: "Transit & Fleet",
    format: "Shuttle bus advertising",
    formats: ["Shuttle bus advertising"],
    location: "Lagos, Nigeria",
    locations: ["Lagos, Nigeria"],
    image: "/images/campaign-rentall-shuttle.jpg",
    className: "campaign-card--wide",
  },
  {
    id: "ile-iyan-keke",
    title: "Ile-iyan by Pods",
    categoryIds: ["transit-fleet", "street-level"],
    categoryId: "transit",
    category: "Transit & Fleet · Street-Level Advertising",
    format: "BRT bus and Keke advertising",
    formats: ["BRT bus advertising", "Keke/tricycle advertising"],
    location: "Lagos, Nigeria",
    locations: ["Lagos, Nigeria"],
    image: "/images/campaign-keke.jpg",
    className: "",
  },
  {
    id: "billboard-campaign",
    title: "A message above the streets",
    categoryIds: ["outdoor-media", "billboards"],
    categoryId: "billboards",
    category: "Outdoor Media · Billboards",
    format: "Billboard campaign",
    formats: ["Static billboard advertising"],
    location: "Lagos, Nigeria",
    locations: ["Lagos, Nigeria"],
    image: "/images/campaign-billboard.jpg",
    className: "",
  },
  {
    id: "chopbox-activation",
    title: "ChopBox hits the streets",
    categoryIds: ["street-level"],
    categoryId: "keke",
    category: "Street-Level Advertising",
    format: "Keke advertising",
    formats: ["Keke/tricycle advertising"],
    location: "Ibadan, Nigeria",
    locations: ["Ibadan, Nigeria"],
    image: "/images/campaign-chopbox.jpg",
    className: "",
  },
  {
    id: "lamp-post-campaign",
    title: "Street-level visibility",
    categoryIds: ["outdoor-media"],
    categoryId: "billboards",
    category: "Outdoor Media",
    format: "Lamp-post advertising",
    formats: ["Lamp-post media"],
    location: "Lagos, Nigeria",
    locations: ["Lagos, Nigeria"],
    image: "/images/campaign-lamppost.jpg",
    className: "",
  },
];

// Brand directory.
// Official logo files will be added as they are supplied or approved.

export const brands = [
  { id: "medplus", name: "Medplus" },
  { id: "trionlife", name: "Trionlife" },
  { id: "furex", name: "Furex" },
  { id: "eazziride", name: "Eazziride" },
  { id: "monica", name: "Monica.cash" },
  { id: "abds", name: "Africa Blockchain, DeFi & Web3 Summit" },
  { id: "betpawa", name: "betPawa" },
  { id: "revive-active", name: "Revive Active" },
  { id: "sky-park", name: "Sky Park & Gardens" },
  { id: "rejuve", name: "Rejuve" },
  { id: "lincride", name: "LincRide" },
  { id: "lac", name: "LAC Nutrition for Life" },
  { id: "carriage", name: "Carriage.NG" },
];

// Legacy services retained temporarily for the existing About page.
// We'll reorganise these when we rebuild that page.

export const services = [
  {
    number: "01",
    title: "Outdoor advertising",
    description:
      "Put your message where people are. From billboards to lamp-post placements and branded transit, we help take campaigns into public spaces.",
    tag: "OUTDOOR",
  },
  {
    number: "02",
    title: "Brand activations",
    description:
      "Bring brands closer to their audience through memorable, on-ground promotional experiences and activations.",
    tag: "EXPERIENCES",
  },
  {
    number: "03",
    title: "Branding",
    description:
      "Build a recognisable presence with thoughtful brand identity and creative communication across touchpoints.",
    tag: "IDENTITY",
  },
  {
    number: "04",
    title: "Public relations",
    description:
      "Shape how people discover, understand and connect with your brand through considered communication.",
    tag: "REPUTATION",
  },
  {
    number: "05",
    title: "Marketing",
    description:
      "Bring strategy and creative thinking together to give campaigns a clear message and a stronger presence.",
    tag: "STRATEGY",
  },
  {
    number: "06",
    title: "Advertising & promotions",
    description:
      "Develop promotional ideas and campaign materials designed to get attention and encourage action.",
    tag: "CAMPAIGNS",
  },
];

// Publish a service only after the business signs off on this copy and scope.
export const services = [
  {
    value: "rooftop",
    label: "Rooftop solar",
    path: "/solar-solutions",
    enabled: true,
    description: "Compare your electricity use with your available roof space to plan a solar installation.",
    detail:
      "Gather a recent electricity bill and measure the part of your roof that gets direct sunlight. Allow space around water tanks and parapets, and leave room for access. A site assessment can then check the structure, shading and the rules for connecting to your local grid.",
  },
  {
    value: "residential",
    label: "Residential solar",
    path: "/residential-solar",
    enabled: false,
    description: "Plan solar around your household’s daily routine and usable roof area.",
    detail:
      "A home with people working during daylight hours may use more of its solar generation directly. If most of your electricity use happens after sunset, check your local export rules and discuss storage before you choose a system size.",
  },
  {
    value: "commercial",
    label: "Commercial solar",
    path: "/commercial-solar",
    enabled: false,
    description: "Match rooftop generation to your business hours and electricity demand.",
    detail:
      "Bring weekday and weekend usage data, the sanctioned load and a breakdown of demand charges. Rooftop space, roof rights, structural limits and working hours all affect a commercial design. Estimate energy savings separately from charges that may remain on your bill.",
  },
  {
    value: "on-grid",
    label: "On-grid solar",
    path: "/solar-solutions/on-grid",
    enabled: false,
    description: "Connect your rooftop array to the electricity grid.",
    detail:
      "A grid-connected system supplies daytime loads while the grid covers shortfalls. Your distribution company determines connection, metering and export rules. Standard grid-tied inverters stop supplying power during grid outages. Tell your adviser if backup is important.",
  },
  {
    value: "off-grid",
    label: "Off-grid solar",
    path: "/solar-solutions/off-grid",
    enabled: false,
    description: "Plan a standalone supply where a grid connection is unavailable.",
    detail:
      "A standalone design starts with a list of essential appliances, their starting loads and hours of use. Battery capacity and seasonal solar availability both matter. Plan for cloudy periods and allow for battery replacement when comparing costs.",
  },
  {
    value: "hybrid",
    label: "Hybrid solar",
    path: "/solar-solutions/hybrid",
    enabled: false,
    description: "Explore solar with compatible storage and grid support.",
    detail:
      "Identify the appliances you want to keep running during an outage. Their simultaneous draw and the required hours of backup determine the inverter and storage capacity. Check how the proposed equipment handles outages and which circuits it can support.",
  },
];
export const offered = services.filter((service) => service.enabled);
export type Service = (typeof services)[number];

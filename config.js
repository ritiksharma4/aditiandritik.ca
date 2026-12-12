window.WEDDING = {
  couple: {
    one: { first: "Ritik", full: "Ritik Sharma", parents: ["Mr. Ajay Kumar Sharma", "Mrs. Ruby Sharma"], role: "son of" },
    two: { first: "Aditi", full: "Aditi Dagar", parents: ["Mr. Sukhbir Singh Dagar", "Mrs. Neelam Dagar"], role: "daughter of" }
  },

  timeZone: "Asia/Kolkata",
  utcOffset: "+05:30",

  // Shown in date order. The engagement only appears for guests invited to it
  // (personal links from the Sheet, or ?with=engagement).
  events: [
    {
      id: "engagement",
      title: "Engagement",
      tagline: "An evening of rings, music & blessings",
      date: "2027-02-27",
      start: "19:30",
      end: "23:30",
      timeLabel: "7:30 PM onwards",
      venue: "Radisson Blu Hotel, Dwarka",
      address: "Plot No. 4, Sector 13, Dwarka, New Delhi 110075",
      mapsQuery: "Radisson Blu Hotel New Delhi Dwarka",
      ics: "/engagement.ics"
    },
    {
      id: "wedding",
      title: "Wedding Ceremony",
      tagline: "Pheras under the mandap, then celebration",
      date: "2027-03-03",
      start: "14:30",
      end: "18:30",
      timeLabel: "2:30 PM",
      venue: "The Westin Gurgaon, New Delhi",
      address: "Number 1, MG Road, Sector 29, Gurugram, Haryana 122002",
      mapsQuery: "The Westin Gurgaon New Delhi",
      ics: "/wedding.ics"
    }
  ],

  dressCode: "",

  // Google Apps Script web app URL (ends in /exec)
  scriptUrl: "https://script.google.com/macros/s/AKfycbwapQ245XGPQGQc8Y2GjXNOjVV67Y2MN5DwyiV8HaRx0m-P_yT0mvY7l3WFkX9LVVNTVA/exec"
};

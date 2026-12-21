// ============================================================
//  SITE SETTINGS — the only file you need to edit.
//  Replace each value in quotes, save, and re-upload the folder.
// ============================================================
window.SITE_CONFIG = {
  // Your client Calendly link (the one with your screening questions)
  calendlyUrl: "https://calendly.com/bryantmicah/opportunity-conversation",

  // Your YouTube channel
  youtubeUrl: "https://www.youtube.com/@MicahBryantFinancial",

  // Videos on the home page and This week.
  // Easiest: your channel ID (starts with UC). YouTube Studio > Settings > Channel > Advanced settings,
  // or youtube.com/account_advanced. The newest uploads then show automatically.
  youtubeChannelId: "",

  // Optional, and better: pick what shows. Newest first. Paste the 11-character id from each link
  // (youtube.com/watch?v=THIS_PART or youtube.com/shorts/THIS_PART).
  // stop: 1-6 puts the video on that stop in the "Where are you now?" ladder. short: true for Shorts.
  // Every video here should already be Experior-approved.
  videos: [
    // { id: "dQw4w9WgXcQ", title: "Why one bad week turns into a bad year", stop: 2 },
    // { id: "abcdefghijk", title: "Your cushion in 45 seconds", stop: 2, short: true },
  ],

  // From MailerLite: Forms > your form > Embed > HTML code.
  // Look for ".../jsonp/ACCOUNT_ID/forms/FORM_ID/subscribe"
  mailerlite: {
    accountId: "",
    formId: ""
  },

  // Approved public recipient for client share files. Leave blank until confirmed.
  shareEmail: "",

  // State(s) where you are licensed, shown in the footer disclosure
  licensedStates: "Virginia"
};

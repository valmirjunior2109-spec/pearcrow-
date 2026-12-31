/** What the whole site needs to know: name, address, contact and the product description. */

export const SITE_NAME = "Pearcrow";
// .trim(): a value pasted with a line break at the end made invalid addresses
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://pearcrow.com").replace(/\/+$/, "");
// in the code on purpose: an old variable on Vercel kept the previous domain's email on the site
export const SUPPORT_EMAIL = "pearcrowapp@gmail.com";

/** The default description (metadata, Open Graph and X) and the line that goes with the name. */
export const SITE_DESCRIPTION = "Pearcrow shows digital agencies the real profit and margin of every client and project: fees, hours and costs in one place, with alerts when a margin gets too low.";
export const SITE_TAGLINE = "Know which clients actually make your agency money.";

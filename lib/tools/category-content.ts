import type { FaqEntry } from "@/lib/seo";

/**
 * The words a category page adds for readers and for search engines.
 */
export interface CategoryContent {
  /** A few paragraphs under the tools: what the category is for and how its tools work. */
  about: readonly string[];
  /** Questions shown on the page and given to search engines as FAQ structured data. */
  faqs: readonly FaqEntry[];
  /** Shown at the top of the page, under the heading. Says what the tools in the category do. */
  intro: string;
  /** The page's description in search results. Kept under about 155 characters. */
  metaDescription: string;
  /** A guide or reference that goes deeper than the tools, linked under the about text. */
  seeAlso?: { href: string; label: string };
  /** The page's title in search results, before the brand. Kept short enough to show in full. */
  seoTitle: string;
}

/**
 * Content for each available category, keyed by the category's registry id. A test makes sure
 * that every available category has an entry, and that it describes tools that exist.
 */
export const CATEGORY_CONTENT: Readonly<Record<string, CategoryContent>> = {
  calculator: {
    about: [
      "These calculators answer the everyday number questions: what 15% of a price is, how much a price went up, what a loan will cost each month, how savings grow with compound interest, and how to split a bill with a tip. The unit converter covers length, weight, temperature, area, volume, speed, time, and data size.",
      "Each one shows the working in words as well as the answer, so you can check it or copy it into a report. The shortcut pages, such as the Discount Calculator and the Margin and Markup Calculator, open the right calculator already set up for that question.",
    ],
    faqs: [
      {
        answer:
          "Take the old value from the new value, divide by the old value, and multiply by 100. A price that rises from 80 to 100 has gone up by 20, which is 25%. The Percentage Change Calculator does this for you and shows the working.",
        question: "How is a percentage change worked out?",
      },
      {
        answer:
          "Markup is profit as a share of the cost, and margin is profit as a share of the price. A cost of 40 sold at 50 is a 25% markup but a 20% margin, so the two are easy to mix up when setting prices.",
        question: "What is the difference between margin and markup?",
      },
      {
        answer:
          "The Loan Calculator assumes a fixed rate and equal monthly payments. Fees, insurance, taxes, and changing rates are not included, and a lender's own figure can differ by a few cents because of how they round.",
        question: "Does the loan calculator include fees?",
      },
    ],
    intro:
      "Work out percentages, discounts, margin and markup, loan payments, simple and compound interest, BMI, and how to split a bill with a tip, and convert units of length, weight, temperature, and more. Each shows its answer as you type, with the working.",
    metaDescription:
      "Free online calculators and converters: percentage, loan payments, compound interest, BMI, tip split, and a unit converter. Answers as you type.",
    seoTitle: "Free Online Calculators and Unit Converter",
  },
  datetime: {
    about: [
      "These tools count on the calendar for you: an exact age in years, months, and days, the gap between two dates, the date a number of days or months from now, and the hours in a work shift after breaks. The Excel Date Converter turns the serial numbers Excel stores back into dates, and dates into serial numbers.",
      "They work with calendar dates and clock times, so the answer does not change with your time zone. For Unix timestamps, use the Unix Timestamp Converter in the developer tools.",
    ],
    faqs: [
      {
        answer:
          "Only if you ask. The Date Difference Calculator counts the days from the start date up to the end date, and an option adds the end date as well. Every calendar day is counted, so weekends and public holidays are not left out.",
        question: "Does the day count include the end date?",
      },
      {
        answer:
          "Yes. If the end time is earlier than the start time, the Hours Worked Calculator treats the shift as running past midnight. You can add up to 31 shifts to get a weekly total and download them as a CSV.",
        question: "Can I work out hours for a night shift?",
      },
      {
        answer:
          "Excel stores a date as a count of days from 1 January 1900, so a cell formatted as a number shows 45292 instead of 1 January 2024. The Excel Date Converter turns the number back into a date, and handles the 1904 system used by older Mac files.",
        question: "Why does Excel show a number instead of a date?",
      },
    ],
    intro:
      "Find an exact age, the days between two dates, a date after adding or subtracting time, and the hours worked in a shift. Convert Excel date numbers too.",
    metaDescription:
      "Free date and time tools: age calculator, days between dates, add or subtract days, hours worked, and Excel date converter.",
    seeAlso: { href: "/guides/excel-date-serial-numbers", label: "How Excel stores dates as serial numbers" },
    seoTitle: "Date Calculators: Age, Days Between, Hours",
  },
  developer: {
    about: [
      "These tools cover the small jobs that come up while building and debugging: tidying a JSON response so you can read it, converting data between JSON, CSV, YAML, and XML, decoding a JWT to check its claims, encoding a value for a URL or Base64, testing a regular expression, and turning a Unix timestamp into a date.",
      "Everything runs in your browser, and larger jobs such as formatting a big JSON file run in a background worker so the page stays responsive. Nothing you paste is uploaded, which matters when the input is a token, a customer record, or a log from production. The shortcut pages, such as JSON to CSV and the SHA-256 Hash Generator, open a tool already set up for one common job.",
    ],
    faqs: [
      {
        answer:
          "The tools run in your browser, so what you paste is not sent to a server or saved. Even so, treat a live secret with care wherever you paste it, and replace a token or key if you think it has been exposed.",
        question: "Is it safe to paste a token or API response here?",
      },
      {
        answer:
          "JSON suits APIs and JavaScript, CSV suits spreadsheets such as Excel and Google Sheets, YAML suits configuration files that people edit by hand, and XML suits older systems and feeds that ask for it. Each converter works in both directions, so you can try one and switch back.",
        question: "Which data format should I convert to?",
      },
      {
        answer:
          "No. The JWT Decoder shows the header and payload and reports that a signature is present, but it does not check it. A decoded token is not proof that it is genuine, so verify signatures in your own server code.",
        question: "Does the JWT Decoder check the signature?",
      },
    ],
    intro:
      "Everyday tools for developers: format and validate JSON, convert between JSON, CSV, YAML, and XML, encode and decode Base64 and URLs, decode JWTs, generate UUIDs and SHA hashes, convert Unix timestamps, and work in other number bases. They run in your browser, so what you paste stays on your device.",
    metaDescription:
      "Free developer tools: JSON formatter, CSV, YAML and XML converters, Base64 and URL encoder, JWT decoder, UUID and hash generators. Run in your browser.",
    seoTitle: "Free Developer Tools: JSON, Base64, JWT, UUID",
  },
  generator: {
    about: [
      "These generators make the things you would rather not invent yourself: strong passwords, passphrases made of random words, PINs, and tokens; QR codes for links, Wi-Fi, and contact details; and fair random results for numbers, dice, coin flips, picking a winner, and splitting people into teams.",
      "Every random result comes from your browser's secure random generator, so each outcome is equally likely and there is no pattern to guess. Passwords and QR codes are made on your device and are never sent or saved.",
    ],
    faqs: [
      {
        answer:
          "A passphrase of random words is easier to type and remember, and five random words are about as strong as a random 8 character password of letters, digits, and symbols. A password of random characters packs more strength into fewer characters, which suits a password manager. Use the Passphrase Generator or the Password Generator for each.",
        question: "Should I use a password or a passphrase?",
      },
      {
        answer:
          "No. The content is written into the code itself, with no redirect through another site, so it keeps working as long as the link or details inside it stay valid. It cannot be changed after it is printed, so use a link you will keep.",
        question: "Do the QR codes expire?",
      },
      {
        answer:
          "Each pick is made with a secure random generator, so every name has the same chance. It is fair for games, classrooms, and giveaways among friends, but it is not a certified draw for prizes or regulated lotteries.",
        question: "Is the random name picker fair?",
      },
    ],
    intro:
      "Generate strong passwords, passphrases, PINs, and tokens. Make QR codes for links, Wi-Fi, and contacts. Draw random numbers, roll dice, flip coins, pick winners, and split people into teams.",
    metaDescription:
      "Free generators: strong passwords, QR codes for links and Wi-Fi, random numbers, dice, coin flips, winner picker, and team maker. Made in your browser.",
    seoTitle: "Free Generators: Passwords, QR Codes, Random",
  },
  image: {
    about: [
      "These tools handle the image jobs that come up when uploading to a form, a website, or a shop: making a photo smaller, changing its format, resizing or cropping it, and making a favicon from a logo. The shortcut pages, such as Compress Image to 100 KB and PNG to JPG, open the right tool already set up.",
      "Your browser does the work, so your pictures are never uploaded, and you can convert up to 50 images at once. JPG, PNG, WebP, GIF, BMP, AVIF, and SVG files can be opened, and results are saved as JPG, PNG, or WebP.",
    ],
    faqs: [
      {
        answer:
          "Saving a JPG or WebP at lower quality throws some detail away for good, though at moderate settings it is hard to see. PNG is lossless, so it keeps every pixel but cannot be squeezed by quality. Keep your original if you might need it again.",
        question: "Does compressing an image lower its quality?",
      },
      {
        answer:
          "JPG suits photos and opens everywhere. PNG suits screenshots, logos, and anything with sharp edges or a transparent background. WebP makes smaller files than both and works in current browsers, but some older apps cannot open it.",
        question: "Should I use JPG, PNG, or WebP?",
      },
      {
        answer:
          "Open Compress Image to 100 KB, add your photo, and it saves the highest quality that fits under the size. You can set any other target size in the Image Compressor too. Resizing the photo smaller first helps when it will not fit.",
        question: "How do I make a photo smaller than 100 KB?",
      },
    ],
    intro:
      "Compress and convert images between JPG, PNG, and WebP. Resize, crop, rotate, and flip pictures, and turn a logo into a complete favicon set. Images are processed in your browser and are not uploaded.",
    metaDescription:
      "Free image tools: compress and convert JPG, PNG, and WebP, resize and crop, and make favicons. Processed in your browser, so nothing is uploaded.",
    seoTitle: "Free Image Tools: Compress, Convert, Resize",
  },
  seo: {
    about: [
      "These tools make the code and files that help search engines and social sites read your pages: meta and Open Graph tags with live previews of how a page will look, a robots.txt file, an XML sitemap, campaign links tagged for analytics, and JSON-LD schema markup for FAQs, articles, products, and local businesses.",
      "Each one writes the code for you to paste into your site and checks it for common mistakes, such as a title that will be cut off in search results. They work from what you type, so they do not crawl or check a live site.",
    ],
    faqs: [
      {
        answer:
          "Search results usually show about 60 characters of a title and 160 of a description, and longer text is cut off. The Meta Tag Generator shows a preview and the length as you type, and search engines may still rewrite either one.",
        question: "How long should a title and meta description be?",
      },
      {
        answer:
          "It asks those crawlers not to read your site. Well behaved crawlers follow robots.txt, but it is a request rather than a lock, so others may ignore it. Companies also rename their crawlers, so check their documentation from time to time.",
        question: "Does blocking AI crawlers in robots.txt stop them?",
      },
      {
        answer:
          "They are tags added to a link, such as utm_source and utm_campaign, that tell your analytics where a visit came from. Use the same spelling every time, and do not tag links between pages on your own site, as it can break how visits are counted.",
        question: "What are UTM tags for?",
      },
    ],
    intro:
      "Make the tags and files that help search engines and social sites understand your pages: meta tags with live previews, robots.txt and XML sitemaps, campaign links for analytics, and schema markup. They are made in your browser and checked for common mistakes.",
    metaDescription:
      "Free SEO tools: meta tag generator with previews, robots.txt and sitemap generator, UTM link builder, and schema markup generator. Run in your browser.",
    seoTitle: "Free SEO Tools: Meta Tags, Sitemaps, Schema",
  },
  text: {
    about: [
      "These tools help with writing and editing: counting words and characters, checking text against a limit for a post, title, or meta description, changing case for headings or code, and tidying lists by sorting them or removing repeated lines.",
      "Your text is handled in your browser as you type, so it is not uploaded or saved, and pasted text of up to 1 million characters works. The Case Converter offers 16 styles, from Title Case and Sentence case to camelCase, snake_case, and URL slugs, and Sort Lines can put a list in order A to Z, by length, or at random.",
    ],
    faqs: [
      {
        answer:
          "Use the Word Counter for essays, articles, and anything with a word limit. It also shows reading time and your most used words. Use the Character Counter for posts, bios, and titles with a character limit. It counts with and without spaces and can check a set limit.",
        question: "Should I use the word counter or the character counter?",
      },
      {
        answer:
          "Paste the list into Remove Duplicate Lines. It keeps the first of each line, and can ignore case and spaces at the ends of lines, or show only the lines that repeat. Sort Lines can then put the list in order.",
        question: "How do I remove duplicate lines from a list?",
      },
      {
        answer:
          "No. The counts and changes happen in your browser as you type, so your text is not sent to a server or stored.",
        question: "Is my text uploaded?",
      },
    ],
    intro:
      "Count words and characters, change text case, sort lines, and remove duplicate lines. Handy for writing and editing, for lists, and for checking limits on social posts, page titles, and meta descriptions.",
    metaDescription:
      "Free text tools: word counter, character counter, case converter, sort lines, and remove duplicate lines. Your text stays in your browser.",
    seeAlso: { href: "/character-limits", label: "Character limits for social posts and search results" },
    seoTitle: "Free Text Tools: Word and Character Counters",
  },
};

/**
 * Finds the extra content for a category, if it has any.
 */
export function getCategoryContent(categoryId: string): CategoryContent | undefined {
  return CATEGORY_CONTENT[categoryId];
}

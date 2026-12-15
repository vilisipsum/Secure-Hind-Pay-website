import sanitizeHtml from "sanitize-html";

/** Apply both when accepting edits and when rendering untrusted database content. */
export function sanitizeArticle(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "h2",
      "h3",
      "strong",
      "b",
      "em",
      "i",
      "s",
      "u",
      "blockquote",
      "ul",
      "ol",
      "li",
      "a",
      "br",
      "hr",
      "code",
      "pre",
    ],
    allowedAttributes: { a: ["href"] },
    allowedSchemes: ["https", "http", "mailto", "tel"],
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    nestingLimit: 30,
  }).trim();
}

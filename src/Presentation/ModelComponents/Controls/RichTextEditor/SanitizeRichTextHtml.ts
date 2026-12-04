import DOMPurify from "dompurify";

const FormattingProperties = [ "background-color", "color", "font-family", "font-size", "line-height", "min-width", "text-align", "vertical-align", "width" ];

/** Keeps the editor's document and formatting markup safe to display. */
export function sanitizeRichTextHtml(html: string): string
{
    if (typeof document === "undefined")
    {
        return "";
    }
    const content = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [ "p", "br", "div", "span", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "hr", "blockquote", "pre", "code", "ul", "ol", "li", "table", "thead", "tbody", "tfoot", "tr", "th", "td" ],
        ALLOWED_ATTR: [ "style", "colspan", "rowspan", "colwidth", "data-colwidth", "start" ],
        ALLOW_DATA_ATTR: false,
        RETURN_DOM_FRAGMENT: true,
    });
    for (const element of content.querySelectorAll<HTMLElement>("[style]"))
    {
        const formatting = FormattingProperties.map((name) => [ name, element.style.getPropertyValue(name) ] as const);
        element.removeAttribute("style");
        for (const [ name, value ] of formatting)
        {
            if (value !== "")
            {
                element.style.setProperty(name, value);
            }
        }
    }
    const template = document.createElement("template");
    template.content.append(content);

    return template.innerHTML;
}

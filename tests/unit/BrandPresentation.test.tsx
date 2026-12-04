import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ApplicationFooter } from "@/Presentation/Layout/ApplicationFooter/ApplicationFooter";
import { DeveloperCredit } from "@/Presentation/ModelComponents/DeveloperCredit/DeveloperCredit";

describe("UTCLSDMAPI branding display", () =>
{
    const brand = {
        poweredByText: "Cradle. / Dev",
        poweredByLogo: null,
        footerLeftText: "Designed.   www.citl.co.in",
        footerRightText: "© 2026. All rights / reserved.",
        footerLogo: null,
    };

    it("renders database footer fields unchanged without stripping URLs, spaces or punctuation", () =>
    {
        const html = renderToStaticMarkup(<ApplicationFooter brand={brand} />);
        expect(html).toContain("Designed.   www.citl.co.in");
        expect(html).toContain("© 2026. All rights / reserved.");
    });

    it("does not invent a prefix when powered-by text already comes from the API", () =>
    {
        const html = renderToStaticMarkup(<DeveloperCredit brand={brand} powered />);
        expect(html).toContain("Cradle. / Dev");
        expect(html).not.toContain("Powered by Cradle.");
    });
});

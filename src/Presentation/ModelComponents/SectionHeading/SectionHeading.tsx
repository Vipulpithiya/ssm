import { InfoTooltip } from "../InfoTooltip/InfoTooltip";
import { ValidationMessage } from "../ValidationTooltip/ValidationTooltip";
import "./SectionHeading.css";

export interface SectionHeadingProps
{
    readonly title: string;
    readonly info?: string;
    readonly error?: string;
}

export function SectionHeading({ title, info, error }: SectionHeadingProps): React.JSX.Element
{
    return (
        <div className="section-heading">
            <h3 className="section-heading__title">{title}</h3>
            {info ? <InfoTooltip label={`About ${title}`} text={info} /> : null}
            {error ? <ValidationMessage message={error} /> : null}
        </div>
    );
}

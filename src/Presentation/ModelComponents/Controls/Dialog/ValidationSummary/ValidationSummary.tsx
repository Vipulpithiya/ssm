import { Flex, Typography } from "antd";
import type { ValidationSummaryProps } from "./ValidationSummaryProps.ts";

/** Renders grouped validation messages with Ant Design defaults. */
export function ValidationSummary({ issues }: ValidationSummaryProps): React.JSX.Element
{
    return (
        <Flex vertical>
            {issues.map((issue): React.JSX.Element => (
                <section key={issue.key}>
                    <Typography.Title level={5}>{issue.field}</Typography.Title>
                    <Flex vertical>
                        {issue.messages.map((message, messageIndex): React.JSX.Element => (
                            <Typography.Text key={`${issue.key.toString()}-${messageIndex.toString()}`} type="danger">
                                {message}
                            </Typography.Text>
                        ))}
                    </Flex>
                </section>
            ))}
        </Flex>
    );
}

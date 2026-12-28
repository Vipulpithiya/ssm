import { App as AntDesignApp } from "antd";
import { useEffect } from "react";
import { AntDesignProvider } from "@/Presentation/Theme/AntDesignProvider";

export interface LoginFeedback
{
    readonly kind: "info" | "success" | "warning" | "error";
    readonly message: string;
}

function LoginMessageContent({ feedback }: { readonly feedback: LoginFeedback }): null
{
    const { message } = AntDesignApp.useApp();

    useEffect(() =>
    {
        void message.open({
            content: feedback.message,
            key: "login-feedback",
            type: feedback.kind,
        });
    }, [ feedback, message ]);

    return null;
}

export default function LoginMessage({ feedback }: { readonly feedback: LoginFeedback }): React.JSX.Element
{
    return <AntDesignProvider login><AntDesignApp><LoginMessageContent feedback={feedback} /></AntDesignApp></AntDesignProvider>;
}

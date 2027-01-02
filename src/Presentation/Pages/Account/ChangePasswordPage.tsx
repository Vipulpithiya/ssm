import { LockOutlined as LockIcon } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { TitledPageCard } from "@/Presentation/Pages/Shared/TitledPageCard";
import { PasswordChangeForm } from "./PasswordChangeForm";
import "./AccountPage.css";

export function ChangePasswordPage(): React.JSX.Element
{
    const navigate = useNavigate();
    return (
        <TitledPageCard title="Change Password" icon={<LockIcon />}>
            <div className="account-page account-page--password">
                <PasswordChangeForm onCancel={(): void => { void navigate("/profile"); }} />
            </div>
        </TitledPageCard>
    );
}

import { ScreenPage } from "./ScreenPage";
import type { MenuScreenProps } from "./MenuScreenProps";

/** Creates a lightweight menu screen while preserving one source file per leaf menu. */
export function createMenuScreen(description: string): (props: MenuScreenProps) => React.JSX.Element
{
    return function MenuScreen({ menu }: MenuScreenProps): React.JSX.Element
    {
        return <ScreenPage description={description} menu={menu} />;
    };
}

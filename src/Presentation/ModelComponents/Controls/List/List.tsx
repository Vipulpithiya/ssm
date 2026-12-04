import { Card, Empty, Listy } from "antd";
import { useCallback, useMemo } from "react";
import type { ListProps } from "./ListProps.ts";
import styles from "./List.module.css";

/** Renders the shared bordered list using Ant Design Listy. */
export function List<TItem>(props: ListProps<TItem>): React.JSX.Element
{
    const items = useMemo(() => [ ...props.items ], [ props.items ]);
    const height = props.height ?? (items.length > 50 ? 480 : undefined);
    const { renderItem } = props;
    const renderListItem = useCallback((item: TItem, index: number) => <div data-platform-list-last={index === items.length - 1}>{renderItem(item, index)}</div>, [ items.length, renderItem ]);

    return (
        <Card classNames={{ root: styles.list }} size="small" styles={{ body: { padding: props.items.length === 0 ? 16 : 0 } }}>
            {props.items.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={props.emptyDescription} /> : (
                <Listy<TItem> classNames={{ item: styles.item }} items={items} itemRender={renderListItem} rowKey={props.rowKey} virtual={height !== undefined} {...(height === undefined ? {} : { height })} />
            )}
        </Card>
    );
}

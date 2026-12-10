import { FlashList, type FlashListProps } from '@shopify/flash-list';

/**
 * Long lists: FlashList recycles row views, so a feed of hundreds of issues scrolls at 60 fps on
 * a mid-range Android phone where FlatList drops frames. FlashList v2 measures rows itself, so
 * no size estimate is needed. Short lists and horizontal chip rows stay on FlatList.
 */
export default function AppList<ItemT>(props: FlashListProps<ItemT>) {
  return <FlashList {...props} />;
}

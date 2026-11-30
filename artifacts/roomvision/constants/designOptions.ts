import type {
  RoomDesignRequestRoomType,
  RoomDesignRequestStyle,
  RoomDesignRequestTransformationMode,
  RoomDesignRequestCurrency,
} from '@workspace/api-client-react';

export const roomOptions: {
  value: RoomDesignRequestRoomType;
  label: string;
  icon: string;
}[] = [
  { value: 'living-room', label: 'Living room', icon: 'home' },
  { value: 'bedroom', label: 'Bedroom', icon: 'moon' },
  { value: 'kitchen', label: 'Kitchen', icon: 'coffee' },
  { value: 'bathroom', label: 'Bathroom', icon: 'droplet' },
  { value: 'dining-room', label: 'Dining room', icon: 'users' },
  { value: 'home-office', label: 'Home office', icon: 'monitor' },
];

export const modeOptions: {
  value: RoomDesignRequestTransformationMode;
  label: string;
  detail: string;
  icon: string;
}[] = [
  {
    value: 'room-improvement',
    label: 'Refresh my room',
    detail: 'Keep the key furniture and layout',
    icon: 'sliders',
  },
  {
    value: 'complete-transformation',
    label: 'Start fresh',
    detail: 'Explore a full new look',
    icon: 'refresh-cw',
  },
];

export const styleOptions: {
  value: RoomDesignRequestStyle;
  label: string;
}[] = [
  { value: 'modern', label: 'Modern' },
  { value: 'minimalist', label: 'Minimalist' },
  { value: 'scandinavian', label: 'Scandinavian' },
  { value: 'industrial', label: 'Industrial' },
  { value: 'rustic', label: 'Rustic' },
  { value: 'traditional', label: 'Traditional' },
  { value: 'luxury', label: 'Luxury' },
  { value: 'bohemian', label: 'Bohemian' },
];

export const currencyOptions: RoomDesignRequestCurrency[] = ['USD', 'KES', 'EUR'];

export function readableLabel(value: string): string {
  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

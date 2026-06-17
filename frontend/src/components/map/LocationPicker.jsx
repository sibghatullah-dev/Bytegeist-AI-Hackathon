import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { DEFAULT_CENTER } from './leafletSetup.js';
import { Icon } from '../ui/Icon.jsx';
import { Button } from '../ui/Button.jsx';

function ClickHandler({ onClick }) {
  useMapEvents({
    click(e) { onClick({ lat: e.latlng.lat, lng: e.latlng.lng }); },
  });
  return null;
}

export function LocationPicker({ value, onChange, height = 280 }) {
  const center = value?.lat && value?.lng ? [value.lat, value.lng] : DEFAULT_CENTER;
  const hasPin = value?.lat != null && value?.lng != null;

  return (
    <div className="flex flex-col gap-2">
      <div
        className="rounded-2xl overflow-hidden border border-white/60 dark:border-white/10 relative"
        style={{ height }}
      >
        <MapContainer
          center={center}
          zoom={12}
          scrollWheelZoom
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onClick={(p) => onChange({ ...p })} />
          {hasPin && <Marker position={[value.lat, value.lng]} />}
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm">
        <span className="text-on-surface-variant dark:text-outline-variant flex items-center gap-1">
          <Icon name="location_on" size={14} />
          {hasPin
            ? `Pinned at ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
            : 'Click the map to drop a pin (optional)'}
        </span>
        {hasPin && (
          <Button variant="ghost" onClick={() => onChange({ lat: null, lng: null })} className="!py-1 !px-2 text-pill-label">
            <Icon name="close" size={14} /> Clear pin
          </Button>
        )}
      </div>
    </div>
  );
}

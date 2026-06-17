import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { L, DEFAULT_CENTER } from './leafletSetup.js';
import 'leaflet.heat';

function HeatLayer({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points || points.length === 0) return undefined;
    const heatPoints = points
      .filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number')
      .map((p) => {
        const weight = p.priority === 'emergency' ? 1 : p.priority === 'high' ? 0.7 : p.priority === 'medium' ? 0.5 : 0.3;
        return [p.lat, p.lng, weight];
      });
    if (heatPoints.length === 0) return undefined;
    const layer = L.heatLayer(heatPoints, {
      radius: 25,
      blur: 18,
      maxZoom: 17,
      gradient: {
        0.0: '#2563eb',
        0.3: '#712ae2',
        0.6: '#f59e0b',
        1.0: '#ef4444',
      },
    }).addTo(map);
    return () => map.removeLayer(layer);
  }, [map, points]);
  return null;
}

export function ComplaintHeatmap({ points = [], height = 380 }) {
  const center = points.length > 0
    ? [points[0].lat, points[0].lng]
    : DEFAULT_CENTER;

  return (
    <div className="rounded-2xl overflow-hidden border border-white/60 dark:border-white/10" style={{ height }}>
      <MapContainer
        center={center}
        zoom={11}
        scrollWheelZoom={false}
        style={{ width: '100%', height: '100%' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <HeatLayer points={points} />
      </MapContainer>
    </div>
  );
}

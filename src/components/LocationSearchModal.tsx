import { useEffect, useMemo, useState } from 'react';
import { APIProvider, AdvancedMarker, Map as GoogleMap, Pin } from '@vis.gl/react-google-maps';
import { LocateFixed, MapPin, RotateCcw, Search, X } from 'lucide-react';
import { Tenant } from '@/src/types/contracts';
import {
  GeoPoint,
  IRAN_CITY_PRESETS,
  IRAN_PROVINCES,
  LocationFilter,
} from '@/src/lib/geo';
import { toPersianDigits } from '@/src/lib/booking';
import { getPublicGoogleMapsApiKey } from '@/src/lib/env';
import { reportGoogleMapsError } from '@/src/lib/mapsResilience';
import { MotionPortalModal } from '@/src/components/MotionPrimitives';
import { playUiSound } from '@/src/lib/soundEffects';

interface LocationSearchModalProps {
  isOpen: boolean;
  tenants: Tenant[];
  initialFilter?: LocationFilter | null;
  quotaExceeded: boolean;
  onClose: () => void;
  onApply: (filter: LocationFilter) => void;
  onRetryMap?: () => void;
}

const MAPS_API_KEY = getPublicGoogleMapsApiKey();

export function LocationSearchModal({
  isOpen,
  tenants,
  initialFilter,
  quotaExceeded,
  onClose,
  onApply,
  onRetryMap,
}: LocationSearchModalProps) {
  const [tab, setTab] = useState<'map' | 'text'>(initialFilter?.source === 'text' ? 'text' : 'map');
  const [province, setProvince] = useState<string>(initialFilter?.province || 'تهران');
  const [city, setCity] = useState<string>(initialFilter?.city || 'تهران');
  const [address, setAddress] = useState<string>(initialFilter?.address || '');
  const [pin, setPin] = useState<GeoPoint>(
    initialFilter?.center || { lat: 35.7575, lng: 51.4099 },
  );
  const [mapCenter, setMapCenter] = useState<GeoPoint>(
    initialFilter?.center || { lat: 35.7575, lng: 51.4099 },
  );
  const [zoom, setZoom] = useState(11);
  const [gpsStatus, setGpsStatus] = useState<string>('');
  const [mapErrorMsg, setMapErrorMsg] = useState<string | null>(null);
  const [mapRetryKey, setMapRetryKey] = useState(0);

  const provinceNames = useMemo(() => Object.keys(IRAN_PROVINCES), []);
  const cityOptions = useMemo(() => IRAN_PROVINCES[province] ?? [city], [province, city]);
  const mapTenants = useMemo(
    () =>
      tenants.filter(
        (t) => t.isActive && typeof t.lat === 'number' && typeof t.lng === 'number',
      ),
    [tenants],
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiSound('close');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const hasMapError = quotaExceeded || Boolean(mapErrorMsg);
  const canUseGoogleMap = Boolean(MAPS_API_KEY) && !hasMapError;

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند.');
      return;
    }
    setGpsStatus('در حال دریافت موقعیت فعلی...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPin(next);
        setMapCenter(next);
        setZoom(13);
        setGpsStatus('موقعیت شما ثبت شد.');
      },
      () => {
        setGpsStatus('دسترسی به موقعیت داده نشد؛ می‌توانید نقطه را روی نقشه انتخاب کنید.');
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const handleJumpCity = (presetName: string) => {
    const preset = IRAN_CITY_PRESETS.find((p) => p.name === presetName);
    if (!preset) return;
    setProvince(preset.province);
    setCity(preset.name);
    const next = { lat: preset.lat, lng: preset.lng };
    setPin(next);
    setMapCenter(next);
    setZoom(preset.zoom);
  };

  const handleApplyMap = () => {
    onApply({
      center: pin,
      city: city || undefined,
      source: 'map',
      label: `محدوده انتخابی روی نقشه (${toPersianDigits(pin.lat.toFixed(3))}، ${toPersianDigits(pin.lng.toFixed(3))})`,
    });
    onClose();
  };

  const handleApplyText = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = IRAN_CITY_PRESETS.find((p) => p.name === city);
    onApply({
      province,
      city,
      address: address.trim() || undefined,
      center: preset ? { lat: preset.lat, lng: preset.lng } : undefined,
      source: 'text',
      label: [province, city, address.trim()].filter(Boolean).join('، '),
    });
    onClose();
  };

  return (
    <MotionPortalModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="location-modal-title"
      backdropClassName="kk-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      panelClassName="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
    >
      <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <h2
            id="location-modal-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100"
          >
            جستجو روی نقشه یا با آدرس، شهر و استان
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            playUiSound('close');
            onClose();
          }}
          aria-label="بستن پنجره"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tab switch */}
      <div className="px-5 sm:px-6 pt-4">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              playUiSound('switch');
              setTab('map');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              tab === 'map'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
              انتخاب روی نقشه
            </button>
            <button
              type="button"
              onClick={() => setTab('text')}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                tab === 'text'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              آدرس، شهر و استان
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1">
          {tab === 'map' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {IRAN_CITY_PRESETS.slice(0, 3).map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleJumpCity(preset.name)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        city === preset.name
                          ? 'border-teal-700 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleUseGps}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 cursor-pointer"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>موقعیت فعلی من</span>
                </button>
              </div>

              {gpsStatus && (
                <div className="text-xs text-slate-600 dark:text-slate-300">{gpsStatus}</div>
              )}

              <div className="w-full h-[300px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 relative">
                {canUseGoogleMap ? (
                  <APIProvider
                    key={mapRetryKey}
                    apiKey={MAPS_API_KEY}
                    libraries={['marker']}
                    language="fa"
                    region="IR"
                    onError={(err) => {
                      const res = reportGoogleMapsError('LocationSearchModal', err);
                      setMapErrorMsg(res.message);
                    }}
                  >
                    <GoogleMap
                      mapId="DEMO_MAP_ID"
                      defaultCenter={mapCenter}
                      center={mapCenter}
                      zoom={zoom}
                      onCenterChanged={(ev) => {
                        const c = ev.detail?.center;
                        if (c) setMapCenter({ lat: c.lat, lng: c.lng });
                      }}
                      onZoomChanged={(ev) => {
                        if (typeof ev.detail?.zoom === 'number') setZoom(ev.detail.zoom);
                      }}
                      onClick={(ev) => {
                        const latLng = ev.detail?.latLng;
                        if (latLng) setPin({ lat: latLng.lat, lng: latLng.lng });
                      }}
                      gestureHandling="greedy"
                      disableDefaultUI={false}
                      style={{ width: '100%', height: '100%' }}
                    >
                      <AdvancedMarker position={pin} title="موقعیت انتخابی شما">
                        <Pin background="#0f766e" borderColor="#ffffff" glyphColor="#ffffff" scale={1.15} />
                      </AdvancedMarker>
                      {mapTenants.map((tenant) => (
                        <AdvancedMarker
                          key={tenant.id}
                          position={{ lat: tenant.lat as number, lng: tenant.lng as number }}
                          title={tenant.name}
                          onClick={() => {
                            setPin({ lat: tenant.lat as number, lng: tenant.lng as number });
                            setCity(tenant.city);
                          }}
                        >
                          <Pin background="#1e293b" borderColor="#ffffff" glyphColor="#ffffff" scale={0.85} />
                        </AdvancedMarker>
                      ))}
                    </GoogleMap>
                  </APIProvider>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                    <MapPin className="w-7 h-7 text-teal-700 dark:text-teal-400" />
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      انتخاب سریع مرکز شهر
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                      {mapErrorMsg ||
                        'برای یافتن نزدیک‌ترین کسب‌وکارها، یکی از شهرهای بالا را انتخاب کنید یا از تب «آدرس، شهر و استان» استفاده نمایید.'}
                    </p>
                    {Boolean(MAPS_API_KEY) && hasMapError && (
                      <button
                        type="button"
                        onClick={() => {
                          setMapErrorMsg(null);
                          setMapRetryKey((k) => k + 1);
                          onRetryMap?.();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-teal-700/35 dark:border-teal-400/40 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-teal-700 dark:text-teal-300 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>تلاش مجدد برای نقشه</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  نقطه انتخاب‌شده: {toPersianDigits(pin.lat.toFixed(4))}، {toPersianDigits(pin.lng.toFixed(4))}
                </div>
                <button
                  type="button"
                  onClick={handleApplyMap}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>نمایش کسب‌وکارهای این محدوده</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleApplyText} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    استان
                  </label>
                  <select
                    value={province}
                    onChange={(e) => {
                      const next = e.target.value;
                      setProvince(next);
                      setCity(IRAN_PROVINCES[next]?.[0] ?? next);
                    }}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none cursor-pointer"
                  >
                    {provinceNames.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    شهر
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none cursor-pointer"
                  >
                    {cityOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  محله، خیابان یا آدرس دقیق (اختیاری)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="مثلاً جردن، سعادت‌آباد، چهارباغ بالا..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>اعمال و مشاهده کسب‌وکارها</span>
                </button>
              </div>
            </form>
          )}
        </div>
    </MotionPortalModal>
  );
}

import { AlertCircle, RefreshCw } from 'lucide-react';

export default function MapError({ message, onRetry }) {
  return <div className="biodiversity-map-error" role="alert">
    <AlertCircle size={19} />
    <div><strong>Map data could not be loaded</strong><p>{message}</p></div>
    <button type="button" onClick={onRetry}><RefreshCw size={15} /> Try again</button>
  </div>;
}

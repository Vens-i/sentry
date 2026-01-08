interface EvidenceGalleryProps {
    screenshot?: string;
  }
  
  export function EvidenceGallery({ screenshot }: EvidenceGalleryProps) {
    if (!screenshot) return null;
    
    return (
      <div className="bg-gray-900 rounded-lg p-6">
        <h3 className="font-semibold mb-4">📸 Screenshot at Failure</h3>
        <img
          src={`data:image/png;base64,${screenshot}`}
          alt="Failure screenshot"
          className="rounded-lg border border-gray-700 w-full"
        />
      </div>
    );
  }
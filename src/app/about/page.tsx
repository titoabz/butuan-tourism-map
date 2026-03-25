export default function AboutPage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-bold text-gray-800 mb-8">About Butuan Tourism Map</h1>

      <div className="bg-white rounded-xl shadow-lg p-8 mb-8 border border-gray-100">
        <h2 className="text-2xl font-semibold text-green-700 mb-4">Our Mission</h2>
        <p className="text-gray-700 leading-relaxed">
          The Butuan Tourism Map aims to preserve, promote, and celebrate the rich cultural
          heritage of Butuan City, the &quot;Home of the Balangays.&quot; We believe that
          understanding our past helps us build a better future.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-8 mb-8 border border-gray-100">
        <h2 className="text-2xl font-semibold text-green-700 mb-4">About Butuan City</h2>
        <p className="text-gray-700 leading-relaxed mb-4">
          Butuan City is one of the oldest settlements in the Philippines, with a history
          dating back to the 4th century. It was a major trading hub in Southeast Asia,
          evidenced by the discovery of the Balangay boats, the oldest watercraft found in
          the Philippines.
        </p>
        <p className="text-gray-700 leading-relaxed">
          Today, Butuan continues to be a center of commerce, culture, and history in the
          Caraga region, offering visitors a unique glimpse into the Philippines&apos;
          pre-colonial past.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-8 mb-8 border border-gray-100">
        <h2 className="text-2xl font-semibold text-green-700 mb-4">Heritage Sites Featured</h2>
        <ul className="list-disc list-inside text-gray-700 space-y-2">
          <li>
            <span className="font-medium">Balangay Shrine</span> - Home of the ancient
            Balangay boats, dating back to 320 AD
          </li>
          <li>
            <span className="font-medium">Banza Church Ruins</span> - 16th-century
            Augustinian church ruins
          </li>
          <li>
            <span className="font-medium">National Museum Butuan</span> - Archaeological
            treasures and gold artifacts
          </li>
          <li>
            <span className="font-medium">Diocesan Museum</span> - Religious artifacts and
            history
          </li>
          <li>
            <span className="font-medium">Masao Beach</span> - Historic landing site
          </li>
        </ul>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-100">
        <h2 className="text-2xl font-semibold text-green-700 mb-4">Contact Us</h2>
        <p className="text-gray-700 mb-2">
          <span className="font-medium">Email:</span> tourism@butuan.gov.ph
        </p>
        <p className="text-gray-700 mb-2">
          <span className="font-medium">Facebook:</span> @ButuanTourism
        </p>
        <p className="text-gray-700">
          <span className="font-medium">Address:</span> City Tourism Office, Butuan City
          Hall, Butuan City
        </p>
      </div>
    </div>
  );
}
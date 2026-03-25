import Link from "next/link";
import HeritageMap from "@/components/HeritageMap";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-green-800 to-green-700 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-4 text-white">Butuan Tourism Map</h1>
          <p className="text-xl max-w-2xl mx-auto text-green-100">
            Discover the rich history, cultural heritage, and tourist attractions of Butuan
            City, the &quot;Home of the Balangays&quot;
          </p>
        </div>
      </section>

      <section className="py-8 px-4">
        <div className="container mx-auto">
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-2">Explore Heritage Sites</h2>
            <p className="text-gray-600">
              Click on any marker to learn about Butuan&apos;s historical landmarks
            </p>
          </div>
          <div className="w-full">
            <HeritageMap />
          </div>
        </div>
      </section>

      <div className="text-center text-sm text-gray-400 py-8">
        <Link href="/admin/login" className="hover:text-gray-600 transition">
          Admin Access
        </Link>
      </div>
    </main>
  );
}

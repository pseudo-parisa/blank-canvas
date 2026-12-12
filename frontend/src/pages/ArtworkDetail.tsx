import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useArtwork } from "@/hooks/useArtworks";

function ArtworkDetail() {
  const { id } = useParams();
  const artworkId = Number(id);

  const {
    data: artwork,
    isLoading,
    isError,
  } = useArtwork(artworkId);

  if (!Number.isInteger(artworkId) || artworkId <= 0) {
    return <section className="min-h-screen bg-[#f7f5fb] px-6 py-24"><h1 className="serif text-4xl">Invalid artwork ID</h1></section>;
  }

  if (isLoading) {
    return <section className="min-h-screen bg-[#f7f5fb] px-6 py-24"><p>Loading artwork...</p></section>;
  }

  if (isError || !artwork) {
    return <section className="min-h-screen bg-[#f7f5fb] px-6 py-24"><h1 className="serif text-4xl">Artwork not found</h1></section>;
  }

  return (
    <section className="min-h-screen bg-[#f7f5fb] px-6 py-16">
      <div className="mx-auto max-w-7xl">
        <Link to="/browse" className="mb-10 inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-violet-500">
          <ArrowLeft size={16} /> Back to collection
        </Link>

        <div className="grid gap-12 lg:grid-cols-2">
          <div className="bg-neutral-100">
            <img
              src={artwork.imageUrl || "/placeholder-image.jpg"}
              alt={artwork.title}
              className="w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-center">
            <span className="w-fit bg-violet-200 px-3 py-1 text-xs font-medium text-violet-900">
              {artwork.status}
            </span>

            <h1 className="serif mt-6 text-5xl text-neutral-900 sm:text-6xl">
              {artwork.title}
            </h1>

            <p className="mt-3 text-lg text-neutral-500">
              by {artwork.seller?.name || "Unknown artist"}
            </p>

            <p className="mt-6 leading-7 text-neutral-600">
              {artwork.description}
            </p>

            <div className="my-8 h-px bg-neutral-300" />

            <dl className="grid grid-cols-2 gap-6 text-sm">
              <div>
                <dt className="text-neutral-400">Medium</dt>
                <dd className="mt-1 text-neutral-900">{artwork.medium || "Not specified"}</dd>
              </div>

              <div>
                <dt className="text-neutral-400">Year added</dt>
                <dd className="mt-1 text-neutral-900">
                  {new Date(artwork.createdAt).getFullYear()}
                </dd>
              </div>

              <div>
                <dt className="text-neutral-400">Dimensions</dt>
                <dd className="mt-1 text-neutral-900">
                  {artwork.width && artwork.height
                    ? `${artwork.width} × ${artwork.height} cm`
                    : "Not specified"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ArtworkDetail;
import AuctionCard from "@/components/auction/AuctionCard";
import { useAuctions } from "@/hooks/useAuctions";

function Auctions() {
  const {
    data: auctions = [],
    isLoading,
    isError,
    refetch,
  } = useAuctions();

  return (
    <section className="min-h-screen bg-[#f7f5fb] px-6 py-16">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-sm uppercase tracking-[0.25em] text-violet-500">
            The Auction Room
          </p>

          <h1 className="serif mt-4 text-5xl text-neutral-900 sm:text-6xl">
            Bid on something extraordinary.
          </h1>

          <p className="mt-6 text-neutral-500">
            Explore upcoming and live auctions featuring original works from independent artists.
          </p>
        </div>

        {isLoading && (
          <p className="mt-12 text-neutral-500">Loading auctions...</p>
        )}

        {isError && (
          <div className="mt-12">
            <p className="text-red-600">Unable to load auctions.</p>
            <button onClick={() => void refetch()} className="mt-3 underline">
              Try again
            </button>
          </div>
        )}

        {!isLoading && !isError && auctions.length === 0 && (
          <p className="mt-12 text-neutral-500">
            There are no upcoming or live auctions right now. Check back soon.
          </p>
        )}

        {!isLoading && !isError && auctions.length > 0 && (
          <div className="mt-16 grid gap-6 md:grid-cols-2">
            {auctions.map((auction) => (
              <AuctionCard key={auction.id} auction={auction} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Auctions;
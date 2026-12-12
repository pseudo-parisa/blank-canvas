import { Link } from "react-router-dom";
import type { Auction } from "@/types/auction";

interface AuctionCardProps {
  auction: Auction;
}

function AuctionCard({ auction }: AuctionCardProps) {
  const label = {
    UPCOMING: "Upcoming Auction",
    ACTIVE: "Live Auction",
    ENDED: "Completed Auction",
    CANCELLED: "Cancelled Auction",
  }[auction.status];

  return (
    <Link to={`/auctions/${auction.id}`} className="group block bg-white">
      <div className="aspect-[4/5] overflow-hidden bg-neutral-100">
        <img
          src={auction.artwork?.imageUrl || "/placeholder-image.jpg"}
          alt={auction.artwork?.title || "Auction artwork"}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      </div>

      <div className="p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-violet-500">
          {label}
        </p>

        <h3 className="serif mt-2 text-2xl">
          {auction.artwork?.title || "Untitled artwork"}
        </h3>

        <p className="mt-1 text-sm text-neutral-500">
          {auction.seller?.name || "Unknown artist"}
        </p>

        <div className="mt-6">
          <p className="text-xs text-neutral-400">Current bid</p>
          <p className="mt-1 text-xl font-medium">
            RM {Number(auction.currentPrice).toFixed(2)}
          </p>
        </div>
      </div>
    </Link>
  );
}

export default AuctionCard;
import { useParams } from "react-router-dom";
import { auctions } from "@/features/mockAuctions";
import { useAuctionRealtime } from "@/hooks/useAuctionRealtime";
import { useState } from "react";

function AuctionDetail() {
    const { id } = useParams();
    const [bidAmount, setBidAmount] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    const auction = auctions.find(
        (item) => item.id === Number(id)
    );

    if (!auction) {
        return (
            <section className="min-h-screen bg-[#f7f5fb] px-4 py-16 sm:px-6 sm:py-24">
                <h1 className="serif text-4xl">
                    Auction not found
                </h1>
            </section>
        );
    }

    const { currentPrice, latestBid, connected, auctionEnded, winnerId, recentBids } = useAuctionRealtime({
        auctionId: auction.id,
        initialPrice: auction.currentBid.toString(),
    });

    async function handlePlaceBid() {
        setFeedback(null);
        const numericBid = Number(bidAmount);

        if(!bidAmount || numericBid <= 0 || Number.isNaN(numericBid)) {
            setFeedback("Please enter a valid bid amount.");
            return;
        }

        setSubmitting(true);
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`http://localhost:3000/bids/${auction.id}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ amount: bidAmount })
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                setFeedback(data.message || "Bid failed (${response.status})");
            }

            setBidAmount("");
            setFeedback("Bid placed successfully!");
        } catch {
            setFeedback("Failed to place bid. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="min-h-screen bg-[#f7f5fb] px-4 py-10 sm:px-6 sm:py-16">
            <div className="mx-auto max-w-7xl">

                <div className="grid gap-8 sm:gap-12 lg:grid-cols-2">

                    {/* Artwork */}
                    <div className="bg-neutral-100">
                        <img
                            src={auction.image}
                            alt={auction.title}
                            className="h-auto w-full object-cover"
                        />
                    </div>

                    {/* Auction Information */}
                    <div className="flex flex-col justify-center">

                        <p className="text-sm uppercase tracking-[0.25em] text-violet-500">
                            Live Auction
                        </p>

                        <h1 className="serif mt-6 text-6xl text-neutral-900">
                            {auction.title}
                        </h1>

                        <p className="mt-3 text-lg text-neutral-500 ">
                            {auction.artist}
                        </p>

                        {/* Bid Box */}
                        <div className="mt-8 bg-white p-5 sm:mt-10 sm:p-6">

                            <p className="text-sm text-neutral-500">
                                Current bid
                            </p>

                            <p className="mt-2 text-3xl font-medium sm:text-4xl">
                                ${Number(currentPrice).toFixed(2)}
                            </p>

                            <p className="mt-2 text-sm text-neutral-400">
                                {auction.bids} bids
                            </p>

                            <div className="mt-6 flex flex-col gap-3 sm:flex-row">

                                <input
                                    type="number"
                                    placeholder="Your bid"
                                    className="min-w-0 flex-1 border border-neutral-300 px-4 py-3 outline-none focus:border-violet-400"
                                    value={bidAmount}
                                    onChange={(e) => setBidAmount(e.target.value)}
                                    disabled={submitting || auctionEnded}
                                />

                                <button
                                    type="button"
                                    onClick={handlePlaceBid}
                                    disabled={submitting || auctionEnded}
                                    className="bg-neutral-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-violet-600"
                                >
                                    {submitting ? 'Placing Bid...' : 'Place Bid'}
                                </button>
                            </div>
                            
                            {feedback && (
                                <p className="mt-3 text-sm text-red-500">
                                    {feedback}
                                </p>
                            )}

                        </div>
                        
                        <p>
                            {connected
                                ? 'Live updates connected'
                                : 'Connecting to live updates...'}
                        </p>

                        {/* latest bid if available */}
                        {latestBid && (
                            <div>
                                <p>Latest bid</p>

                                <p>
                                    {latestBid.bidder.name} bid RM{' '}
                                    {Number(latestBid.amount).toFixed(2)}
                                </p>
                            </div>
                        )}

                        <p className="mt-6 text-sm text-neutral-500">
                            Auction ends{" "}
                            {new Date(
                                auction.endsAt
                            ).toLocaleString()}
                        </p>
                        
                        {/* auction ended message if applicable */}
                        {auctionEnded && (
                            <div>
                                <h3>Auction ended</h3>

                                {winnerId ? (
                                    <p>Winner user ID: {winnerId}</p>
                                ) : (
                                    <p>This auction ended without any bids.</p>
                                )}
                            </div>
                        )}

                        {/* recent bids */}
                        <h3>Live Bid Activity</h3>
                        {recentBids.length === 0 ? (
                            <p>No bids yet.</p>
                        ) : (
                            recentBids.map((bid) => (
                                <div key={bid.id} className="flex justify-between">
                                    <span>{bid.bidder.name}</span>
                                    <span> ${Number(bid.amount).toFixed(2)}</span>
                                </div>
                            ))
                        )}

                    </div>
                </div>
            </div>
        </section>
    );
}

export default AuctionDetail;
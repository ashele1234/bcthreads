/** Colour set for the whole site: "tech", "trust", "warm" or "luxury". */
export const PALETTE = "luxury";

export const SHOP = {
  phoneLabel: "0704 480 8843",
  phone: "+2347044808843",
  amount: 50000, // naira. The Worker charges this, so change it here only.
  price: "₦50,000",
  sizes: ["L", "XL", "XXL"],
  delivery: "Delivery in 3 days to a week",
  instagram: { handle: "bcthreads1", url: "https://www.instagram.com/bcthreads1" },
  tiktok: { handle: "bc.threads", url: "https://www.tiktok.com/@bc.threads" },
};

/** Things that can be bought. Add the tank top here once it has a price. */
export const PRODUCTS = [{ id: "eko-polo", name: "Eko Polo", price: SHOP.amount, sizes: SHOP.sizes }];

// LOCAL DEVELOPMENT ONLY. Fills the leaderboard, "Robux terjual", the hero order cards and the
// reviews with sample completed orders + approved reviews, so those home sections can be seen
// while designing. Never run against a real store (it refuses non-local databases).
//   npm run db:seed:showcase            add / reset the samples
//   npm run db:seed:showcase -- --remove   delete them again
// All sample order IDs start with RB-DEMO; deleting them also deletes their reviews (cascade).
import nextEnv from "@next/env";
import postgres from "postgres";

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set — copy .env.example to .env.local.");
  process.exit(1);
}
const host = new URL(url).hostname;
if (!["localhost", "127.0.0.1", "::1", "db"].includes(host)) {
  console.error(`Refusing to write sample data into a non-local database (${host}).`);
  process.exit(1);
}

const PREFIX = "RB-DEMO";
const WHATSAPP = "6281234567890";
const remove = process.argv.includes("--remove");

// Public, long-standing Roblox accounts, only so avatars show up (names are masked on the site).
const buyers = [
  { account: "builderman", userId: 156 },
  { account: "Roblox", userId: 1 },
  { account: "Shedletsky", userId: 261 },
  { account: "JohnDoe", userId: 2 },
  { account: "JaneDoe", userId: 3 },
  { account: "Telamon", userId: 11 },
  { account: "Stickmasterluke", userId: 80254 },
];

const robux = (amount, rate = 120) => ({
  kind: "robux",
  robux_method: "send-username",
  robux_amount: amount,
  product_name: "Robux",
  item_label: {
    id: `${amount.toLocaleString("id-ID")} Robux · Via Send Username`,
    en: `${amount.toLocaleString("en-US")} Robux · Via Send Username`,
  },
  subtotal: amount * rate,
});
const gamepass = (name, price) => ({
  kind: "product",
  product_slug: "gamepass-blox-fruits",
  option_id: "blox-fruits-pass-1",
  product_name: "Blox Fruits",
  item_label: { id: name, en: name },
  subtotal: price,
});
const item = (slug, name, price) => ({
  kind: "product",
  product_slug: slug,
  option_id: `${slug}-1`,
  product_name: slug === "blox-fruits" ? "Blox Fruits" : "Grow a Garden",
  item_label: { id: name, en: name },
  subtotal: price,
});

// [buyer index, what, days ago, review?]
const plan = [
  [0, robux(5000), 1, [5, "Cepet banget, 5 menit Robux udah masuk. Adminnya ramah juga."]],
  [1, robux(4000), 2, [5, "Udah order ketiga kali, selalu aman. Recommended!"]],
  [2, robux(2500), 3, [5, "Harganya paling murah yang aku temuin, prosesnya juga jelas."]],
  [3, robux(1500), 4, [4, "Sempet nunggu agak lama karena malam, tapi tetep masuk. Mantap."]],
  [4, robux(1000), 5, [5, "Pertama kali beli Robux di sini, ternyata gampang banget."]],
  [5, robux(800), 6, [5, "Bayar pakai QRIS langsung dicek, Robux masuk ga lama. Makasih kak!"]],
  [6, robux(500), 7, null],
  [0, robux(3000), 9, null],
  [1, gamepass("2x Mastery", 85000), 2, [5, "Gamepass Blox Fruits langsung aktif, terima kasih!"]],
  [2, gamepass("Fruit Storage", 120000), 6, null],
  [
    4,
    item("blox-fruits", "Leopard Fruit", 89000),
    3,
    [5, "Buahnya dikirim pas aku online, adminnya sabar banget nunggu."],
  ],
  [5, item("grow-a-garden", "Candy Blossom", 45000), 8, [4, "Itemnya sesuai, respon admin cepat."]],
  [6, robux(400), 10, [5, "Awalnya ragu, ternyata beneran masuk. Bakal langganan di sini."]],
  [3, item("blox-fruits", "Dough Fruit", 99000), 11, [5, "Proses rapi, dikabarin tiap langkahnya. Mantap!"]],
  [2, robux(200), 12, [4, "Murah dan cepat, cuma semoga ada promo lagi hehe."]],
  // Short, casual reviews like real buyers write them (Send Username).
  [3, robux(500), 0.1, [5, "cepet bgt prosesnya, makasih banyakkk kak 🫶"]],
  [4, robux(200), 0.2, [5, "Luvv bgt 😍"]],
  [5, robux(100), 0.3, [5, "fast bgt satset, thankyou min 🙌"]],
  [6, robux(1000), 0.4, [5, "good"]],
  [0, robux(200), 0.5, [5, "Mantap min"]],
  [1, robux(200), 0.6, [5, "Masuknya cepet banget"]],
  [2, robux(200), 0.8, [5, "CEPETTT BANGETTTT, GASKEUN BINTANG 5 ⭐⭐⭐⭐⭐"]],
  [3, robux(100), 1.2, [5, "makasiii selalu fast dan trusted ✨✨✨"]],
  [4, robux(3000), 1.5, [5, "Seperti biasaaa amanahhh dan adminnya ramah jossss"]],
  [5, robux(400), 1.8, [5, "udah langganan disini, ga pernah kecewa 💗"]],
];

const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  await sql.begin(async (tx) => {
    await tx`DELETE FROM orders WHERE id LIKE ${PREFIX + "%"}`; // events, payments, reviews cascade
    if (remove) return;
    let n = 0;
    for (const [buyerIndex, what, daysAgo, review] of plan) {
      n += 1;
      const buyer = buyers[buyerIndex];
      const id = `${PREFIX}${String(n).padStart(4, "0")}`;
      const created = new Date(Date.now() - daysAgo * 86_400_000);
      const paid = new Date(created.getTime() + 4 * 60_000);
      const completed = new Date(created.getTime() + 15 * 60_000);
      const uniqueCode = 100 + n;
      const row = {
        product_slug: null,
        option_id: null,
        robux_method: null,
        robux_amount: null,
        ...what,
        id,
        status: "completed",
        account: buyer.account,
        roblox_user_id: buyer.userId,
        roblox_display_name: buyer.account,
        whatsapp: WHATSAPP,
        payment_method: "qris",
        fee: 0,
        unique_code: uniqueCode,
        total: what.subtotal + uniqueCode,
        expires_at: created,
        paid_at: paid,
        completed_at: completed,
        created_at: created,
        item_label: tx.json(what.item_label),
      };
      await tx`INSERT INTO orders ${tx(row)}`;
      await tx`INSERT INTO payments ${tx({
        order_id: id,
        provider: "manual-qris",
        status: "confirmed",
        amount: row.total,
        unique_code: uniqueCode,
      })}`;
      await tx`INSERT INTO order_events ${tx({ order_id: id, to_status: "completed", actor: "system", note: "Contoh tampilan (db:seed:showcase)" })}`;
      if (review) {
        await tx`INSERT INTO reviews ${tx({
          order_id: id,
          rating: review[0],
          body: review[1],
          status: "approved",
          moderated_at: completed,
          created_at: new Date(completed.getTime() + 60 * 60_000),
        })}`;
      }
    }
  });
  console.log(
    remove
      ? "Removed the showcase samples."
      : `Added ${plan.length} sample completed orders + reviews (IDs ${PREFIX}…).`,
  );
  console.log("Restart `npm run dev` (or wait a few minutes) so the cached home sections pick it up.");
} finally {
  await sql.end();
}

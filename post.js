// Post an item: builds the new store list for the owner to paste into GitHub. Nothing is sent anywhere from this page.
const $ = id => document.getElementById(id);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "item";
// the site's files are public, so only pictures may be named here, and only real https links may be checkout links
const isPicture = s => /\.(png|jpe?g|webp|gif)$/i.test(s);
const isHttps = s => /^https:\/\/\S+$/i.test(s);
$("f").addEventListener("input", () => {
  const img = $("image").value.trim(), buy = $("buy").value.trim();
  $("image").setCustomValidity(!img || isPicture(img) ? "" : "Pictures only: the name must end in .png, .jpg, .webp or .gif. Never upload the model or script itself.");
  $("buy").setCustomValidity(!buy || isHttps(buy) ? "" : "The checkout link must start with https://");
});
$("f").addEventListener("submit", async e => {
  e.preventDefault();
  let list = [];
  try { list = await (await fetch("products.json", { cache: "no-store" })).json(); } catch { list = []; }
  if (!Array.isArray(list)) list = [];
  let id = slug($("name").value);
  while (list.some(p => p.id === id)) id += "-2";
  const img = $("image").value.trim();
  const item = {
    id,
    name: $("name").value.trim(),
    category: $("category").value,
    price: Math.max(0, Number($("price").value) || 0),
    image: img ? (img.includes("/") ? img : `images/${img}`) : "",
    description: $("description").value.trim(),
    tags: $("tags").value.split(",").map(t => t.trim()).filter(Boolean).slice(0, 6),
    buy: $("buy").value.trim(),
    new: $("isnew").checked,
  };
  $("out").textContent = JSON.stringify([item, ...list], null, 2) + "\n";
  $("result").hidden = false;
  $("copy").textContent = "Copy";
  $("result").scrollIntoView({ behavior: "smooth", block: "start" });
});
$("copy").addEventListener("click", () => {
  const select = () => { const r = document.createRange(); r.selectNodeContents($("out")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); $("copy").textContent = "Selected: press Ctrl+C"; };
  try { navigator.clipboard.writeText($("out").textContent).then(() => { $("copy").textContent = "Copied"; }, select); } catch { select(); }
});

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-zinc-200 bg-white text-zinc-950">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <h3 className="text-2xl font-black tracking-tight text-zinc-950">Amazon<span className="text-[#febd69]">.</span></h3>
            <p className="mt-4 text-sm leading-6 text-zinc-500">
              Your best destination for modern shopping, smart deals, and fast delivery.
            </p>
            <div className="mt-6 flex gap-3">
              <a href="#" className="rounded-md border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950">
                Facebook
              </a>
              <a href="#" className="rounded-md border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950">
                Instagram
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-zinc-950">Shop</h4>
            <ul className="mt-4 space-y-3 text-sm text-zinc-500">
              <li><a href="/" className="transition hover:text-zinc-950">Home</a></li>
              <li><a href="#Products" className="transition hover:text-zinc-950">Products</a></li>
              <li><a href="#About" className="transition hover:text-zinc-950">About us</a></li>
              <li><a href="#" className="transition hover:text-zinc-950">Deals</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-zinc-950">Support</h4>
            <ul className="mt-4 space-y-3 text-sm text-zinc-500">
              <li><a href="#" className="transition hover:text-zinc-950">Shipping</a></li>
              <li><a href="#" className="transition hover:text-zinc-950">Returns</a></li>
              <li><a href="#" className="transition hover:text-zinc-950">Payments</a></li>
              <li><a href="#" className="transition hover:text-zinc-950">FAQ</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-zinc-950">Newsletter</h4>
            <p className="mt-4 text-sm leading-6 text-zinc-500">
              Subscribe for offers and fresh arrivals.
            </p>
            <div className="mt-4 flex overflow-hidden rounded-lg border border-zinc-200 bg-white transition focus-within:border-zinc-400 focus-within:ring-2 focus-within:ring-zinc-200">
              <input
                type="email"
                placeholder="Email address"
                className="w-full bg-transparent px-4 py-3 text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
              />
              <button className="border-l border-zinc-200 px-5 py-3 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950">
                Join
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-zinc-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-zinc-500">
            © {year} Amazon Store. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-xs font-medium text-zinc-500">
            <span>Privacy</span>
            <span className="h-1 w-1 rounded-full bg-zinc-300"></span>
            <span>Terms</span>
            <span className="h-1 w-1 rounded-full bg-zinc-300"></span>
            <span>Security</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
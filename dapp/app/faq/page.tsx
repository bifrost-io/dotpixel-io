export default function FAQPage() {
  return (
    <div className="flex-1 min-h-0 p-6 md:p-10 max-w-5xl mx-auto w-full relative font-numbers overflow-y-auto">
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none -z-10"></div>

      <div className="mb-10 text-center">
        <h1 className="text-4xl md:text-5xl font-bold tracking-widest uppercase mb-4 text-primary drop-shadow-[4px_4px_0_rgba(0,0,0,1)]">
          Game Rules
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-300 font-bold max-w-2xl mx-auto">
          Master the canvas, earn rewards, and compete for the ultimate FOMO
          prize on Polkadot.
        </p>
      </div>

      <div className="space-y-8 pb-10">
        {/* Core Mechanics */}
        <section className="bg-surface-light dark:bg-surface-dark border-4 border-black dark:border-white shadow-pixel p-6 md:p-8">
          <h2 className="text-2xl font-bold uppercase tracking-widest mb-6 flex items-center gap-3 border-b-4 border-black dark:border-gray-700 pb-4">
            <span className="material-icons text-primary text-3xl">
              sports_esports
            </span>{" "}
            Core Mechanics
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="font-bold text-lg mb-2 text-primary">
                The Canvas
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-4">
                A 1000x1000 grid (1,000,000 pixels total). The game starts with
                a blank canvas waiting for your creativity.
              </p>
              <ul className="list-disc pl-5 space-y-1 text-sm font-bold text-gray-700 dark:text-gray-200">
                <li>
                  Initial Price:{" "}
                  <span className="font-numbers text-primary">0.1 PAS</span>
                </li>
                <li>
                  Network:{" "}
                  <span className="text-pink-600">Polkadot Asset Hub</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-2 text-primary">
                Overwriting
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-4">
                Any pixel can be overwritten. To paint over an existing pixel,
                you must pay 1.35x the previous price.
              </p>
              <div className="bg-gray-100 dark:bg-gray-800 p-3 border-2 border-black dark:border-gray-600">
                <div className="flex justify-between text-xs font-bold uppercase mb-1">
                  <span>Previous Price</span>
                  <span className="font-numbers">1.00 PAS</span>
                </div>
                <div className="flex justify-between text-xs font-bold uppercase text-primary">
                  <span>New Price (1.35x)</span>
                  <span className="font-numbers">1.35 PAS</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Economics */}
        <section className="bg-surface-light dark:bg-surface-dark border-4 border-black dark:border-white shadow-pixel p-6 md:p-8">
          <h2 className="text-2xl font-bold uppercase tracking-widest mb-6 flex items-center gap-3 border-b-4 border-black dark:border-gray-700 pb-4">
            <span className="material-icons text-green-500 text-3xl">
              payments
            </span>{" "}
            Tokenomics
          </h2>

          <div className="mb-8">
            <h3 className="font-bold text-lg mb-3">
              Initial Sale Distribution (Unowned Pixels)
            </h3>
            <div className="flex flex-col md:flex-row gap-4">
              {[
                {
                  label: "FOMO Prize Pool",
                  val: "50%",
                  color: "bg-primary text-white",
                },
                {
                  label: "Protocol Revenue",
                  val: "40%",
                  color: "bg-black text-white dark:bg-white dark:text-black",
                },
                {
                  label: "Contributor Pool",
                  val: "10%",
                  color: "bg-blue-500 text-white",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className={`flex-1 ${item.color} p-4 border-2 border-black dark:border-gray-500 shadow-[4px_4px_0_0_rgba(0,0,0,0.2)] flex flex-col items-center justify-center`}
                >
                  <span className="text-3xl font-bold font-numbers">
                    {item.val}
                  </span>
                  <span className="text-xs uppercase font-bold tracking-widest opacity-90">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-bold text-lg mb-3">Premium Outlines</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              When you overwrite a pixel, the 35% price increase (premium) is
              distributed as follows:
            </p>
            <div className="border-4 border-black dark:border-gray-600">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-100 dark:bg-gray-800 text-xs uppercase font-bold">
                  <tr>
                    <th className="p-3 border-b-2 border-black dark:border-gray-600">
                      Recipient
                    </th>
                    <th className="p-3 border-b-2 border-black dark:border-gray-600">
                      Share of Premium
                    </th>
                    <th className="p-3 border-b-2 border-black dark:border-gray-600 hidden md:table-cell">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-gray-200 dark:divide-gray-700">
                  <tr>
                    <td className="p-3 font-bold">Original Owner</td>
                    <td className="p-3 font-numbers text-green-600">75%</td>
                    <td className="p-3 text-gray-500 text-xs hidden md:table-cell">
                      75% grants to the previous buyer
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold">FOMO Pool</td>
                    <td className="p-3 font-numbers text-primary">20%</td>
                    <td className="p-3 text-gray-500 text-xs hidden md:table-cell">
                      Accumulates for the final winner
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold">Contributor Pool</td>
                    <td className="p-3 font-numbers text-blue-500">
                      2.5% - 5%
                    </td>
                    <td className="p-3 text-gray-500 text-xs hidden md:table-cell">
                      Based on referral usage
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold">Referrer</td>
                    <td className="p-3 font-numbers text-yellow-600">
                      0% - 2.5%
                    </td>
                    <td className="p-3 text-gray-500 text-xs hidden md:table-cell">
                      If invitation link used
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-gray-400 mt-2 font-bold uppercase">
              *Each purchase takes 2% transaction fee.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-surface-light dark:bg-surface-dark border-4 border-black dark:border-white shadow-pixel p-6 md:p-8">
          <h2 className="text-2xl font-bold uppercase tracking-widest mb-6 flex items-center gap-3 border-b-4 border-black dark:border-gray-700 pb-4">
            <span className="material-icons text-yellow-500 text-3xl">
              help_outline
            </span>{" "}
            FAQ
          </h2>

          <div className="space-y-6">
            <div>
              <h4 className="font-bold text-lg mb-2">
                Can I color over pixels that already have a color?
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Yes, simply purchase that pixel to recolor it.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-lg mb-2">
                Can my colored pixels be purchased by others?
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Your pixels can be purchased by anyone, but the buyer will pay
                you the principal plus a portion of the <strong>premium</strong>{" "}
                (check details in Premium Distribution). For example, if your
                purchase price was 1 DOT and your pixel is now bought for 1.35
                DOT, you will receive 1 DOT + 0.35 x 75% ={" "}
                <span className="font-bold font-numbers text-green-600">
                  1.2625 DOT
                </span>
                .
              </p>
            </div>

            <div>
              <h4 className="font-bold text-lg mb-2">
                How is the price of pixels calculated?
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Each pixel has an initial price of{" "}
                <span className="font-bold font-numbers text-primary">
                  0.1 DOT
                </span>
                , with a <strong>35% premium</strong> applied on each purchase.
                Check details of premium distribution in previous section.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-lg mb-2">
                How does the Fomo Prize Pool work?
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Once{" "}
                <span className="font-bold text-black dark:text-white">
                  10,000 pixels
                </span>{" "}
                are purchased, the FOMO Pool and Contributor Pool activate. The{" "}
                <span className="font-bold font-numbers">4-hour</span>{" "}
                countdown timer begins, the <strong>last buyer</strong> receives
                the entire Prize Pool.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-lg mb-2">
                How can I get the rewards Contributor Pool?
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                The rewards come from the Contributor Pool are distributed every
                12 hours based on points snapshots.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-lg mb-2">How do I earn points?</h4>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                You earn{" "}
                <span className="font-bold font-numbers text-primary">
                  100 points
                </span>{" "}
                for each pixel purchase.
              </p>
            </div>
          </div>
        </section>

        {/* Strategy */}
        <section className="bg-blue-50 dark:bg-blue-900/20 border-4 border-black dark:border-white p-6 md:p-8 border-dashed">
          <h2 className="text-xl font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
            <span className="material-icons">lightbulb</span> Strategies
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div className="bg-white dark:bg-surface-dark p-4 border-2 border-black shadow-sm">
              <div className="font-bold text-primary mb-1 uppercase">
                The Landlord
              </div>
              <p className="text-gray-600 dark:text-gray-300 text-xs">
                Buy popular spots (center, logos) early. Profit from passive
                income when others overwrite you.
              </p>
            </div>
            <div className="bg-white dark:bg-surface-dark p-4 border-2 border-black shadow-sm">
              <div className="font-bold text-primary mb-1 uppercase">
                The Speculator
              </div>
              <p className="text-gray-600 dark:text-gray-300 text-xs">
                Don&apos;t care about art? Just buy pixels you think are
                undervalued or &quot;hot&quot; solely for the flip.
              </p>
            </div>
            <div className="bg-white dark:bg-surface-dark p-4 border-2 border-black shadow-sm">
              <div className="font-bold text-primary mb-1 uppercase">
                The Sniper
              </div>
              <p className="text-gray-600 dark:text-gray-300 text-xs">
                Wait for the timer to run low. Try to be the last buyer to win
                the massive FOMO jackpot.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useModalStore } from "@/store";
import { useWallet } from "@/hooks/useWallet";
import { useDotPrice } from "@/hooks/useDotPrice";
import { ConnectButton, NetworkSwitcher } from "@/components/wallet";
import { useIsRegistered } from "@/hooks/useContract";

export default function Navbar() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const { isConnected, address, formattedBalance, tokenSymbol } = useWallet();
  const { price: dotPrice, isLoading: isPriceLoading } = useDotPrice();
  const { openModal } = useModalStore();
  const { data: isRegistered, isLoading: isRegisteredLoading } =
    useIsRegistered(address as `0x${string}` | undefined);

  // Show register button only when: connected + not registered + data loaded
  const showRegisterButton =
    isConnected && !isRegisteredLoading && !isRegistered;

  const displayAddress = address
    ? `${address.toLowerCase().slice(0, 6)}...${address.toLowerCase().slice(-4)}`
    : "";

  const isActive = (path: string) => {
    if (path === "/" && pathname === "/") return true;
    if (path !== "/" && pathname.startsWith(path)) return true;
    return false;
  };

  const navLinkClass = (path: string) =>
    `${isActive(path) ? "text-primary underline" : "text-gray-400 hover:text-primary"} underline-offset-4 decoration-2`;

  const mobileNavClass = (path: string) =>
    `text-left p-3 border-2 ${isActive(path) ? "bg-primary text-white border-black" : "border-gray-200 hover:border-black"} font-bold uppercase tracking-widest transition-all`;

  return (
    <nav className="h-16 border-b-4 border-black dark:border-gray-700 bg-surface-light dark:bg-surface-dark flex items-center justify-between px-4 z-50 shrink-0 relative">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 group cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-primary border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,0.5)] flex items-center justify-center text-white font-bold text-xs">
            P
          </div>
          <span className="text-xl font-bold tracking-widest text-primary group-hover:underline">
            DOT PIXEL
          </span>
        </Link>
        <div className="hidden md:flex items-center gap-2 px-3 py-1 border-2 border-gray-300 dark:border-gray-600 bg-background-light dark:bg-background-dark text-sm">
          <span className="text-primary font-bold">DOT:</span>
          <span className="font-numbers tracking-tight font-semibold">
            {isPriceLoading
              ? "..."
              : dotPrice
                ? `$${dotPrice.toFixed(2)}`
                : "--"}
          </span>
        </div>
      </div>

      {/* Desktop Menu */}
      <div className="hidden md:flex items-center gap-8 text-lg font-semibold">
        <Link href="/" className={navLinkClass("/")}>
          GAME
        </Link>
        <Link href="/dashboard" className={navLinkClass("/dashboard")}>
          DASHBOARD
        </Link>
        <Link href="/faq" className={navLinkClass("/faq")}>
          RULES
        </Link>
      </div>

      <div className="flex items-center gap-4">
        {/* Mobile Menu Toggle */}
        <button
          className="md:hidden p-1 border-2 border-black dark:border-white shadow-pixel active:shadow-none active:translate-y-[2px] transition-all"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          <span className="material-icons">
            {isMobileMenuOpen ? "close" : "menu"}
          </span>
        </button>

        {/* Faucet */}
        <a
          href="https://faucet.polkadot.io/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden md:flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg transition-colors"
          title="Get testnet tokens"
        >
          <span className="material-icons text-sm">water_drop</span>
          Faucet
        </a>

        {/* Network Switcher - Desktop */}
        <div className="hidden md:block">
          <NetworkSwitcher />
        </div>

        {/* Register Button - Desktop */}
        {showRegisterButton && (
          <button
            onClick={() => openModal("register")}
            className="hidden md:flex items-center gap-1.5 bg-yellow-400 hover:bg-yellow-500 text-black px-4 h-10 border-2 border-black shadow-[3px_3px_0_0_rgba(0,0,0,1)] active:shadow-none active:translate-y-[2px] active:translate-x-[2px] transition-all font-bold text-xs uppercase tracking-wider"
          >
            <span className="material-icons text-sm">person_add</span>
            Register
          </button>
        )}

        {/* Wallet - Desktop */}
        {isConnected ? (
          <button
            onClick={() => openModal("walletDetails")}
            className="hidden md:flex group items-center bg-white dark:bg-surface-dark border-2 border-black dark:border-white shadow-[4px_4px_0_0_rgba(0,0,0,1)] dark:shadow-[4px_4px_0_0_rgba(255,255,255,0.5)] hover:shadow-[2px_2px_0_0_rgba(0,0,0,1)] active:shadow-none active:translate-y-[2px] active:translate-x-[2px] transition-all h-12 pr-4"
          >
            <div className="h-full aspect-square bg-[#4FD1C5] border-r-2 border-black dark:border-white flex items-center justify-center mr-3 p-1">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full"
              >
                <rect x="8" y="4" width="8" height="8" fill="#FCD34D" />
                <rect x="8" y="4" width="8" height="2" fill="#DAA520" />
                <rect x="10" y="7" width="1" height="1" fill="#000000" />
                <rect x="13" y="7" width="1" height="1" fill="#000000" />
                <rect x="8" y="12" width="8" height="8" fill="#3B82F6" />
                <rect x="10" y="12" width="4" height="2" fill="#FCD34D" />
                <path d="M8 12H6V20H8V12Z" fill="#1D4ED8" />
                <path d="M18 12H16V20H18V12Z" fill="#1D4ED8" />
              </svg>
            </div>
            <div className="flex flex-col items-start mr-2">
              <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 font-mono leading-none mb-1">
                {displayAddress}
              </span>
              <span className="text-sm font-bold text-primary font-numbers leading-none">
                {formattedBalance || `0.0000 ${tokenSymbol}`}
              </span>
            </div>
            <span className="material-icons text-gray-400 group-hover:text-black dark:group-hover:text-white transition-colors">
              expand_more
            </span>
          </button>
        ) : (
          <div className="hidden md:block">
            <ConnectButton />
          </div>
        )}
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="absolute top-16 left-0 right-0 bg-surface-light dark:bg-surface-dark border-b-4 border-black dark:border-gray-700 shadow-xl md:hidden flex flex-col p-4 gap-4 z-50 animate-in slide-in-from-top-2">
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              className={mobileNavClass("/")}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Game
            </Link>
            <Link
              href="/dashboard"
              className={mobileNavClass("/dashboard")}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Dashboard
            </Link>
            <Link
              href="/faq"
              className={mobileNavClass("/faq")}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Rules
            </Link>
            <a
              href="https://faucet.polkadot.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <span className="material-icons text-sm">water_drop</span>
              Faucet
            </a>
          </div>

          <div className="h-[2px] bg-gray-200 w-full"></div>

          {/* Network Switcher - Mobile */}
          <NetworkSwitcher />

          {/* Register Button - Mobile */}
          {showRegisterButton && (
            <button
              onClick={() => {
                openModal("register");
                setIsMobileMenuOpen(false);
              }}
              className="w-full p-3 bg-yellow-400 hover:bg-yellow-500 text-black border-2 border-black font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <span className="material-icons text-sm">person_add</span>
              Register
            </button>
          )}

          {isConnected ? (
            <button
              onClick={() => openModal("walletDetails")}
              className="flex items-center gap-3 p-3 border-2 border-black bg-white dark:bg-black/20"
            >
              <div className="w-10 h-10 bg-[#4FD1C5] border-2 border-black flex items-center justify-center">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-full h-full scale-75"
                >
                  <rect x="8" y="4" width="8" height="8" fill="#FCD34D" />
                  <rect x="8" y="4" width="8" height="2" fill="#DAA520" />
                  <rect x="10" y="7" width="1" height="1" fill="#000000" />
                  <rect x="13" y="7" width="1" height="1" fill="#000000" />
                  <rect x="8" y="12" width="8" height="8" fill="#3B82F6" />
                  <rect x="10" y="12" width="4" height="2" fill="#FCD34D" />
                  <path d="M8 12H6V20H8V12Z" fill="#1D4ED8" />
                  <path d="M18 12H16V20H18V12Z" fill="#1D4ED8" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-gray-500">
                  {displayAddress}
                </span>
                <span className="font-bold text-primary font-numbers">
                  {formattedBalance || `0.0000 ${tokenSymbol}`}
                </span>
              </div>
            </button>
          ) : (
            <ConnectButton />
          )}
        </div>
      )}
    </nav>
  );
}
